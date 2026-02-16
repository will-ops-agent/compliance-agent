import { describe, it, expect, vi } from "vitest";
import { ComplianceExecutor } from "../src/agent/executor.js";
import type { RequestContext, ExecutionEventBus } from "@a2a-js/sdk/server";
import type { Message } from "@a2a-js/sdk";

describe("ComplianceExecutor", () => {
  function mockEventBus() {
    return {
      publish: vi.fn(),
      finished: vi.fn(),
      on: vi.fn().mockReturnThis(),
      off: vi.fn().mockReturnThis(),
      once: vi.fn().mockReturnThis(),
      removeAllListeners: vi.fn().mockReturnThis(),
    } satisfies ExecutionEventBus;
  }

  function mockRequestContext(text: string): RequestContext {
    return {
      userMessage: {
        kind: "message",
        messageId: "test-msg",
        role: "user",
        parts: [{ kind: "text", text }],
        contextId: "ctx-1",
      },
      taskId: "task-1",
      contextId: "ctx-1",
    } as RequestContext;
  }

  it("publishes a help message for unknown input", async () => {
    const executor = new ComplianceExecutor();
    const eventBus = mockEventBus();
    const ctx = mockRequestContext("hello");

    await executor.execute(ctx, eventBus);

    expect(eventBus.publish).toHaveBeenCalledTimes(1);
    const published = eventBus.publish.mock.calls[0][0] as Message;
    expect(published.role).toBe("agent");
    expect(published.parts[0].kind).toBe("text");
    expect((published.parts[0] as { text: string }).text).toContain("I can help you screen");
    expect(published.contextId).toBe("ctx-1");
  });

  it("screens a wallet address", async () => {
    const executor = new ComplianceExecutor();
    const eventBus = mockEventBus();
    const ctx = mockRequestContext("Screen wallet 0x1234567890123456789012345678901234567890");

    await executor.execute(ctx, eventBus);

    expect(eventBus.publish).toHaveBeenCalledTimes(1);
    const published = eventBus.publish.mock.calls[0][0] as Message;
    expect(published.role).toBe("agent");
    // Should have text part and data part
    expect(published.parts.length).toBeGreaterThanOrEqual(1);
    expect((published.parts[0] as { text: string }).text).toContain("RISK");
  });

  it("calls finished after publishing", async () => {
    const executor = new ComplianceExecutor();
    const eventBus = mockEventBus();

    await executor.execute(mockRequestContext("hello"), eventBus);

    expect(eventBus.finished).toHaveBeenCalledTimes(1);
  });

  it("cancelTask calls finished", async () => {
    const executor = new ComplianceExecutor();
    const eventBus = mockEventBus();

    await executor.cancelTask("task-1", eventBus);

    expect(eventBus.finished).toHaveBeenCalledTimes(1);
  });
});
