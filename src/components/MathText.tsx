import React, { useState } from 'react';
import katex from 'katex';
import { Check, Copy } from 'lucide-react';

interface MathTextProps {
  content: string;
  className?: string;
  showRawMarkdown?: boolean;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#124;/g, '|')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function renderKatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return tex;
  }
}

function renderInlineSegments(text: string): React.ReactNode[] {
  // Tokenize <code>...</code>, triple-backtick inline, inline code `...`, inline math $...$, bold **...**, italic *...*
  const parts = text.split(
    /(<code>[\s\S]*?<\/code>|```[^`\n]+```|`[^`\n]+`|\$[^$\n]+\$|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g,
  );
  return parts.map((part, idx) => {
    if (part.startsWith('<code>') && part.endsWith('</code>')) {
      const inner = decodeHtmlEntities(part.slice(6, -7));
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 bg-slate-200/75 text-slate-950 font-mono text-xs font-medium rounded border border-slate-300/80"
        >
          {inner}
        </code>
      );
    }
    if (part.startsWith('```') && part.endsWith('```') && part.length > 6) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 bg-slate-200/75 text-slate-950 font-mono text-xs font-medium rounded border border-slate-300/80"
        >
          {part.slice(3, -3)}
        </code>
      );
    }
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      const html = renderKatex(part.slice(1, -1), false);
      return (
        <span
          key={idx}
          className="inline-block align-middle px-0.5"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 bg-slate-200/75 text-slate-950 font-mono text-xs font-medium rounded border border-slate-300/80"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-slate-800">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{decodeHtmlEntities(part)}</React.Fragment>;
  });
}

const FencedCodeBlock: React.FC<{ lang: string; code: string }> = ({ lang, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="my-3 border border-slate-700 rounded-md overflow-hidden bg-slate-950 shadow-xs">
      <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-700 flex items-center justify-between text-[11px] font-mono text-slate-200">
        <span>{lang || 'python'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-slate-200 hover:text-white cursor-pointer"
        >
          {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3.5 text-xs font-mono text-slate-50 overflow-x-auto leading-relaxed whitespace-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
};

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(trimmed);
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

type Segment =
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'prose'; text: string };

function splitFencedSegments(normalized: string): Segment[] {
  const lines = normalized.split('\n');
  const segments: Segment[] = [];
  let proseBuf: string[] = [];
  let codeBuf: string[] = [];
  let inCode = false;
  let codeLang = 'python';

  const flushProse = () => {
    if (proseBuf.length > 0) {
      const text = proseBuf.join('\n');
      if (text.trim()) segments.push({ kind: 'prose', text });
      proseBuf = [];
    }
  };

  const flushCode = () => {
    const code = codeBuf.join('\n').replace(/\n+$/, '');
    segments.push({ kind: 'code', lang: codeLang, code });
    codeBuf = [];
    inCode = false;
    codeLang = 'python';
  };

  for (const line of lines) {
    if (!inCode) {
      const openMatch = line.match(/^\s{0,3}```(.*)$/);
      if (openMatch) {
        const rest = openMatch[1];
        // Single-line fenced block: ```some code```
        const trimmedRest = rest.trim();
        if (trimmedRest.endsWith('```') && trimmedRest.length >= 3) {
          flushProse();
          const inlineCode = trimmedRest.slice(0, -3).trim();
          segments.push({ kind: 'code', lang: 'python', code: inlineCode });
          continue;
        }
        flushProse();
        inCode = true;
        if (/^[a-zA-Z0-9_+-]{1,20}$/.test(trimmedRest)) {
          codeLang = trimmedRest;
        } else {
          codeLang = 'python';
          if (trimmedRest.length > 0) {
            codeBuf.push(rest);
          }
        }
      } else {
        proseBuf.push(line);
      }
    } else {
      if (/^\s{0,3}```\s*$/.test(line)) {
        flushCode();
      } else if (line.trimEnd().endsWith('```') && line.trim() !== '```') {
        const withoutEnd = line.replace(/```\s*$/, '');
        if (withoutEnd.length > 0) codeBuf.push(withoutEnd);
        flushCode();
      } else {
        codeBuf.push(line);
      }
    }
  }

  // Handle unclosed ``` block cleanly at EOF (e.g. interpolation notebooks)
  if (inCode) {
    flushCode();
  }
  flushProse();
  return segments;
}

const MarkdownProseChunk: React.FC<{ text: string }> = ({ text }) => {
  const blocks = text.split(/(\$\$[\s\S]*?\$\$)/g);

  return (
    <div className="space-y-2.5 text-sm text-slate-700 leading-relaxed">
      {blocks.map((block, bIdx) => {
        const trimmedBlock = block.trim();
        if (!trimmedBlock) return null;

        if (trimmedBlock.startsWith('$$') && trimmedBlock.endsWith('$$')) {
          const tex = trimmedBlock.slice(2, -2);
          const html = renderKatex(tex, true);
          return (
            <div
              key={`disp-${bIdx}`}
              className="my-3 py-2.5 px-4 bg-slate-50 border border-slate-200 rounded-md overflow-x-auto text-slate-900"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }

        const lines = block.split('\n');
        const elements: React.ReactNode[] = [];
        let i = 0;

        while (i < lines.length) {
          const line = lines[i];
          const trimmed = line.trim();
          if (!trimmed) {
            i++;
            continue;
          }

          // Detect Markdown table: current line has | and next line is separator |---|
          if (
            trimmed.includes('|') &&
            i + 1 < lines.length &&
            isTableSeparatorLine(lines[i + 1])
          ) {
            const headers = splitTableRow(trimmed);
            i += 2;
            const rows: string[][] = [];
            while (i < lines.length && lines[i].trim().includes('|') && !isTableSeparatorLine(lines[i])) {
              rows.push(splitTableRow(lines[i]));
              i++;
            }
            elements.push(
              <div key={`tbl-${bIdx}-${i}`} className="my-3 overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full text-xs border-collapse bg-white">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-900">
                      {headers.map((h, hi) => (
                        <th key={hi} className="py-2 px-3 text-left font-semibold">
                          {renderInlineSegments(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, ri) => (
                      <tr key={ri} className="border-b border-slate-100 last:border-b-0">
                        {headers.map((_, ci) => (
                          <td key={ci} className="py-2 px-3 text-slate-700 align-top">
                            {renderInlineSegments(row[ci] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>,
            );
            continue;
          }

          if (/^---+$/.test(trimmed)) {
            elements.push(<hr key={`hr-${bIdx}-${i}`} className="my-4 border-slate-200" />);
            i++;
            continue;
          }

          if (trimmed.startsWith('#### ')) {
            elements.push(
              <h5 key={`h4-${bIdx}-${i}`} className="text-xs font-semibold text-slate-800 pt-1">
                {renderInlineSegments(trimmed.slice(5))}
              </h5>,
            );
            i++;
            continue;
          }

          if (trimmed.startsWith('### ')) {
            elements.push(
              <h4 key={`h3-${bIdx}-${i}`} className="text-sm font-semibold text-slate-800 pt-1.5">
                {renderInlineSegments(trimmed.slice(4))}
              </h4>,
            );
            i++;
            continue;
          }

          if (trimmed.startsWith('## ')) {
            elements.push(
              <h3 key={`h2-${bIdx}-${i}`} className="text-base font-semibold text-slate-900 pt-2">
                {renderInlineSegments(trimmed.slice(3))}
              </h3>,
            );
            i++;
            continue;
          }

          if (trimmed.startsWith('# ')) {
            elements.push(
              <h2 key={`h1-${bIdx}-${i}`} className="text-lg font-bold text-slate-900 pt-2">
                {renderInlineSegments(trimmed.slice(2))}
              </h2>,
            );
            i++;
            continue;
          }

          if (trimmed.startsWith('> ')) {
            elements.push(
              <div
                key={`bq-${bIdx}-${i}`}
                className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700"
              >
                {renderInlineSegments(trimmed.slice(2))}
              </div>,
            );
            i++;
            continue;
          }

          if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
            elements.push(
              <div key={`ul-${bIdx}-${i}`} className="flex gap-2 pl-2">
                <span className="text-slate-400 select-none">•</span>
                <div className="flex-1">{renderInlineSegments(trimmed.slice(2))}</div>
              </div>,
            );
            i++;
            continue;
          }

          if (/^\d+\.\s/.test(trimmed)) {
            const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
            if (match) {
              elements.push(
                <div key={`ol-${bIdx}-${i}`} className="flex gap-2 pl-2">
                  <span className="font-mono text-xs text-slate-500 pt-0.5 shrink-0">{match[1]}</span>
                  <div className="flex-1">{renderInlineSegments(match[2])}</div>
                </div>,
              );
              i++;
              continue;
            }
          }

          elements.push(<p key={`p-${bIdx}-${i}`}>{renderInlineSegments(trimmed)}</p>);
          i++;
        }

        return <React.Fragment key={`txt-${bIdx}`}>{elements}</React.Fragment>;
      })}
    </div>
  );
};

export const MathText: React.FC<MathTextProps> = ({
  content,
  className = '',
  showRawMarkdown = false,
}) => {
  const normalized = content.replace(/\r\n/g, '\n');

  if (showRawMarkdown) {
    return <FencedCodeBlock lang="markdown" code={normalized} />;
  }

  const segments = splitFencedSegments(normalized);

  return (
    <div className={`space-y-2.5 ${className}`}>
      {segments.map((seg, idx) =>
        seg.kind === 'code' ? (
          <FencedCodeBlock key={`code-${idx}`} lang={seg.lang} code={seg.code} />
        ) : (
          <MarkdownProseChunk key={`prose-${idx}`} text={seg.text} />
        ),
      )}
    </div>
  );
};
