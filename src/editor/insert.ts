import type { Editor, JSONContent } from '@tiptap/react';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import type { Node as PMNode } from '@tiptap/pm/model';
import type { EditorView } from '@codemirror/view';

/**
 * Insert a block into the WYSIWYG editor after the block containing the
 * cursor. An empty paragraph at the cursor is replaced instead.
 */
export function insertBlockInEditor(editor: Editor, content: JSONContent, inline = false) {
  if (inline) {
    editor.chain().focus().insertContent(content).run();
    return;
  }
  const { selection } = editor.state;
  const { $from } = selection;
  if ($from.depth === 0) {
    editor.chain().focus().insertContentAt(selection.from, content).run();
    return;
  }
  const top = $from.node(1);
  const start = $from.before(1);
  const end = $from.after(1);
  if (top.type.name === 'paragraph' && top.content.size === 0) {
    editor.chain().focus().insertContentAt({ from: start, to: end }, content).run();
  } else {
    editor.chain().focus().insertContentAt(end, content).run();
  }
}

/** Insert a Markdown snippet into CodeMirror, keeping blank lines around blocks. */
export function insertBlockInCode(view: EditorView | undefined, snippet: string, inline = false) {
  if (!view) return;
  const { state } = view;
  const sel = state.selection.main;

  if (inline) {
    view.dispatch({ changes: { from: sel.from, to: sel.to, insert: snippet }, selection: { anchor: sel.from + snippet.length } });
    view.focus();
    return;
  }

  const line = state.doc.lineAt(sel.head);
  const isBlank = line.text.trim() === '';
  const prevBlank = line.number === 1 || state.doc.line(line.number - 1).text.trim() === '';
  const nextNonBlank = line.number < state.doc.lines && state.doc.line(line.number + 1).text.trim() !== '';
  const suffix = nextNonBlank ? '\n' : '';

  let from: number;
  let to: number;
  let insert: string;
  if (isBlank) {
    from = line.from;
    to = line.to;
    insert = (prevBlank ? '' : '\n') + snippet + suffix;
  } else {
    from = to = line.to;
    insert = '\n\n' + snippet + suffix;
  }
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor: from + insert.length - suffix.length },
    scrollIntoView: true,
  });
  view.focus();
}

export interface TopBlock {
  node: PMNode;
  pos: number;
  index: number;
}

export function getTopBlocks(editor: Editor): TopBlock[] {
  const blocks: TopBlock[] = [];
  editor.state.doc.forEach((node, pos, index) => blocks.push({ node, pos, index }));
  return blocks;
}

/** Move top-level block `from` so that it ends up before original index `before`. */
export function moveBlock(editor: Editor, from: number, before: number) {
  const { state } = editor;
  const { doc } = state;
  if (from < 0 || from >= doc.childCount) return;
  const to = before > from ? before - 1 : before; // index after removal
  if (to === from) return;

  const node = doc.child(from);
  let fromPos = 0;
  for (let i = 0; i < from; i++) fromPos += doc.child(i).nodeSize;

  const tr = state.tr.delete(fromPos, fromPos + node.nodeSize);
  let target = 0;
  for (let i = 0; i < to; i++) target += tr.doc.child(i).nodeSize;
  tr.insert(target, node);
  editor.view.dispatch(tr.scrollIntoView());
}

export function deleteBlock(editor: Editor, index: number) {
  const { state } = editor;
  const block = getTopBlocks(editor)[index];
  if (!block) return;
  editor.view.dispatch(state.tr.delete(block.pos, block.pos + block.node.nodeSize));
}

export function focusBlock(editor: Editor, index: number) {
  const block = getTopBlocks(editor)[index];
  if (!block) return;
  const { state } = editor;
  const selection = block.node.isAtom
    ? NodeSelection.create(state.doc, block.pos)
    : TextSelection.near(state.doc.resolve(block.pos + 1));
  editor.view.dispatch(state.tr.setSelection(selection).scrollIntoView());
  editor.view.focus();
}
