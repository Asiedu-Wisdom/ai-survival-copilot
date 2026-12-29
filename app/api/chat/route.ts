import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM_PROMPT, sourcesFallback } from "@/lib/prompt";
import { cityPromptBlock, isCityId } from "@/lib/cities";
import { placesPromptBlock } from "@/data/resources";
import { allow, clientIp } from "@/lib/rateLimit";
import { MODEL, fallbackParams } from "@/lib/model";
import { unknownSourcesIn } from "@/lib/sources";

export const runtime = "nodejs";
export const maxDuration = 60;

const client = new Anthropic(); // reads ANTHROPIC_API_KEY
const MAX_TURNS = 20;
const MAX_CHARS = 4000;

type ChatTurn = { role: "user" | "assistant"; content: string };

function cityFacts(city: Parameters<typeof cityPromptBlock>[0]): string {
  const places = placesPromptBlock(city);
  return places ? `${cityPromptBlock(city)}\n\n${places}` : cityPromptBlock(city);
}

export async function POST(req: Request) {
  const limit = await allow("chat:" + clientIp(req));
  if (!limit.ok) {
    return new Response(
      limit.reason === "site"
        ? "The assistant has reached its daily limit. Please come back tomorrow. / L'assistant a atteint sa limite du jour, revenez demain."
        : "Too many questions this hour. Please try again later. / Trop de questions cette heure-ci, réessayez plus tard.",
      { status: 429 },
    );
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
    // On models that support it, a policy decline is retried on a default fallback model.
    ...fallbackParams(MODEL),
    system: [
      { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
      // Uncached: today's date (for the last_checked rule) and the city with its Resources places,
      // after the cached block. Lille's places are in the knowledge base, so its list is empty.
      { type: "text", text: `Today's date: ${new Date().toISOString().slice(0, 10)}\n\n<local_city_facts>\n${cityFacts(city)}\n</local_city_facts>` },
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
          // Grounding check: the page marks these links as unchecked; the log shows how often it happens.
          const invented = unknownSourcesIn(answer);
          if (invented.length) console.warn("chat: sources not in knowledge base", { model: MODEL, invented });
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
          : err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.CredentialsError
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
