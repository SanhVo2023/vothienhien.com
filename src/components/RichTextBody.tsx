import React from 'react';

/**
 * Structured renderer for Payload Lexical JSON article bodies.
 *
 * Replaces the old lexicalToParagraphs() flattener that concatenated list
 * items into one run-on string and rendered headings as plain paragraphs
 * (QA-VTH-009/010/019/021/076/080/087/099). Node types map to real HTML:
 * heading -> h2/h3/h4, list/listitem -> ul|ol/li, quote -> blockquote,
 * link -> a, horizontalrule -> hr. Inline formats (bold/italic/underline/
 * strikethrough/code) honor Lexical's format bitmask.
 *
 * Extras, both driven by QA findings:
 * - Markdown pipe tables that were imported as literal text render as real
 *   tables (QA-VTH-011/036/049).
 * - A first paragraph that just repeats the article title is dropped
 *   (QA-VTH-100/186/194).
 */

export type LexicalNode = {
  type?: string;
  tag?: string;
  text?: string;
  format?: number | string;
  listType?: 'bullet' | 'number' | 'check' | string;
  url?: string;
  fields?: { url?: string; newTab?: boolean; linkType?: string };
  newTab?: boolean;
  children?: LexicalNode[];
  value?: { url?: string; alt?: string };
};

export type LexicalContent = { root?: LexicalNode } | null | undefined;

// Lexical inline-format bitmask.
const FORMAT_BOLD = 1;
const FORMAT_ITALIC = 2;
const FORMAT_STRIKETHROUGH = 4;
const FORMAT_UNDERLINE = 8;
const FORMAT_CODE = 16;

export function lexicalPlainText(node: LexicalNode | undefined): string {
  if (!node) return '';
  if (typeof node.text === 'string') return node.text;
  return (node.children ?? []).map(lexicalPlainText).join('');
}

/** First real paragraph's text — used for meta-description fallbacks. */
export function lexicalFirstParagraph(content: LexicalContent, skipText?: string): string {
  const children = content?.root?.children ?? [];
  const normalizedSkip = (skipText ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  for (const child of children) {
    if (child.type !== 'paragraph') continue;
    const text = lexicalPlainText(child).replace(/\s+/g, ' ').trim();
    if (!text) continue;
    if (normalizedSkip && text.toLowerCase() === normalizedSkip) continue;
    if (isPipeRow(text)) continue;
    return text;
  }
  return '';
}

/** Word-boundary truncation for meta descriptions. */
export function truncateDescription(text: string, max = 158): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 60 ? lastSpace : max).trimEnd()}…`;
}

function renderText(node: LexicalNode, key: number): React.ReactNode {
  let el: React.ReactNode = node.text ?? '';
  const format = typeof node.format === 'number' ? node.format : 0;
  if (format & FORMAT_CODE) el = <code key={key}>{el}</code>;
  if (format & FORMAT_BOLD) el = <strong key={key}>{el}</strong>;
  if (format & FORMAT_ITALIC) el = <em key={key}>{el}</em>;
  if (format & FORMAT_UNDERLINE) el = <u key={key}>{el}</u>;
  if (format & FORMAT_STRIKETHROUGH) el = <s key={key}>{el}</s>;
  return typeof el === 'string' ? <React.Fragment key={key}>{el}</React.Fragment> : el;
}

function renderInline(nodes: LexicalNode[] | undefined): React.ReactNode[] {
  return (nodes ?? []).map((node, i) => {
    if (typeof node.text === 'string') return renderText(node, i);
    if (node.type === 'link' || node.type === 'autolink') {
      const href = node.fields?.url ?? node.url ?? '#';
      const newTab = node.fields?.newTab ?? node.newTab;
      return (
        <a key={i} href={href} {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {renderInline(node.children)}
        </a>
      );
    }
    if (node.type === 'linebreak') return <br key={i} />;
    return <React.Fragment key={i}>{renderInline(node.children)}</React.Fragment>;
  });
}

// ── Markdown pipe-table support ─────────────────────────────────────────────
// Some imported bodies carry literal "| a | b |" rows as plain paragraphs.
function isPipeRow(text: string): boolean {
  const t = text.trim();
  return t.startsWith('|') && t.endsWith('|') && t.split('|').length >= 3;
}
function isSeparatorRow(text: string): boolean {
  return /^\|[\s:|-]+\|$/.test(text.trim()) && text.includes('-');
}
function splitRow(text: string): string[] {
  return text
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function renderPipeTable(rows: string[], key: number): React.ReactNode {
  const bodyRows = rows.filter((r) => !isSeparatorRow(r)).map(splitRow);
  if (bodyRows.length === 0) return null;
  const hasSeparator = rows.some(isSeparatorRow);
  const [head, ...rest] = bodyRows;
  const body = hasSeparator ? rest : bodyRows;
  return (
    <div key={key} className="overflow-x-auto my-6">
      <table>
        {hasSeparator && (
          <thead>
            <tr>
              {head.map((cell, i) => (
                <th key={i}>{cell}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {body.map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => (
                <td key={ci}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Collect pipe rows from a paragraph node: either the whole paragraph is one
// row, or it holds several rows separated by linebreak nodes.
function paragraphPipeRows(node: LexicalNode): string[] | null {
  const lines: string[] = [];
  let current = '';
  for (const child of node.children ?? []) {
    if (child.type === 'linebreak') {
      if (current.trim()) lines.push(current);
      current = '';
    } else {
      current += lexicalPlainText(child);
    }
  }
  if (current.trim()) lines.push(current);
  if (lines.length > 0 && lines.every((l) => isPipeRow(l))) return lines;
  return null;
}

function renderBlock(node: LexicalNode, key: number): React.ReactNode {
  switch (node.type) {
    case 'heading': {
      const tag = node.tag === 'h1' ? 'h2' : (node.tag ?? 'h2'); // never emit a second h1
      const Tag = (['h2', 'h3', 'h4', 'h5', 'h6'].includes(tag) ? tag : 'h2') as 'h2';
      return <Tag key={key}>{renderInline(node.children)}</Tag>;
    }
    case 'list': {
      const ListTag = node.listType === 'number' ? 'ol' : 'ul';
      return (
        <ListTag key={key}>
          {(node.children ?? []).map((item, i) => (
            <li key={i}>
              {(item.children ?? []).some((c) => c.type === 'list')
                ? (item.children ?? []).map((c, j) =>
                    c.type === 'list' ? renderBlock(c, j) : <React.Fragment key={j}>{renderInline([c])}</React.Fragment>,
                  )
                : renderInline(item.children)}
            </li>
          ))}
        </ListTag>
      );
    }
    case 'quote':
      return <blockquote key={key}>{renderInline(node.children)}</blockquote>;
    case 'horizontalrule':
      return <hr key={key} />;
    case 'upload': {
      const url = node.value?.url;
      if (!url) return null;
      // eslint-disable-next-line @next/next/no-img-element
      return <img key={key} src={url} alt={node.value?.alt ?? ''} className="my-6" />;
    }
    case 'paragraph':
    default: {
      const text = lexicalPlainText(node).trim();
      if (!text) return null;
      return <p key={key}>{renderInline(node.children)}</p>;
    }
  }
}

export default function RichTextBody({
  content,
  title,
}: {
  content: LexicalContent;
  title?: string;
}) {
  const children = content?.root?.children ?? [];
  const blocks: React.ReactNode[] = [];
  const normalizedTitle = (title ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  let seenBody = false;

  let i = 0;
  while (i < children.length) {
    const node = children[i];

    // Drop a leading paragraph/heading that just repeats the article title.
    if (!seenBody) {
      const text = lexicalPlainText(node).replace(/\s+/g, ' ').trim();
      if (text && normalizedTitle && text.toLowerCase() === normalizedTitle) {
        i += 1;
        continue;
      }
      if (text) seenBody = true;
    }

    // Group consecutive markdown pipe-row paragraphs into one table.
    if (node.type === 'paragraph') {
      const rows = paragraphPipeRows(node);
      if (rows) {
        const tableRows = [...rows];
        let j = i + 1;
        while (j < children.length && children[j].type === 'paragraph') {
          const more = paragraphPipeRows(children[j]);
          if (!more) break;
          tableRows.push(...more);
          j += 1;
        }
        if (tableRows.length >= 2) {
          blocks.push(renderPipeTable(tableRows, i));
          i = j;
          continue;
        }
      }
    }

    blocks.push(renderBlock(node, i));
    i += 1;
  }

  return <>{blocks}</>;
}
