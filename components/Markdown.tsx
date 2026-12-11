import { markdownToHtml } from "@/lib/markdown";

// Rendering rules and escaping live in lib/markdown.ts (tested in tests/markdown.test.ts).
export function Markdown({ text }: { text: string }) {
  return <div className="md" dangerouslySetInnerHTML={{ __html: markdownToHtml(text) }} />;
}
