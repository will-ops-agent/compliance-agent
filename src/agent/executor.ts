import { v4 as uuidv4 } from "uuid";
import type { Message } from "@a2a-js/sdk";
import type {
  AgentExecutor,
  RequestContext,
  ExecutionEventBus,
} from "@a2a-js/sdk/server";
import { screenWallet, screenBusiness } from "../services/risk.js";

export class ComplianceExecutor implements AgentExecutor {
  async execute(
    requestContext: RequestContext,
    eventBus: ExecutionEventBus,
  ): Promise<void> {
    const userMessage = requestContext.userMessage;
    const text = this.extractText(userMessage);

    // Parse the task
    const task = this.parseTask(text);

    let responseText: string;
    let artifact: Record<string, unknown> | null = null;

    if (task.type === "screen-wallet" && task.address) {
      const result = await screenWallet(task.address, task.chain || "base");
      artifact = result as unknown as Record<string, unknown>;
      
      if (result.sanctionsHit) {
        responseText = `⚠️ HIGH RISK: Address ${result.address} has sanctions hits.\n\nRisk Score: ${result.riskScore}\nFlags: ${result.flags.map(f => f.code).join(", ")}\n\nDo not transact with this address.`;
      } else if (result.riskScore >= 0.5) {
        responseText = `⚡ MEDIUM RISK: Address ${result.address} has elevated risk signals.\n\nRisk Score: ${result.riskScore}\nFlags: ${result.flags.map(f => f.code).join(", ")}\n\nProceed with caution.`;
      } else {
        responseText = `✅ LOW RISK: Address ${result.address} appears clean.\n\nRisk Score: ${result.riskScore}\nConfidence: ${result.confidence}\n\nNo sanctions or high-risk flags detected.`;
      }
    } else if (task.type === "screen-business" && task.name) {
      const result = await screenBusiness(
        task.name,
        task.jurisdiction || "US",
        task.companyId
      );
      artifact = result as unknown as Record<string, unknown>;
      
      if (result.verified) {
        responseText = `✅ VERIFIED: ${result.name} is a registered business in ${result.jurisdiction}.\n\nRisk Score: ${result.riskScore}\nSanctions Hit: ${result.sanctionsHit}\nStatus: ${result.registryData?.status || "unknown"}`;
      } else {
        responseText = `⚠️ NOT VERIFIED: Could not verify ${result.name} in ${result.jurisdiction}.\n\nRecommendation: Request additional documentation.`;
      }
    } else {
      responseText = `I can help you screen wallets and businesses for compliance.\n\nExamples:\n- "Screen wallet 0x1234...abcd"\n- "Verify business Acme Corp in Delaware"\n\nWhat would you like to check?`;
    }

    const response: Message = {
      kind: "message",
      messageId: uuidv4(),
      role: "agent",
      parts: [
        { kind: "text", text: responseText },
        ...(artifact
          ? [{ kind: "data" as const, data: artifact }]
          : []),
      ],
      contextId: requestContext.contextId,
    };

    eventBus.publish(response);
    eventBus.finished();
  }

  async cancelTask(
    _taskId: string,
    eventBus: ExecutionEventBus,
  ): Promise<void> {
    eventBus.finished();
  }

  private extractText(message: Message): string {
    for (const part of message.parts) {
      if (part.kind === "text") {
        return part.text;
      }
    }
    return "";
  }

  private parseTask(text: string): {
    type: string;
    address?: string;
    chain?: string;
    name?: string;
    jurisdiction?: string;
    companyId?: string;
  } {
    const lowerText = text.toLowerCase();

    // Check for wallet screening
    const walletMatch = text.match(/0x[a-fA-F0-9]{40}/);
    if (walletMatch && (lowerText.includes("screen") || lowerText.includes("check") || lowerText.includes("wallet"))) {
      const chainMatch = lowerText.match(/on\s+(base|ethereum|polygon|arbitrum|optimism)/);
      return {
        type: "screen-wallet",
        address: walletMatch[0],
        chain: chainMatch ? chainMatch[1] : "base",
      };
    }

    // Check for business verification
    if (lowerText.includes("verify") || lowerText.includes("business") || lowerText.includes("company")) {
      // Extract business name (simplified)
      const nameMatch = text.match(/(?:verify|check|screen)\s+(?:business\s+)?([A-Za-z0-9\s]+?)(?:\s+in\s+|\s*$)/i);
      const jurisdictionMatch = text.match(/in\s+([A-Za-z\s]+?)(?:\s|$)/i);
      
      if (nameMatch) {
        return {
          type: "screen-business",
          name: nameMatch[1].trim(),
          jurisdiction: jurisdictionMatch ? jurisdictionMatch[1].trim() : "US",
        };
      }
    }

    return { type: "unknown" };
  }
}
