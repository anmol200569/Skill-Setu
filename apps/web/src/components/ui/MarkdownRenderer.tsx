import React from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Match inline code, bold, italic, or markdown links safely
  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `inline-${keyCounter++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          className="px-1 py-0.5 rounded bg-muted font-mono text-[11px] text-foreground"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (linkMatch) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#C2410C] underline hover:opacity-80"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function MarkdownRenderer({ content, className = '' }: MarkdownRendererProps) {
  const blocks = content.split(/```/);

  return (
    <div className={`space-y-2 leading-relaxed ${className}`}>
      {blocks.map((block, blockIdx) => {
        // Odd indices are fenced code blocks
        if (blockIdx % 2 === 1) {
          const firstNewline = block.indexOf('\n');
          const codeBody = firstNewline !== -1 ? block.slice(firstNewline + 1) : block;
          return (
            <pre
              key={`code-${blockIdx}`}
              className="p-2.5 rounded-lg bg-[#1B2A4A] text-[#FAF8F4] font-mono text-[11px] overflow-x-auto"
            >
              <code>{codeBody.trim()}</code>
            </pre>
          );
        }

        const lines = block.split('\n');
        const elements: React.ReactNode[] = [];
        let listItems: { ordered: boolean; items: string[] } | null = null;

        const flushList = (idxKey: number) => {
          if (!listItems) return;
          if (listItems.ordered) {
            elements.push(
              <ol key={`ol-${blockIdx}-${idxKey}`} className="list-decimal pl-4 space-y-1">
                {listItems.items.map((item, idx) => (
                  <li key={idx}>{renderInlineMarkdown(item)}</li>
                ))}
              </ol>
            );
          } else {
            elements.push(
              <ul key={`ul-${blockIdx}-${idxKey}`} className="list-disc pl-4 space-y-1">
                {listItems.items.map((item, idx) => (
                  <li key={idx}>{renderInlineMarkdown(item)}</li>
                ))}
              </ul>
            );
          }
          listItems = null;
        };

        lines.forEach((rawLine, lineIdx) => {
          const line = rawLine.trim();
          if (!line) {
            flushList(lineIdx);
            return;
          }

          const ulMatch = line.match(/^[-*•]\s+(.+)$/);
          if (ulMatch) {
            if (listItems && listItems.ordered) flushList(lineIdx);
            if (!listItems) listItems = { ordered: false, items: [] };
            listItems.items.push(ulMatch[1]);
            return;
          }

          const olMatch = line.match(/^\d+\.\s+(.+)$/);
          if (olMatch) {
            if (listItems && !listItems.ordered) flushList(lineIdx);
            if (!listItems) listItems = { ordered: true, items: [] };
            listItems.items.push(olMatch[1]);
            return;
          }

          flushList(lineIdx);

          const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
          if (headingMatch) {
            elements.push(
              <p key={`h-${blockIdx}-${lineIdx}`} className="font-semibold text-foreground pt-1">
                {renderInlineMarkdown(headingMatch[2])}
              </p>
            );
            return;
          }

          elements.push(
            <p key={`p-${blockIdx}-${lineIdx}`}>{renderInlineMarkdown(line)}</p>
          );
        });

        flushList(lines.length);
        return <React.Fragment key={`blk-${blockIdx}`}>{elements}</React.Fragment>;
      })}
    </div>
  );
}
