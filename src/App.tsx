import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import type { ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { editorExtensions, getMarkdown } from './editor/extensions';
import { getBlock, type Params } from './editor/blocks';
import { insertBlockInEditor, insertBlockInCode } from './editor/insert';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { Sidebar } from './components/Sidebar';
import { Preview } from './components/Preview';
import { Modal, type ModalConfig } from './components/Modal';
import { openFile, saveFile, downloadFile, ensureExtension, isMarkdownFile, readDroppedFile } from './lib/file';
import { buildHtmlDocument, deriveTitle } from './lib/markdown';
import { loadDraft, saveDraft } from './lib/storage';
import { WELCOME } from './welcome';

// CodeMirror is large, so load it only when the Code view is first opened.
const CodeEditor = lazy(() => import('./components/CodeEditor').then((m) => ({ default: m.CodeEditor })));

export type View ='gui' | 'code' | 'preview';

const DEFAULT_NAME = 'untitled.md';

export default function App() {
  const [draft] = useState(loadDraft);
  const [markdown, setMarkdown] = useState(draft?.markdown ?? WELCOME);
  const [savedMarkdown, setSavedMarkdown] = useState(draft?.savedMarkdown ?? WELCOME);
  const [fileName, setFileName] = useState(draft?.fileName ?? 'welcome.md');
  const [view, setView] = useState<View>(draft?.view ?? 'gui');
  const [split, setSplit] = useState(draft?.split ?? true);
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 900);
  const [modal, setModal] = useState<ModalConfig | null>(null);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleRef = useRef<FileSystemFileHandle | null>(null);
  const cmRef = useRef<ReactCodeMirrorRef>(null);

  const editor = useEditor({
    extensions: editorExtensions,
    content: markdown,
    editorProps: { attributes: { class: 'markdown-body prose-editor', spellcheck: 'true' } },
    onUpdate: ({ editor }) => setMarkdown(getMarkdown(editor)),
  });

  const dirty = markdown !== savedMarkdown;

  // ---- notifications -------------------------------------------------------
  const toastTimer = useRef<number>();
  const notify = useCallback((text: string, error = false) => {
    setToast({ text, error });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // ---- autosave draft to localStorage --------------------------------------
  useEffect(() => {
    const t = window.setTimeout(() => saveDraft({ markdown, savedMarkdown, fileName, view, split }), 400);
    return () => window.clearTimeout(t);
  }, [markdown, savedMarkdown, fileName, view, split]);

  // ---- document lifecycle --------------------------------------------------
  const loadDocument = useCallback(
    (md: string, name: string, handle: FileSystemFileHandle | null) => {
      handleRef.current = handle;
      setMarkdown(md);
      setSavedMarkdown(md);
      setFileName(name);
      editor?.commands.setContent(md, false);
    },
    [editor],
  );

  const confirmDiscard = () => !dirty || window.confirm('You have unsaved changes. Discard them?');

  const handleNew = () => {
    if (!confirmDiscard()) return;
    loadDocument('', DEFAULT_NAME, null);
    if (view === 'preview') setView('gui');
  };

  const handleOpen = async () => {
    if (!confirmDiscard()) return;
    try {
      const file = await openFile();
      if (!file) return;
      loadDocument(file.content, file.name, file.handle);
      notify(`Opened ${file.name}`);
    } catch (e) {
      notify(`Could not open file: ${(e as Error).message}`, true);
    }
  };

  const handleSave = async (saveAs = false) => {
    try {
      const name = ensureExtension(fileName, '.md');
      const result = await saveFile(markdown, name, saveAs ? null : handleRef.current);
      if (!result) return;
      handleRef.current = result.handle;
      setFileName(result.name);
      setSavedMarkdown(markdown);
      notify(result.handle ? `Saved ${result.name}` : `Downloaded ${result.name}`);
    } catch (e) {
      notify(`Could not save: ${(e as Error).message}`, true);
    }
  };

  const handleDownload = (kind: 'md' | 'html') => {
    if (kind === 'md') {
      downloadFile(markdown, ensureExtension(fileName, '.md'), 'text/markdown');
    } else {
      const title = deriveTitle(markdown, fileName.replace(/\.[^.]+$/, ''));
      downloadFile(buildHtmlDocument(markdown, title), ensureExtension(fileName, '.html'), 'text/html');
    }
  };

  const handleRename = (name: string) => {
    setFileName(name);
    // A renamed file should be saved to a new location, not over the old one.
    if (handleRef.current && handleRef.current.name !== name) handleRef.current = null;
  };

  // ---- view switching ------------------------------------------------------
  const changeView = (next: View) => {
    if (next === 'gui' && editor && getMarkdown(editor) !== markdown) {
      // Code was edited — push it into the visual editor.
      editor.commands.setContent(markdown, false);
    }
    setView(next);
  };

  // ---- inserting blocks ----------------------------------------------------
  const insertBlock = (id: string, params: Params) => {
    const block = getBlock(id);
    if (view === 'code') {
      insertBlockInCode(cmRef.current?.view, block.markdown(params), block.inline);
    } else if (editor) {
      if (view === 'preview') changeView('gui');
      insertBlockInEditor(editor, block.node(params), block.inline);
    }
  };

  const requestBlock = (id: string) => {
    const block = getBlock(id);
    if (!block.fields) return insertBlock(id, {});
    setModal({ title: `Insert ${block.label.toLowerCase()}`, fields: block.fields, onSubmit: (v) => insertBlock(id, v) });
  };

  const openLinkModal = () => {
    if (!editor) return;
    if (editor.state.selection.empty && !editor.isActive('link')) return requestBlock('link');
    const current = editor.getAttributes('link').href ?? '';
    setModal({
      title: 'Link selected text',
      submitLabel: 'Apply',
      fields: [{ name: 'href', label: 'URL', type: 'url', defaultValue: current, placeholder: 'https://…', required: true }],
      onSubmit: (v) => editor.chain().focus().extendMarkRange('link').setLink({ href: String(v.href) }).run(),
    });
  };

  // ---- keyboard shortcuts --------------------------------------------------
  const actions = useRef({ handleOpen, handleSave });
  actions.current = { handleOpen, handleSave };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 's') {
        e.preventDefault();
        actions.current.handleSave(e.shiftKey);
      } else if (key === 'o') {
        e.preventDefault();
        actions.current.handleOpen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ---- drag & drop a .md file onto the window -----------------------------
  useEffect(() => {
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
    const onOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setDragging(true);
    };
    const onLeave = (e: DragEvent) => {
      if (!e.relatedTarget) setDragging(false);
    };
    const onDrop = async (e: DragEvent) => {
      setDragging(false);
      const file = e.dataTransfer?.files?.[0];
      if (!file || !isMarkdownFile(file)) return; // let the editor handle other drops
      e.preventDefault();
      e.stopPropagation();
      if (!window.confirm(`Open ${file.name}?${markdown !== savedMarkdown ? ' Unsaved changes will be lost.' : ''}`)) return;
      const opened = await readDroppedFile(file);
      loadDocument(opened.content, opened.name, null);
      notify(`Opened ${opened.name}`);
    };
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop, true);
    return () => {
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop, true);
    };
  }, [loadDocument, notify, markdown, savedMarkdown]);

  // ---- stats ---------------------------------------------------------------
  const stats = useMemo(() => {
    const trimmed = markdown.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    return { words, chars: markdown.length, lines: markdown ? markdown.split('\n').length : 0, minutes: Math.max(1, Math.round(words / 220)) };
  }, [markdown]);

  const showSidebar = sidebarOpen && view !== 'preview' && editor;
  const showPreview = view === 'preview' || split;

  return (
    <div className="app">
      <Header
        fileName={fileName}
        onRename={handleRename}
        dirty={dirty}
        view={view}
        onViewChange={changeView}
        split={split}
        onToggleSplit={() => setSplit((s) => !s)}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        onNew={handleNew}
        onOpen={handleOpen}
        onSave={() => handleSave(false)}
        onSaveAs={() => handleSave(true)}
        onDownload={handleDownload}
      />

      {view === 'gui' && editor && <Toolbar editor={editor} onRequestBlock={requestBlock} onLink={openLinkModal} />}

      <main className={`workspace ${showPreview && view !== 'preview' ? 'is-split' : ''}`}>
        {showSidebar && <Sidebar view={view} editor={editor} onPick={requestBlock} />}

        <section className="pane editor-pane" hidden={view === 'preview'}>
          <div className="pane-label">{view === 'code' ? 'Markdown' : 'Editor'}</div>
          <div className="gui-scroll" hidden={view !== 'gui'}>
            <EditorContent editor={editor} />
          </div>
          {view === 'code' && (
            <Suspense fallback={<div className="loading">Loading code editor…</div>}>
              <CodeEditor ref={cmRef} value={markdown} onChange={setMarkdown} />
            </Suspense>
          )}
        </section>

        {showPreview && (
          <section className={`pane preview-pane ${view === 'preview' ? 'is-full' : ''}`}>
            <div className="pane-label">Preview</div>
            <Preview markdown={markdown} />
          </section>
        )}
      </main>

      <footer className="statusbar">
        <span>{dirty ? '● Unsaved changes' : '✓ Saved'}</span>
        <span className="muted">Draft autosaved in browser</span>
        <span className="spacer" />
        <span>{stats.words} words</span>
        <span>{stats.chars} chars</span>
        <span>{stats.lines} lines</span>
        <span>~{stats.minutes} min read</span>
      </footer>

      {modal && <Modal config={modal} onClose={() => setModal(null)} />}
      {toast && <div className={`toast ${toast.error ? 'is-error' : ''}`} role="status">{toast.text}</div>}
      {dragging && <div className="drop-overlay">Drop a Markdown file to open it</div>}
    </div>
  );
}
