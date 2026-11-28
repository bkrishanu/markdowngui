import { marked } from 'marked';
import DOMPurify from 'dompurify';
import previewCss from '../preview.css?raw';

marked.setOptions({ gfm: true, breaks: false });

// Open preview links in a new tab, safely.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A' && node.getAttribute('href')) {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer');
  }
});

export function renderMarkdown(md: string): string {
  const html = marked.parse(md, { async: false }) as string;
  return DOMPurify.sanitize(html);
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Title for exported HTML: first heading, else the file name. */
export function deriveTitle(md: string, fallback: string) {
  const match = md.match(/^#{1,6}\s+(.+)$/m);
  return (match?.[1] ?? fallback).replace(/[*_`[\]]/g, '').trim() || fallback;
}

export function buildHtmlDocument(md: string, title: string) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="MarkCraft">
<title>${escapeHtml(title)}</title>
<style>
body { margin: 0; background: #fff; color: #1f2330; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.markdown-body { max-width: 860px; margin: 0 auto; padding: 48px 24px; }
${previewCss}
</style>
</head>
<body>
<article class="markdown-body">
${renderMarkdown(md)}
</article>
</body>
</html>
`;
}
