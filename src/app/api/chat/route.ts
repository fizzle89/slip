import { graph } from "@/agent";
import {
  coerceMessageLikeToMessage,
  isHumanMessage,
  type BaseMessageLike,
} from "@langchain/core/messages";

export const runtime = "nodejs";

/**
 * Gateway's cloud mode wraps answers in stored-message markers. The browser
 * renders the program itself, so the markers are dropped as the stream passes.
 */
function stripMarkerStream(input: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  const clean = (value: unknown): unknown => {
    if (typeof value === "string") {
      const text = value
        .split("\n")
        .filter((line) => !line.startsWith("]]>openui:"))
        .join("\n");
      // The renderer draws the program; prose before it renders as nothing.
      const start = text.search(/```|^\s*root\s*=/m);
      return start > 0 ? text.slice(start) : text;
    }
    if (Array.isArray(value)) return value.map(clean);
    if (value && typeof value === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = clean(v);
      return out;
    }
    return value;
  };
  return input.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";
        for (const part of parts) {
          const line = part.trim();
          if (!line.startsWith("data: ")) {
            controller.enqueue(encoder.encode(part + "\n\n"));
            continue;
          }
          try {
            const payload = JSON.parse(line.slice(6));
            controller.enqueue(encoder.encode("data: " + JSON.stringify(clean(payload)) + "\n\n"));
          } catch {
            controller.enqueue(encoder.encode(part + "\n\n"));
          }
        }
      },
      flush(controller) {
        if (buffer.trim()) controller.enqueue(encoder.encode(buffer));
      },
    }),
  );
}

/** Stored assistant messages carry host markers the model must never see again. */
function stripMarkers<T extends { content: unknown }>(message: T): T {
  if (typeof message.content === "string") {
    message.content = message.content
      .split("\n")
      .filter((line) => !line.startsWith("]]>openui:"))
      .join("\n");
  }
  return message;
}

/**
 * Stream native LangGraph events. The browser sends the thread's messages, so
 * the model sees the conversation without the server keeping a copy.
 */
export async function POST(request: Request) {
  const { messages: input } = (await request.json()) as { messages?: BaseMessageLike[] };

  if (!Array.isArray(input) || input.length === 0) {
    return Response.json({ error: "messages must be a non-empty array" }, { status: 400 });
  }

  if (!process.env.THESYS_API_KEY && !process.env.SLIP_API_KEY) {
    return Response.json(
      {
        error:
          "No model key configured. Copy .env.example to .env and set THESYS_API_KEY (OpenUI Gateway, free plan) or SLIP_API_KEY with SLIP_BASE_URL. The screens in the README show what the app answers once a key is in place.",
      },
      { status: 503 },
    );
  }

  let messages;
  try {
    messages = input.map(coerceMessageLikeToMessage).map(stripMarkers);
  } catch {
    return Response.json({ error: "messages must contain valid messages" }, { status: 400 });
  }
  if (!isHumanMessage(messages.at(-1)!)) {
    return Response.json({ error: "messages must end with a user message" }, { status: 400 });
  }

  try {
    const stream = await graph.stream(
      { messages: messages.slice(-24) },
      { streamMode: "messages", encoding: "text/event-stream", signal: request.signal },
    );

    return new Response(stripMarkerStream(stream as ReadableStream<Uint8Array>), {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
      },
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : String(error) },
      { status: 502 },
    );
  }
}
