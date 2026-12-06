import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MarkdownRenderer } from '../components/ui/MarkdownRenderer';

describe('MarkdownRenderer', () => {
  it('renders headings, bullet lists, inline code, and fenced code blocks cleanly', () => {
    const md = `### TypeScript \`unknown\` vs \`any\`

- **\`any\`**: Opts out of type checking.
- **\`unknown\`**: Requires narrowing before access.

\`\`\`ts
function parse(val: unknown): string {
  return typeof val === 'string' ? val.toUpperCase() : '';
}
\`\`\`

Read [TypeScript Docs](https://www.typescriptlang.org/docs/).`;

    const html = renderToStaticMarkup(React.createElement(MarkdownRenderer, { content: md }));

    expect(html).toContain('<ul');
    expect(html).toContain('<strong');
    expect(html).toContain('<code');
    expect(html).toContain('<pre');
    expect(html).toContain('>ts<');
    expect(html).toContain('href="https://www.typescriptlang.org/docs/"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('escapes raw HTML tags and refuses javascript: URLs for XSS safety', () => {
    const malicious =
      '<script>alert(1)</script> and [click me](javascript:alert(2))';
    const html = renderToStaticMarkup(
      React.createElement(MarkdownRenderer, { content: malicious })
    );

    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('href="javascript:');
  });
});
