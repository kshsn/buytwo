// PM2 processes for the buytwo shop. Names are prefixed "buytwo-shop" so they never clash
// with the separate buytwo-ops app on the same server. Secrets come from /var/www/buytwo/.env.
module.exports = {
  apps: [
    {
      name: "buytwo-shop-web",
      cwd: "/var/www/buytwo",
      script: "node_modules/next/dist/bin/next",
      args: "start -H 127.0.0.1 -p 3130",
      node_args: "--env-file=.env",
      env: { NODE_ENV: "production" },
      max_memory_restart: "600M",
    },
    {
      name: "buytwo-shop-worker",
      cwd: "/var/www/buytwo",
      script: "node_modules/tsx/dist/cli.mjs",
      args: "src/worker/index.ts",
      node_args: "--env-file=.env",
      env: { NODE_ENV: "production" },
      max_memory_restart: "700M",
    },
  ],
};
