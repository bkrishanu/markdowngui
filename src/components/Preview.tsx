import { useDeferredValue, useMemo } from 'react';
import { renderMarkdown } from '../lib/markdown';

export function Preview({ markdown }: { markdown: string }) {
  const deferred = useDeferredValue(markdown);
  const html = useMemo(() => renderMarkdown(deferred), [deferred]);
  return (
    <div className="preview-scroll">
      {markdown.trim() ? (
        <article className="markdown-body" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <p className="empty-preview">Nothing to preview yet.</p>
      )}
    </div>
  );
}
