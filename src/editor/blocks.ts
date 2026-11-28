import type { JSONContent } from '@tiptap/react';
import type { LucideIcon } from 'lucide-react';
import {
  Heading1,
  Heading2,
  Heading3,
  Pilcrow,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  SquareCode,
  Table,
  Image,
  Link,
  Minus,
} from 'lucide-react';

export type Params = Record<string, string | number | boolean>;

export interface Field {
  name: string;
  label: string;
  type: 'text' | 'url' | 'number' | 'checkbox';
  defaultValue: string | number | boolean;
  placeholder?: string;
  required?: boolean;
  min?: number;
  max?: number;
}

export interface BlockDef {
  id: string;
  label: string;
  description: string;
  group: 'Text' | 'Lists' | 'Insert';
  icon: LucideIcon;
  /** Inline blocks are inserted at the cursor rather than as a new block. */
  inline?: boolean;
  fields?: Field[];
  /** Node JSON for the WYSIWYG editor. */
  node: (p: Params) => JSONContent;
  /** Raw Markdown snippet for the code editor. */
  markdown: (p: Params) => string;
}

const text = (t: string, marks?: JSONContent['marks']): JSONContent => ({ type: 'text', text: t, ...(marks ? { marks } : {}) });
const para = (t?: string): JSONContent => ({ type: 'paragraph', ...(t ? { content: [text(t)] } : {}) });

const heading = (level: 1 | 2 | 3): BlockDef => ({
  id: `h${level}`,
  label: `Heading ${level}`,
  description: `${'#'.repeat(level)} Section title`,
  group: 'Text',
  icon: [Heading1, Heading2, Heading3][level - 1],
  node: () => ({ type: 'heading', attrs: { level }, content: [text(`Heading ${level}`)] }),
  markdown: () => `${'#'.repeat(level)} Heading ${level}`,
});

const clampInt = (v: unknown, min: number, max: number, fallback: number) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export const BLOCKS: BlockDef[] = [
  {
    id: 'paragraph',
    label: 'Paragraph',
    description: 'Plain text',
    group: 'Text',
    icon: Pilcrow,
    node: () => para('New paragraph'),
    markdown: () => 'New paragraph',
  },
  heading(1),
  heading(2),
  heading(3),
  {
    id: 'quote',
    label: 'Quote',
    description: '> Blockquote',
    group: 'Text',
    icon: Quote,
    node: () => ({ type: 'blockquote', content: [para('Quote')] }),
    markdown: () => '> Quote',
  },
  {
    id: 'bullet',
    label: 'Bulleted list',
    description: '- Unordered items',
    group: 'Lists',
    icon: List,
    node: () => ({ type: 'bulletList', content: [{ type: 'listItem', content: [para('List item')] }] }),
    markdown: () => '- List item',
  },
  {
    id: 'ordered',
    label: 'Numbered list',
    description: '1. Ordered items',
    group: 'Lists',
    icon: ListOrdered,
    node: () => ({ type: 'orderedList', content: [{ type: 'listItem', content: [para('List item')] }] }),
    markdown: () => '1. List item',
  },
  {
    id: 'task',
    label: 'Task list',
    description: '- [ ] Checkboxes',
    group: 'Lists',
    icon: ListChecks,
    node: () => ({ type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: false }, content: [para('Task')] }] }),
    markdown: () => '- [ ] Task',
  },
  {
    id: 'code',
    label: 'Code block',
    description: '``` Fenced code',
    group: 'Insert',
    icon: SquareCode,
    fields: [{ name: 'language', label: 'Language (optional)', type: 'text', defaultValue: '', placeholder: 'e.g. js, python, bash' }],
    node: (p) => ({
      type: 'codeBlock',
      attrs: { language: String(p.language || '').trim() || null },
      content: [text('code')],
    }),
    markdown: (p) => '```' + String(p.language || '').trim() + '\ncode\n```',
  },
  {
    id: 'table',
    label: 'Table',
    description: 'Rows & columns',
    group: 'Insert',
    icon: Table,
    fields: [
      { name: 'rows', label: 'Rows (including header)', type: 'number', defaultValue: 3, min: 2, max: 50 },
      { name: 'cols', label: 'Columns', type: 'number', defaultValue: 3, min: 1, max: 20 },
    ],
    node: (p) => {
      const rows = clampInt(p.rows, 2, 50, 3);
      const cols = clampInt(p.cols, 1, 20, 3);
      const cols_ = Array.from({ length: cols }, (_, i) => i);
      return {
        type: 'table',
        content: [
          { type: 'tableRow', content: cols_.map((i) => ({ type: 'tableHeader', content: [para(`Header ${i + 1}`)] })) },
          ...Array.from({ length: rows - 1 }, () => ({
            type: 'tableRow',
            content: cols_.map(() => ({ type: 'tableCell', content: [para()] })),
          })),
        ],
      };
    },
    markdown: (p) => {
      const rows = clampInt(p.rows, 2, 50, 3);
      const cols = clampInt(p.cols, 1, 20, 3);
      const row = (cells: string[]) => `| ${cells.join(' | ')} |`;
      const lines = [
        row(Array.from({ length: cols }, (_, i) => `Header ${i + 1}`)),
        row(Array(cols).fill('---')),
        ...Array.from({ length: rows - 1 }, () => row(Array(cols).fill('   '))),
      ];
      return lines.join('\n');
    },
  },
  {
    id: 'image',
    label: 'Image',
    description: '![alt](url)',
    group: 'Insert',
    icon: Image,
    fields: [
      { name: 'src', label: 'Image URL', type: 'url', defaultValue: '', placeholder: 'https://…', required: true },
      { name: 'alt', label: 'Alt text', type: 'text', defaultValue: '', placeholder: 'Describe the image' },
    ],
    node: (p) => ({ type: 'image', attrs: { src: String(p.src), alt: String(p.alt || '') } }),
    markdown: (p) => `![${p.alt || ''}](${p.src})`,
  },
  {
    id: 'link',
    label: 'Link',
    description: '[text](url)',
    group: 'Insert',
    icon: Link,
    inline: true,
    fields: [
      { name: 'text', label: 'Link text', type: 'text', defaultValue: '', placeholder: 'Click here', required: true },
      { name: 'href', label: 'URL', type: 'url', defaultValue: '', placeholder: 'https://…', required: true },
    ],
    node: (p) => text(String(p.text), [{ type: 'link', attrs: { href: String(p.href) } }]),
    markdown: (p) => `[${p.text}](${p.href})`,
  },
  {
    id: 'hr',
    label: 'Divider',
    description: '--- Horizontal rule',
    group: 'Insert',
    icon: Minus,
    node: () => ({ type: 'horizontalRule' }),
    markdown: () => '---',
  },
];

export const getBlock = (id: string) => BLOCKS.find((b) => b.id === id)!;
