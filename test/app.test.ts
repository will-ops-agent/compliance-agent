import { describe, it, expect } from "vitest";
import { createApp } from "../src/app.js";
import type { Config } from "../src/config.js";

const testConfig: Config = {
  walletAddress: "0xtest",
  privateKey: "0xkey",
  network: "eip155:84532",
  rpcUrl: "https://sepolia.base.org",
  facilitatorUrl: "https://x402.org/facilitator",
  agentName: "Compliance Screen Agent",
  agentDescription: "Pay-per-proof compliance screening",
  agentUrl: "http://localhost:3000",
  port: 3000,
};

describe("Hono app routes", () => {
  const app = createApp(testConfig);

  it("GET /health returns 200", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
  });

  it("GET /.well-known/agent-card.json returns valid card", async () => {
    const res = await app.request("/.well-known/agent-card.json");
    expect(res.status).toBe(200);
    const card = await res.json();
    expect(card.name).toBe("Compliance Screen Agent");
    expect(card.skills.length).toBeGreaterThan(0);
    expect(card.url).toContain("/a2a");
  });

  it("POST /api/screen/wallet without payment returns 402", async () => {
    const res = await app.request("/api/screen/wallet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: "0x1234567890123456789012345678901234567890" }),
    });
    expect(res.status).toBe(402);
  });

  it("POST /api/screen/business without payment returns 402", async () => {
    const res = await app.request("/api/screen/business", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Acme Corp", jurisdiction: "US" }),
    });
    expect(res.status).toBe(402);
  });

  it("POST /a2a message/send without payment returns 402", async () => {
    const res = await app.request("/a2a", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "1",
        method: "message/send",
        params: {
          message: {
            kind: "message",
            messageId: "test",
            role: "user",
            parts: [{ kind: "text", text: "hi" }],
          },
        },
      }),
    });
    expect(res.status).toBe(402);
  });

  it("POST /a2a tasks/get does not require payment", async () => {
    const res = await app.request("/a2a", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: "2",
        method: "tasks/get",
        params: { id: "nonexistent" },
      }),
    });
    expect(res.status).not.toBe(402);
  });
});
