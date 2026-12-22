import { expect, test, type Page } from "@playwright/test";

type OrderReply = { number: number; totalCents: number; whatsapp: string | null };
const placed: number[] = [];

// WhatsApp is an outside site: the test only checks that we navigate to it.
async function stubWhatsApp(page: Page) {
  await page.route("https://wa.me/**", (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<h1>whatsapp</h1>" }));
}

async function fillCustomer(page: Page) {
  await page.getByLabel("الاسم").fill("سارة أحمد");
  await page.getByLabel("رقم الهاتف").fill("+967 700 000 000");
  await page.getByLabel("المدينة").selectOption({ label: "عدن" });
}

// Reads the server's reply as it passes through, because the page leaves for WhatsApp right after.
async function send(page: Page): Promise<OrderReply> {
  let captured: OrderReply | null = null;
  let status = 0;
  await page.route("**/api/orders", async (route) => {
    const res = await route.fetch();
    status = res.status();
    captured = (await res.json()) as OrderReply;
    await route.fulfill({ response: res, json: captured });
  });
  await page.getByRole("button", { name: "أرسل الطلب عبر واتساب" }).click();
  await expect.poll(() => status).toBe(200);
  const data = captured as unknown as OrderReply;
  placed.push(data.number);
  return data;
}

test.describe.configure({ mode: "serial" });

test.describe("flow 1: one item", () => {
  test("browse, add to cart and send the order at the single-item price", async ({ page }) => {
    await stubWhatsApp(page);
    await page.goto("/category/women");
    await page.getByRole("link", { name: /فستان أحمر للسهرة/ }).click();
    await expect(page.getByText("E2EAAA0001")).toBeVisible();
    await expect(page.getByText("112.50 ر.س").first()).toBeVisible();
    await page.getByRole("button", { name: "أضف إلى السلة" }).click();
    await page.goto("/cart");
    await expect(page.getByText("150.00 ر.س").first()).toBeVisible(); // $30 + $10 shipping, in riyals
    await fillCustomer(page);
    const order = await send(page);
    expect(order.totalCents).toBe(4000);
    expect(order.whatsapp).toContain("https://wa.me/967700000000");
    await expect(page).toHaveURL(/^https:\/\/wa\.me\/967700000000/); // the customer lands on WhatsApp
  });
});

test.describe("flow 2: two items", () => {
  test("a second item drops every price and shipping is charged once", async ({ page }) => {
    await stubWhatsApp(page);
    await page.goto("/category/women");
    await page.getByRole("link", { name: /فستان أحمر للسهرة/ }).click();
    await page.getByRole("button", { name: "أضف إلى السلة" }).click();
    await page.goto("/category/women");
    await page.getByRole("link", { name: /فستان أزرق مقاسات/ }).click();
    await page.getByRole("button", { name: "أضف إلى السلة" }).click();
    await expect(page.getByText("اختر المقاس أولًا")).toBeVisible(); // a size is required
    await page.getByRole("radio", { name: "L", exact: true }).check({ force: true }); // the radio is visually hidden
    await page.getByRole("button", { name: "أضف إلى السلة" }).click();
    await page.goto("/cart");
    await expect(page.getByText("240.00 ر.س").first()).toBeVisible(); // $30 + $24 + $10 shipping, in riyals
    await fillCustomer(page);
    expect((await send(page)).totalCents).toBe(6400);
  });

  test("the cart asks for name, phone and city before sending", async ({ page }) => {
    await page.goto("/category/women");
    await page.getByRole("link", { name: /فستان أحمر للسهرة/ }).click();
    await page.getByRole("button", { name: "أضف إلى السلة" }).click();
    await page.goto("/cart");
    await page.getByRole("button", { name: "أرسل الطلب عبر واتساب" }).click();
    await expect(page.getByLabel("الاسم")).toBeFocused();
  });
});

test.describe("mega menu", () => {
  test("the categories menu opens, shows shortcuts with photos and filters the category page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /الأقسام/ }).click();
    const menu = page.locator("#mega-menu");
    await expect(menu.getByRole("link", { name: "نساء", exact: true })).toBeVisible();
    await expect(menu.getByRole("link", { name: "فساتين" })).toBeVisible();
    await menu.getByRole("link", { name: "فساتين" }).click();
    await expect(page).toHaveURL(/\/category\/women\?q=/);
    await expect(page.getByRole("heading", { name: /فساتين/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /فستان أحمر للسهرة/ })).toBeVisible();
    await expect(page.locator("#mega-menu")).toHaveCount(0); // closes after choosing
  });

  test("Escape closes the menu", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /الأقسام/ }).click();
    await expect(page.locator("#mega-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#mega-menu")).toHaveCount(0);
  });
});

test.describe("flow 3: admin handles an order", () => {
  test("wrong password is refused", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("اسم المستخدم").fill("owner");
    await page.getByLabel("كلمة المرور").fill("not-the-password");
    await page.getByRole("button", { name: "دخول" }).click();
    await expect(page.getByText("بيانات الدخول غير صحيحة")).toBeVisible();
  });

  test("the admin area redirects to login without a session", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("log in, move an order to shipped and record a return", async ({ page }) => {
    const number = placed[0];
    expect(number).toBeGreaterThan(0);
    await page.goto("/admin/login");
    await page.getByLabel("اسم المستخدم").fill("owner");
    await page.getByLabel("كلمة المرور").fill("e2e-admin-password-123");
    await page.getByRole("button", { name: "دخول" }).click();
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole("link", { name: new RegExp(`GH-${String(number).padStart(5, "0")}`) }).click();
    await expect(page.getByText("E2EAAA0001")).toBeVisible();
    await expect(page.getByRole("button", { name: "تم الشراء من المتجر" })).toHaveCount(0); // not before verified

    for (const step of ["وصل السند", "تم التحقق من وصول المبلغ", "تم الشراء من المتجر", "تم الشحن"]) {
      await page.getByRole("button", { name: step }).click();
      await expect(page.getByRole("button", { name: step })).toHaveCount(0);
    }
    await page.getByRole("button", { name: /تسجيل طلب إرجاع/ }).click();
    await expect(page.getByText(/طلب إرجاع بتاريخ/)).toBeVisible();
  });
});

test.describe("API guards", () => {
  test("admin endpoints refuse requests without a session", async ({ request }) => {
    const r = await request.post("/api/admin/orders/none/status", { data: { status: "verified" } });
    expect(r.status()).toBe(401);
  });

  test("bulk hide refuses requests without a session", async ({ request }) => {
    const r = await request.post("/api/admin/products/bulk", { data: { ids: ["x"], visible: false } });
    expect(r.status()).toBe(401);
  });

  test("an invalid order is rejected with 400", async ({ request }) => {
    const r = await request.post("/api/orders", { data: { idempotencyKey: "short" } });
    expect(r.status()).toBe(400);
  });

  test("an unknown product page says it is not available", async ({ page }) => {
    await page.goto("/product/does-not-exist");
    await expect(page.getByText("هذا المنتج غير متوفر")).toBeVisible();
  });
});

test.describe("API with a session", () => {
  test("five wrong passwords block the account for 15 minutes", async ({ request }) => {
    for (let i = 0; i < 5; i++) {
      const r = await request.post("/api/admin/login", { data: { username: "lockme", password: "wrong-password-1" } });
      expect(r.status()).toBe(401);
    }
    const blocked = await request.post("/api/admin/login", { data: { username: "lockme", password: "wrong-password-1" } });
    expect(blocked.status()).toBe(429);
  });

  test("a hidden product disappears from the shop and cannot be ordered, then returns when unhidden", async ({ request, page }) => {
    const login = await request.post("/api/admin/login", { data: { username: "owner", password: "e2e-admin-password-123" } });
    expect(login.status()).toBe(200);

    await page.goto("/category/kids");
    const href = await page.getByRole("link", { name: /طقم أطفال شتوي/ }).getAttribute("href");
    const id = href!.split("/").pop()!;

    const hide = await request.post("/api/admin/products/bulk", { data: { ids: [id], visible: false } });
    expect(await hide.json()).toMatchObject({ ok: true, changed: 1 });
    const again = await request.post("/api/admin/products/bulk", { data: { ids: [id], visible: false } });
    expect(await again.json()).toMatchObject({ changed: 0 });

    await page.goto(`/product/${id}`);
    await expect(page.getByText("هذا المنتج غير متوفر")).toBeVisible();

    const order = await request.post("/api/orders", {
      data: {
        idempotencyKey: "e2e-hidden-key-0001", customerName: "سارة", phone: "+967700000000", city: "عدن",
        items: [{ productId: id, size: "2-4y", quantity: 1 }],
      },
    });
    expect(order.status()).toBe(409);

    await request.post("/api/admin/products/bulk", { data: { ids: [id], visible: true } });
    await page.goto(`/product/${id}`);
    await expect(page.getByText("E2EKID0003")).toBeVisible();
  });
});

