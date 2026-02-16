import { Hono } from "hono";
import { screenWallet, screenBusiness, screenWalletBatch } from "../services/risk.js";

const api = new Hono();

/**
 * POST /api/screen/wallet
 * Screen a single wallet address
 * Price: $0.015 USDC
 */
api.post("/screen/wallet", async (c) => {
  const body = await c.req.json();
  const { address, chain = "base" } = body;

  if (!address || typeof address !== "string") {
    return c.json({ error: "Missing required field: address" }, 400);
  }

  // Validate address format
  if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
    return c.json({ error: "Invalid Ethereum address format" }, 400);
  }

  const result = await screenWallet(address, chain);
  return c.json(result);
});

/**
 * POST /api/screen/business
 * Screen a business entity
 * Price: $0.05 USDC
 */
api.post("/screen/business", async (c) => {
  const body = await c.req.json();
  const { name, jurisdiction, companyId } = body;

  if (!name || typeof name !== "string") {
    return c.json({ error: "Missing required field: name" }, 400);
  }

  if (!jurisdiction || typeof jurisdiction !== "string") {
    return c.json({ error: "Missing required field: jurisdiction" }, 400);
  }

  const result = await screenBusiness(name, jurisdiction, companyId);
  return c.json(result);
});

/**
 * POST /api/screen/batch
 * Screen multiple wallet addresses
 * Price: $0.01 USDC per address (minimum 50)
 */
api.post("/screen/batch", async (c) => {
  const body = await c.req.json();
  const { addresses, chain = "base" } = body;

  if (!addresses || !Array.isArray(addresses)) {
    return c.json({ error: "Missing required field: addresses (array)" }, 400);
  }

  if (addresses.length < 50) {
    return c.json(
      { error: "Minimum 50 addresses required for batch screening" },
      400
    );
  }

  if (addresses.length > 1000) {
    return c.json(
      { error: "Maximum 1000 addresses per batch request" },
      400
    );
  }

  // Validate all addresses
  for (const addr of addresses) {
    if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
      return c.json(
        { error: `Invalid Ethereum address format: ${addr}` },
        400
      );
    }
  }

  const results = await screenWalletBatch(addresses, chain);
  
  // Summary stats
  const summary = {
    total: results.length,
    clean: results.filter((r) => r.riskScore < 0.3).length,
    medium: results.filter((r) => r.riskScore >= 0.3 && r.riskScore < 0.7).length,
    high: results.filter((r) => r.riskScore >= 0.7).length,
    sanctionsHits: results.filter((r) => r.sanctionsHit).length,
  };

  return c.json({ summary, results });
});

export { api };
