import type { AddressInfo } from "node:net";
import express from "express";
import { vi } from "vitest";

type SentMessage = { role: string; content: string | { text?: string }[] };
type ClaudeRequest = { model: string; system: { text: string }[]; messages: SentMessage[] };
type ClaudeReply = { status?: number; stopReason?: string; answer?: unknown };

export type ClaudeServer = Awaited<ReturnType<typeof startClaudeServer>>;

export async function startClaudeServer() {
  const requests: ClaudeRequest[] = [];
  const replies: ClaudeReply[] = [];
  const app = express();
  app.use(express.json({ limit: "5mb" }));
  app.post("/v1/messages", (req, res) => {
    requests.push(req.body as ClaudeRequest);
    const { status = 200, stopReason = "end_turn", answer } = replies.shift() ?? { status: 400 };
    if (status !== 200) {
      res.status(status).json({ type: "error", error: { type: "invalid_request_error", message: "refused" } });
      return;
    }
    const text = typeof answer === "string" ? answer : JSON.stringify(answer);
    res.json({
      id: "msg_1",
      type: "message",
      role: "assistant",
      model: "claude-sonnet-5-6",
      content: [{ type: "text", text }],
      stop_reason: stopReason,
      usage: { input_tokens: 1, output_tokens: 1 },
    });
  });
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);

  async function close(): Promise<void> {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
      server.closeAllConnections();
    });
  }

  return { requests, reply: (...next: ClaudeReply[]) => void replies.push(...next), close };
}
