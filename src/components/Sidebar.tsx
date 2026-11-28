import { useState } from 'react';
import type { Editor } from '@tiptap/react';
import type { Node as PMNode } from '@tiptap/pm/model';
import { GripVertical, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { BLOCKS } from '../editor/blocks';
import { getTopBlocks, moveBlock, deleteBlock, focusBlock } from '../editor/insert';
import type { View } from '../App';

interface Props {
  view: View;
  editor: Editor;
  onPick: (id: string) => void;
}

export function Sidebar({ view, editor, onPick }: Props) {
  const [tab, setTab] = useState<'blocks' | 'outline'>('blocks');
  const activeTab = view === 'code' ? 'blocks' : tab;

  return (
    <aside className="sidebar">
      <div className="sidebar-tabs" role="tablist">
        <button role="tab" aria-selected={activeTab === 'blocks'} className={activeTab === 'blocks' ? 'is-active' : ''} onClick={() => setTab('blocks')}>
          Blocks
        </button>
        <button
          role="tab"
          aria-selected={activeTab === 'outline'}
          className={activeTab === 'outline' ? 'is-active' : ''}
          onClick={() => setTab('outline')}
          disabled={view === 'code'}
          title={view === 'code' ? 'Outline is available in GUI view' : 'Reorder blocks'}
        >
          Outline
        </button>
      </div>
      {activeTab === 'blocks' ? <BlockPalette onPick={onPick} view={view} /> : <Outline editor={editor} />}
    </aside>
  );
}

function BlockPalette({ onPick, view }: { onPick: (id: string) => void; view: View }) {
  const groups = ['Text', 'Lists', 'Insert'] as const;
  return (
    <div className="palette">
      <p className="sidebar-hint">
        {view === 'code' ? 'Click to insert Markdown at the cursor.' : 'Click to add a block below the cursor.'}
      </p>
      {groups.map((g) => (
        <div key={g} className="palette-group">
          <h4>{g}</h4>
          {BLOCKS.filter((b) => b.group === g).map((b) => (
            <button key={b.id} className="palette-item" onMouseDown={(e) => e.preventDefault()} onClick={() => onPick(b.id)}>
              <span className="palette-icon"><b.icon size={16} /></span>
              <span className="palette-text">
                <span className="palette-label">{b.label}</span>
                <span className="palette-desc">{b.description}</span>
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

const KIND: Record<string, string> = {
  paragraph: 'P',
  bulletList: 'UL',
  orderedList: 'OL',
  taskList: 'TASK',
  blockquote: 'QUOTE',
  codeBlock: 'CODE',
  table: 'TABLE',
  image: 'IMG',
  horizontalRule: 'HR',
};

function describe(node: PMNode) {
  const kind = node.type.name === 'heading' ? `H${node.attrs.level}` : KIND[node.type.name] ?? node.type.name;
  let text = node.textContent.trim();
  if (node.type.name === 'image') text = node.attrs.alt || node.attrs.src || '';
  if (node.type.name === 'horizontalRule') text = '──────';
  if (text.length > 48) text = text.slice(0, 48) + '…';
  return { kind, text: text || '(empty)' };
}

function Outline({ editor }: { editor: Editor }) {
  const blocks = getTopBlocks(editor);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);

  const endDrag = () => {
    setDragIndex(null);
    setDropIndex(null);
  };

  return (
    <div className="outline">
      <p className="sidebar-hint">Drag to reorder. Click to jump to a block.</p>
      <ol
        onDragOver={(e) => {
          if (dragIndex === null) return;
          e.preventDefault();
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (dragIndex !== null && dropIndex !== null) moveBlock(editor, dragIndex, dropIndex);
          endDrag();
        }}
      >
        {blocks.map((b) => {
          const { kind, text } = describe(b.node);
          return (
            <li
              key={`${b.index}-${b.pos}`}
              className={[
                'outline-item',
                dragIndex === b.index ? 'is-dragging' : '',
                dropIndex === b.index ? 'drop-before' : '',
              ].join(' ')}
              draggable
              onDragStart={(e) => {
                setDragIndex(b.index);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(b.index));
              }}
              onDragOver={(e) => {
                if (dragIndex === null) return;
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                const after = e.clientY > rect.top + rect.height / 2;
                setDropIndex(after ? b.index + 1 : b.index);
              }}
              onDragEnd={endDrag}
            >
              <GripVertical size={14} className="grip" />
              <button className="outline-main" onClick={() => focusBlock(editor, b.index)} title={b.node.textContent}>
                <span className={`kind kind-${kind.toLowerCase()}`}>{kind}</span>
                <span className="outline-text">{text}</span>
              </button>
              <span className="outline-actions">
                <button title="Move up" disabled={b.index === 0} onClick={() => moveBlock(editor, b.index, b.index - 1)}>
                  <ArrowUp size={13} />
                </button>
                <button title="Move down" disabled={b.index === blocks.length - 1} onClick={() => moveBlock(editor, b.index, b.index + 2)}>
                  <ArrowDown size={13} />
                </button>
                <button title="Delete block" onClick={() => deleteBlock(editor, b.index)}>
                  <Trash2 size={13} />
                </button>
              </span>
            </li>
          );
        })}
        {dragIndex !== null && (
          <li
            className={`outline-end ${dropIndex === blocks.length ? 'drop-before' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDropIndex(blocks.length);
            }}
          >
            Drop here to move to end
          </li>
        )}
      </ol>
    </div>
  );
}
