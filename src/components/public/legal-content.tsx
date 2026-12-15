import { cn } from "@/lib/utils";

/**
 * Renders the plain-text legal copy stored in the database.
 *
 * Supports `## ` headings, blank-line separated paragraphs, `- ` bullet
 * lists and `**bold**` emphasis — enough structure for policy documents
 * without pulling in a markdown renderer.
 */
export function LegalContent({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const blocks = content.split(/\n{2,}/);

  return (
    <div className={cn("space-y-5", className)}>
      {blocks.map((block, index) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith("## ")) {
          return (
            <h2
              key={index}
              className="pt-3 text-[17px] font-semibold tracking-tight text-body"
            >
              {trimmed.slice(3)}
            </h2>
          );
        }

        if (trimmed.startsWith("### ")) {
          return (
            <h3
              key={index}
              className="pt-2 text-[15px] font-semibold tracking-tight text-body"
            >
              {trimmed.slice(4)}
            </h3>
          );
        }

        const lines = trimmed.split("\n");
        if (lines.every((line) => line.trim().startsWith("- "))) {
          return (
            <ul key={index} className="list-disc space-y-1.5 pl-5 text-[14px] leading-relaxed text-muted">
              {lines.map((line, lineIndex) => (
                <li key={lineIndex}>{inlineBold(line.trim().slice(2))}</li>
              ))}
            </ul>
          );
        }

        return (
          <p key={index} className="text-[14px] leading-relaxed text-muted">
            {inlineBold(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

function inlineBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={index} className="font-semibold text-body">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}
