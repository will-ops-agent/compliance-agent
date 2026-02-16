import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { loadConfig } from "../src/config.js";

describe("loadConfig", () => {
  const original = { ...process.env };

  beforeEach(() => {
    // Set minimal required env vars, clear optional ones
    process.env.WALLET_ADDRESS = "0x1234567890abcdef";
    process.env.PRIVATE_KEY = "0xdeadbeef";
    delete process.env.AGENT_NAME;
    delete process.env.AGENT_DESCRIPTION;
  });

  afterEach(() => {
    process.env = { ...original };
  });

  it("loads required env vars", async () => {
    const config = await loadConfig();
    expect(config.walletAddress).toBe("0x1234567890abcdef");
    expect(config.privateKey).toBe("0xdeadbeef");
  });

  it("applies defaults for optional vars", async () => {
    const config = await loadConfig();
    expect(config.network).toBe("eip155:84532");
    expect(config.port).toBe(3000);
    // Default when AGENT_NAME not set
    expect(config.agentName).toBe("Hello Agent");
  });

  it("throws on missing WALLET_ADDRESS", async () => {
    delete process.env.WALLET_ADDRESS;
    await expect(loadConfig()).rejects.toThrow("WALLET_ADDRESS");
  });

  it("throws on missing PRIVATE_KEY", async () => {
    delete process.env.PRIVATE_KEY;
    await expect(loadConfig()).rejects.toThrow("PRIVATE_KEY");
  });
});
