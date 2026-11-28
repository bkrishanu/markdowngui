import { useEffect, useRef, useState } from 'react';
import {
  FilePlus,
  FolderOpen,
  Save,
  SaveAll,
  Download,
  ChevronDown,
  Type,
  FileCode,
  Eye,
  Columns2,
  PanelLeft,
} from 'lucide-react';
import type { View } from '../App';

interface Props {
  fileName: string;
  onRename: (name: string) => void;
  dirty: boolean;
  view: View;
  onViewChange: (v: View) => void;
  split: boolean;
  onToggleSplit: () => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onNew: () => void;
  onOpen: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onDownload: (kind: 'md' | 'html') => void;
}

const VIEWS: { id: View; label: string; icon: typeof Type; title: string }[] = [
  { id: 'gui', label: 'GUI', icon: Type, title: 'Visual editor' },
  { id: 'code', label: 'Code', icon: FileCode, title: 'Markdown source' },
  { id: 'preview', label: 'Preview', icon: Eye, title: 'Rendered preview' },
];

export function Header(p: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  return (
    <header className="header">
      <div className="brand">
        <img src="/favicon.svg" alt="" width={28} height={28} />
        <span className="brand-name">MarkCraft</span>
      </div>

      <div className="file-name">
        <input
          aria-label="File name"
          value={p.fileName}
          onChange={(e) => p.onRename(e.target.value)}
          spellCheck={false}
        />
        {p.dirty && <span className="dirty-dot" title="Unsaved changes" />}
      </div>

      <div className="header-group">
        <button className="btn" onClick={p.onNew} title="New document">
          <FilePlus size={16} /> <span className="btn-label">New</span>
        </button>
        <button className="btn" onClick={p.onOpen} title="Open a Markdown file (Ctrl+O)">
          <FolderOpen size={16} /> <span className="btn-label">Open</span>
        </button>
        <button className="btn" onClick={p.onSave} title="Save (Ctrl+S)">
          <Save size={16} /> <span className="btn-label">Save</span>
        </button>
        <button className="btn" onClick={p.onSaveAs} title="Save as… (Ctrl+Shift+S)">
          <SaveAll size={16} /> <span className="btn-label">Save as</span>
        </button>
        <div className="menu" ref={menuRef}>
          <button className="btn btn-primary" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen}>
            <Download size={16} /> <span className="btn-label">Download</span> <ChevronDown size={14} />
          </button>
          {menuOpen && (
            <div className="menu-list" role="menu">
              <button role="menuitem" onClick={() => { p.onDownload('md'); setMenuOpen(false); }}>
                <strong>Markdown</strong> <span>.md source file</span>
              </button>
              <button role="menuitem" onClick={() => { p.onDownload('html'); setMenuOpen(false); }}>
                <strong>HTML</strong> <span>Rendered preview as .html</span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="header-group header-right">
        <button
          className={`icon-btn ${p.sidebarOpen ? 'is-active' : ''}`}
          onClick={p.onToggleSidebar}
          title="Toggle blocks panel"
          disabled={p.view === 'preview'}
        >
          <PanelLeft size={16} />
        </button>
        <div className="segmented" role="tablist" aria-label="View">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              role="tab"
              aria-selected={p.view === v.id}
              className={p.view === v.id ? 'is-active' : ''}
              onClick={() => p.onViewChange(v.id)}
              title={v.title}
            >
              <v.icon size={15} /> <span>{v.label}</span>
            </button>
          ))}
        </div>
        <button
          className={`btn ${p.split && p.view !== 'preview' ? 'is-active' : ''}`}
          onClick={p.onToggleSplit}
          disabled={p.view === 'preview'}
          title="Show live preview side by side"
        >
          <Columns2 size={16} /> <span className="btn-label">Split</span>
        </button>
      </div>
    </header>
  );
}
