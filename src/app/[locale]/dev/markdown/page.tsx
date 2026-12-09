import { Markdown } from "@/lib/markdown";
import { MARKDOWN_SAMPLE } from "./sample";

// Dev-only page: every content element rendered by lib/markdown (WEB-04).
export default function DevMarkdownPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <Markdown source={MARKDOWN_SAMPLE} />
    </div>
  );
}
