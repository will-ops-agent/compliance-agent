import { Hono } from "hono";
import { cors } from "hono/cors";
import { health } from "./routes/health.js";
import { api } from "./routes/api.js";
import { createPaymentMiddleware } from "./payments/x402.js";
import { createA2ARoutes } from "./a2a/handler.js";
import { buildAgentCard } from "./agent/card.js";
import { skills } from "./agent/skills.js";
import { ComplianceExecutor } from "./agent/executor.js";
import { createMiddleware } from "hono/factory";
import type { Config } from "./config.js";

const PAID_A2A_METHODS = new Set(["message/send", "message/stream"]);

export function createApp(config: Config) {
  const app = new Hono();

  app.use(
    cors({
      origin: "*",
      allowMethods: ["GET", "POST", "OPTIONS"],
      allowHeaders: ["Content-Type", "X-Payment", "X-Payment-Response"],
      exposeHeaders: ["X-Payment-Response"],
    }),
  );

  app.route("/", health);

  const paymentMiddleware = createPaymentMiddleware(config, [
    {
      path: "POST /api/screen/wallet",
      price: "$0.015",
      description: "Screen wallet address for sanctions and risk",
    },
    {
      path: "POST /api/screen/business",
      price: "$0.05",
      description: "Verify business entity against sanctions and registries",
    },
    {
      path: "POST /api/screen/batch",
      price: "$0.50", // $0.01 × 50 minimum
      description: "Batch screen wallet addresses (min 50, $0.01 each)",
    },
    {
      path: "POST /a2a",
      price: "$0.015",
      description: "A2A compliance task execution",
    },
  ]);
  
  app.use(
    "/a2a",
    createMiddleware(async (c, next) => {
      const body = await c.req.json();
      if (PAID_A2A_METHODS.has(body.method)) {
        return paymentMiddleware(c, next);
      }
      await next();
    }),
  );
  app.use("/api/*", paymentMiddleware);

  const agentCard = buildAgentCard(config, skills);
  const executor = new ComplianceExecutor();
  app.route("/", createA2ARoutes(agentCard, executor));
  app.route("/api", api);

  return app;
}
