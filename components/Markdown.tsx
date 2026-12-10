import Link from "next/link";
import type { ReactNode } from "react";

function safeHref(href: string): string | null {
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  try {
    const url = new URL(href);
    if (url.protocol === "https:" || url.protocol === "http:") return url.toString();
  } catch {
    return null;
  }
  return null;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const key = `${keyPrefix}-${index}`;
    if (match[2]) {
      nodes.push(<strong key={key}>{match[2]}</strong>);
    } else if (match[3]) {
      nodes.push(<em key={key}>{match[3]}</em>);
    } else if (match[4] && match[5]) {
      const href = safeHref(match[5]);
      if (!href) {
        nodes.push(match[4]);
      } else if (href.startsWith("/")) {
        nodes.push(
          <Link key={key} href={href} className="font-medium text-brand hover:text-brand-dark">
            {match[4]}
          </Link>,
        );
      } else {
        nodes.push(
          <a
            key={key}
            href={href}
            className="font-medium text-brand hover:text-brand-dark"
            rel="noopener noreferrer"
            target="_blank"
          >
            {match[4]}
          </a>,
        );
      }
    }
    lastIndex = match.index + match[0].length;
    index += 1;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes.length ? nodes : [text];
}

function paragraphClass() {
  return "max-w-3xl text-[0.9875rem] leading-[1.75] text-zinc-600 sm:text-lg sm:leading-[1.7]";
}

export function Markdown({ source }: { source: string }) {
  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/);

  return (
    <div className="space-y-5">
      {blocks.map((block, index) => {
        const trimmed = block.trim();
        if (!trimmed) return null;
        const lines = trimmed.split("\n").map((line) => line.trim());
        const heading = /^(#{1,3})\s+(.+)$/.exec(lines[0] ?? "");
        if (heading && lines.length === 1) {
          const level = heading[1].length;
          const text = renderInline(heading[2], `h-${index}`);
          if (level === 1) {
            return (
              <h2
                key={index}
                className="font-heading text-[1.75rem] leading-[1.15] text-brand-dark sm:text-4xl"
              >
                {text}
              </h2>
            );
          }
          return (
            <h3 key={index} className="font-heading text-2xl leading-snug text-brand-dark">
              {text}
            </h3>
          );
        }

        const unordered = lines.every((line) => /^[-*]\s+/.test(line));
        const ordered = lines.every((line) => /^\d+\.\s+/.test(line));
        if (unordered || ordered) {
          const items = lines.map((line) => line.replace(/^([-*]|\d+\.)\s+/, ""));
          const ListTag = ordered ? "ol" : "ul";
          return (
            <ListTag
              key={index}
              className={`${paragraphClass()} ${ordered ? "list-decimal" : "list-disc"} space-y-2 pl-5`}
            >
              {items.map((item, itemIndex) => (
                <li key={`${index}-${itemIndex}`}>{renderInline(item, `li-${index}-${itemIndex}`)}</li>
              ))}
            </ListTag>
          );
        }

        return (
          <p key={index} className={paragraphClass()}>
            {renderInline(lines.join(" "), `p-${index}`)}
          </p>
        );
      })}
    </div>
  );
}
