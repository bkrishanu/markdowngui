export interface OpenedFile {
  name: string;
  content: string;
  handle: FileSystemFileHandle | null;
}

export interface SavedFile {
  name: string;
  handle: FileSystemFileHandle | null;
}

const MD_EXTENSIONS = ['.md', '.markdown', '.mdown', '.mkd', '.mdx', '.txt'];

const MD_TYPES: FilePickerAcceptType[] = [
  {
    description: 'Markdown',
    accept: {
      'text/markdown': ['.md', '.markdown', '.mdown', '.mkd', '.mdx'],
      'text/plain': ['.txt'],
    },
  },
];

const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

export function isMarkdownFile(file: File) {
  const lower = file.name.toLowerCase();
  return MD_EXTENSIONS.some((ext) => lower.endsWith(ext)) || file.type === 'text/markdown';
}

export function ensureExtension(name: string, ext: string) {
  const trimmed = name.trim() || 'untitled';
  const base = trimmed.replace(/\.(md|markdown|mdown|mkd|mdx|txt|html?)$/i, '');
  return base + ext;
}

/** Ask the user to pick a Markdown file. Resolves to null if they cancel. */
export async function openFile(): Promise<OpenedFile | null> {
  if (window.showOpenFilePicker) {
    try {
      const [handle] = await window.showOpenFilePicker({ types: MD_TYPES, multiple: false });
      const file = await handle.getFile();
      return { name: file.name, content: await file.text(), handle };
    } catch (e) {
      if (isAbort(e)) return null;
      throw e;
    }
  }

  // Fallback for Firefox / Safari: classic file input.
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = [...MD_EXTENSIONS, 'text/markdown', 'text/plain'].join(',');
    input.addEventListener('change', async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      resolve({ name: file.name, content: await file.text(), handle: null });
    });
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}

export async function readDroppedFile(file: File): Promise<OpenedFile> {
  return { name: file.name, content: await file.text(), handle: null };
}

async function writeToHandle(handle: FileSystemFileHandle, content: string) {
  // Permission APIs are not in TS's DOM lib yet.
  const h = handle as FileSystemFileHandle & {
    queryPermission?: (d: { mode: 'readwrite' }) => Promise<PermissionState>;
    requestPermission?: (d: { mode: 'readwrite' }) => Promise<PermissionState>;
  };
  if (h.queryPermission && (await h.queryPermission({ mode: 'readwrite' })) !== 'granted') {
    if (h.requestPermission && (await h.requestPermission({ mode: 'readwrite' })) !== 'granted') {
      throw new Error('Permission to write the file was denied.');
    }
  }
  const writable = await handle.createWritable();
  await writable.write(content);
  await writable.close();
}

/**
 * Save Markdown. If a handle is given the file is overwritten in place,
 * otherwise a "Save as" picker is shown (or a download is triggered when
 * the File System Access API is unavailable). Resolves to null on cancel.
 */
export async function saveFile(
  content: string,
  suggestedName: string,
  handle: FileSystemFileHandle | null,
): Promise<SavedFile | null> {
  if (handle) {
    await writeToHandle(handle, content);
    return { name: handle.name, handle };
  }
  if (window.showSaveFilePicker) {
    try {
      const newHandle = await window.showSaveFilePicker({ suggestedName, types: MD_TYPES });
      await writeToHandle(newHandle, content);
      return { name: newHandle.name, handle: newHandle };
    } catch (e) {
      if (isAbort(e)) return null;
      throw e;
    }
  }
  downloadFile(content, suggestedName, 'text/markdown');
  return { name: suggestedName, handle: null };
}

export function downloadFile(content: string, name: string, mime: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
