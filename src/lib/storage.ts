import type { View } from '../App';

const KEY = 'markcraft:draft:v1';

export interface Draft {
  markdown: string;
  savedMarkdown: string;
  fileName: string;
  view: View;
  split: boolean;
}

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Storage full or blocked (private mode) — autosave is best effort.
  }
}
