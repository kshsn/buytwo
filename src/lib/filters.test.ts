import { describe, expect, it } from "vitest";
import { evaluate, parseKeywords } from "./filters";

const ok = { title: "فستان صيفي", priceEgp: 500, images: ["a.jpg"] };

describe("evaluate", () => {
  it("publishes a good item", () => expect(evaluate(ok, [])).toEqual({ publish: true }));
  it("rejects empty title", () => expect(evaluate({ ...ok, title: "  " }, [])).toMatchObject({ publish: false }));
  it("rejects no price / no image", () => {
    expect(evaluate({ ...ok, priceEgp: null }, [])).toMatchObject({ reason: "no price" });
    expect(evaluate({ ...ok, images: [""] }, [])).toMatchObject({ reason: "no image" });
  });
  it("rejects blocked keywords from config", () => {
    expect(evaluate(ok, parseKeywords("صيفي, x"))).toMatchObject({ publish: false });
    expect(evaluate(ok, parseKeywords("غيره"))).toEqual({ publish: true });
  });
  it("keeps English-only titles hidden", () => {
    expect(evaluate({ ...ok, title: "Summer dress" }, [])).toMatchObject({ reason: "no Arabic title" });
  });
});
