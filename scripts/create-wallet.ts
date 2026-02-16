import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { existsSync, readFileSync, writeFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const functionName = process.argv[2]?.trim();

if (!functionName) {
  console.error("Usage: npm run create-wallet -- <function_name>");
  console.error("");
  console.error("Example: npm run create-wallet -- compliance-agent");
  console.error("Reason: function_name is required to avoid Lambda/ECR name collisions.");
  process.exit(1);
}

if (!/^[a-zA-Z0-9-_]{3,64}$/.test(functionName)) {
  console.error("Invalid function_name.");
  console.error("Use 3-64 chars: letters, numbers, hyphen, underscore.");
  process.exit(1);
}

const privateKey = generatePrivateKey();
const account = privateKeyToAccount(privateKey);

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function readWithFallback(primary: string, fallback: string): string {
  const target = existsSync(primary) ? primary : fallback;
  return readFileSync(target, "utf-8");
}

function upsertLine(content: string, key: string, value: string): string {
  const tfvarsKeyRegex = new RegExp(`^${key}\\s*=.*$`, "m");
  const commentedTfvarsRegex = new RegExp(`^#\\s*${key}\\s*=.*$`, "m");

  if (tfvarsKeyRegex.test(content)) {
    return content.replace(tfvarsKeyRegex, `${key} = ${value}`);
  }

  if (commentedTfvarsRegex.test(content)) {
    return content.replace(commentedTfvarsRegex, `${key} = ${value}`);
  }

  const trimmed = content.trimEnd();
  return `${trimmed}\n${key} = ${value}\n`;
}

const tfvarsPath = resolve(projectDir, "infra/terraform.tfvars");
let tfvars = readWithFallback(
  tfvarsPath,
  resolve(projectDir, "infra/terraform.tfvars.example"),
)
  .replace(/^wallet_address\s*=\s*"[^"]*".*/m, `wallet_address = "${account.address}"`)
  .replace(/^private_key\s*=\s*"[^"]*".*/m, `private_key    = "${privateKey}"`);

tfvars = upsertLine(tfvars, "function_name", `"${functionName}"`);
writeFileSync(tfvarsPath, tfvars);

const envPath = resolve(projectDir, ".env");
const env = readWithFallback(envPath, resolve(projectDir, ".env.example"))
  .replace(/^WALLET_ADDRESS=.*/m, `WALLET_ADDRESS=${account.address}`)
  .replace(/^PRIVATE_KEY=.*/m, `PRIVATE_KEY=${privateKey}`)
  .replace(/^FUNCTION_NAME=.*/m, `FUNCTION_NAME=${functionName}`);
writeFileSync(envPath, env);

console.log(`
  Wallet created for function: ${functionName}
  Address: ${account.address}

  Written to:
  - infra/terraform.tfvars (wallet + private key + function_name)
  - .env (local dev)

  Next steps:
  1. Save address + private key from terraform.tfvars to 1Password
  2. Fund the address with testnet ETH (Base Sepolia faucet)
  3. npm run deploy
`);
