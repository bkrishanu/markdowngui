import type { Editor } from '@tiptap/react';
import type { LucideIcon } from 'lucide-react';
import {
  Bold,
  Italic,
  Strikethrough,
  Code,
  Heading1,
  Heading2,
  Heading3,
  Pilcrow,
  List,
  ListOrdered,
  ListChecks,
  Quote,
  SquareCode,
  Minus,
  Link,
  Unlink,
  Image,
  Table,
  Undo2,
  Redo2,
} from 'lucide-react';

interface Props {
  editor: Editor;
  onRequestBlock: (id: string) => void;
  onLink: () => void;
}

interface Btn {
  icon: LucideIcon;
  title: string;
  run: () => void;
  active?: boolean;
  disabled?: boolean;
}

export function Toolbar({ editor, onRequestBlock, onLink }: Props) {
  const c = () => editor.chain().focus();
  const groups: Btn[][] = [
    [
      { icon: Undo2, title: 'Undo (Ctrl+Z)', run: () => c().undo().run(), disabled: !editor.can().undo() },
      { icon: Redo2, title: 'Redo (Ctrl+Y)', run: () => c().redo().run(), disabled: !editor.can().redo() },
    ],
    [
      { icon: Pilcrow, title: 'Paragraph', run: () => c().setParagraph().run(), active: editor.isActive('paragraph') },
      { icon: Heading1, title: 'Heading 1', run: () => c().toggleHeading({ level: 1 }).run(), active: editor.isActive('heading', { level: 1 }) },
      { icon: Heading2, title: 'Heading 2', run: () => c().toggleHeading({ level: 2 }).run(), active: editor.isActive('heading', { level: 2 }) },
      { icon: Heading3, title: 'Heading 3', run: () => c().toggleHeading({ level: 3 }).run(), active: editor.isActive('heading', { level: 3 }) },
    ],
    [
      { icon: Bold, title: 'Bold (Ctrl+B)', run: () => c().toggleBold().run(), active: editor.isActive('bold') },
      { icon: Italic, title: 'Italic (Ctrl+I)', run: () => c().toggleItalic().run(), active: editor.isActive('italic') },
      { icon: Strikethrough, title: 'Strikethrough', run: () => c().toggleStrike().run(), active: editor.isActive('strike') },
      { icon: Code, title: 'Inline code', run: () => c().toggleCode().run(), active: editor.isActive('code') },
      { icon: Link, title: 'Link', run: onLink, active: editor.isActive('link') },
      { icon: Unlink, title: 'Remove link', run: () => c().extendMarkRange('link').unsetLink().run(), disabled: !editor.isActive('link') },
    ],
    [
      { icon: List, title: 'Bulleted list', run: () => c().toggleBulletList().run(), active: editor.isActive('bulletList') },
      { icon: ListOrdered, title: 'Numbered list', run: () => c().toggleOrderedList().run(), active: editor.isActive('orderedList') },
      { icon: ListChecks, title: 'Task list', run: () => c().toggleTaskList().run(), active: editor.isActive('taskList') },
      { icon: Quote, title: 'Quote', run: () => c().toggleBlockquote().run(), active: editor.isActive('blockquote') },
      { icon: SquareCode, title: 'Code block', run: () => c().toggleCodeBlock().run(), active: editor.isActive('codeBlock') },
    ],
    [
      { icon: Image, title: 'Insert image', run: () => onRequestBlock('image') },
      { icon: Table, title: 'Insert table', run: () => onRequestBlock('table') },
      { icon: Minus, title: 'Divider', run: () => c().setHorizontalRule().run() },
    ],
  ];

  const inTable = editor.isActive('table');

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      {groups.map((group, gi) => (
        <div className="toolbar-group" key={gi}>
          {group.map((b) => (
            <button
              key={b.title}
              className={`icon-btn ${b.active ? 'is-active' : ''}`}
              title={b.title}
              aria-label={b.title}
              aria-pressed={b.active}
              disabled={b.disabled}
              onMouseDown={(e) => e.preventDefault()}
              onClick={b.run}
            >
              <b.icon size={16} />
            </button>
          ))}
        </div>
      ))}
      {inTable && (
        <div className="toolbar-group table-tools">
          <span className="toolbar-label">Table</span>
          <button className="chip" onClick={() => c().addRowAfter().run()}>+ Row</button>
          <button className="chip" onClick={() => c().addColumnAfter().run()}>+ Col</button>
          <button className="chip" onClick={() => c().deleteRow().run()}>− Row</button>
          <button className="chip" onClick={() => c().deleteColumn().run()}>− Col</button>
          <button className="chip danger" onClick={() => c().deleteTable().run()}>Delete</button>
        </div>
      )}
    </div>
  );
}
