import type { AgentSkill } from "@a2a-js/sdk";

export const skills: AgentSkill[] = [
  {
    id: "screen-wallet",
    name: "Screen Wallet",
    description:
      "Screen a wallet address for sanctions, mixer interactions, and risk signals. Returns a risk score (0-1), flags, and evidence. Costs $0.015 USDC per request.",
    tags: ["compliance", "sanctions", "wallet", "risk", "kyc", "aml", "x402"],
    examples: [
      "Screen wallet 0x1234...abcd on Base",
      "Check if this address is sanctioned",
      "Get risk score for 0xdef...789",
      "Is this wallet safe to transact with?",
    ],
  },
  {
    id: "screen-business",
    name: "Screen Business",
    description:
      "Verify a business entity against sanctions lists and corporate registries. Returns verification status, sanctions check, and corporate data. Costs $0.05 USDC per request.",
    tags: ["compliance", "kyb", "business", "verification", "sanctions", "x402"],
    examples: [
      "Verify Acme Corp in Delaware",
      "Check if this company is sanctioned",
      "Get business verification for entity ID 12345",
      "Is this business safe to work with?",
    ],
  },
  {
    id: "screen-batch",
    name: "Batch Screen Wallets",
    description:
      "Screen multiple wallet addresses in a single request. Volume discount pricing at $0.01 USDC per address (minimum 50 addresses).",
    tags: ["compliance", "batch", "bulk", "wallet", "risk", "x402"],
    examples: [
      "Screen these 100 wallet addresses",
      "Bulk compliance check for payout recipients",
      "Batch risk assessment for LP addresses",
    ],
  },
];
