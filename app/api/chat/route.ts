import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, sourcesFallback } from "@/lib/prompt";
import { cityPromptBlock, isCityId } from "@/lib/cities";
import { allow } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 60;

const client = new Anthropic(); // reads ANTHROPIC_API_KEY
const MODEL = process.env.CLAUDE_MODEL ?? "claude-opus-5-5";
const MAX_TURNS = 20;
const MAX_CHARS = 4000;

type ChatTurn = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allow(ip)) {
    return new Response("Too many questions this hour. Please try again later. / Trop de questions cette heure-ci, réessayez plus tard.", { status: 429 });
  }

  let turns: ChatTurn[];
  let city: Parameters<typeof cityPromptBlock>[0] = "other";
  try {
    const body = await req.json();
    if (isCityId(body.city)) city = body.city;
    turns = (body.messages as ChatTurn[])
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-MAX_TURNS)
      .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
    if (!turns.length || turns[turns.length - 1].role !== "user") throw new Error("last message must be from the user");
    while (turns[0]?.role === "assistant") turns.shift();
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 4000,
    output_config: { effort: "low" },
    // If the model declines for policy reasons, the API retries on a default fallback model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [
      { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
      { type: "text", text: `<local_city_facts>\n${cityPromptBlock(city)}\n</local_city_facts>` },
    ],
    messages: turns,
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let answer = "";
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            answer += event.delta.text;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "end_turn") {
          const extra = sourcesFallback(answer);
          if (extra) controller.enqueue(encoder.encode(extra));
        }
        if (final.stop_reason === "refusal") {
          controller.enqueue(encoder.encode("\n\nSorry, I can't help with that request. / Désolé, je ne peux pas répondre à cette demande."));
        } else if (final.stop_reason === "max_tokens") {
          controller.enqueue(encoder.encode("\n\n…(answer cut short, ask me to continue)"));
        }
      } catch (err) {
        console.error("chat error", err);
        const msg = err instanceof Anthropic.RateLimitError
          ? "The assistant is busy right now. Please retry in a minute."
          : err instanceof Anthropic.AuthenticationError
            ? "Server is missing a valid ANTHROPIC_API_KEY."
            : "Something went wrong. Please try again.";
        controller.enqueue(encoder.encode(`\n\n[${msg}]`));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
