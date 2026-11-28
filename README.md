# MarkCraft

**Craft Markdown visually.** MarkCraft is a browser-based Markdown editor. You write in a rich-text GUI, and it generates clean Markdown code and a live preview as you type.

![MarkCraft icon](public/favicon.svg)

## Features

- **GUI view**: a WYSIWYG editor with a formatting toolbar (headings, bold, italic, strikethrough, inline code, links, lists, task lists, quotes, code blocks, images, tables and dividers).
- **Block builder**: click blocks in the left panel to insert them. In the **Outline** tab you can drag blocks to reorder them, move them up or down, or delete them.
- **Code view**: edit the raw Markdown in CodeMirror. The block panel works here too and inserts Markdown snippets.
- **Preview view** and a **Split** toggle that shows the live preview beside either editor.
- **Open any `.md` file** with the Open button, `Ctrl+O`, or by dragging and dropping it onto the window.
- **Save locally** with `Ctrl+S`. In Chrome and Edge, Save writes back to the same file you opened (File System Access API). In other browsers, Save downloads the file.
- **Download as `.md` or `.html`**. The HTML export is a standalone styled page.
- **Autosave**: the current draft is kept in `localStorage`, so it survives a page refresh.
- Works on mobile.

## Tech

React 18, TypeScript and Vite · [Tiptap](https://tiptap.dev) with [tiptap-markdown](https://github.com/aguingand/tiptap-markdown) for the GUI ↔ Markdown conversion · CodeMirror 6 for the code view (lazy-loaded) · `marked` and DOMPurify for the preview and HTML export.

Everything runs in the browser. There is no backend, and files never leave your machine.

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check and build to dist/
npm run preview  # serve the production build
```

## Deploy to Vercel

1. Import this repository at [vercel.com/new](https://vercel.com/new).
2. Vercel detects Vite automatically. `vercel.json` also pins `npm run build` and the `dist` output directory.
3. Click **Deploy**.

Or deploy from the CLI with `npx vercel --prod`.

## Notes

- When you switch from Code to GUI, the Markdown is parsed into the visual editor. After you edit in the GUI, the code is regenerated in a normalized form (for example, `*` bullets become `-`).
- Markdown the GUI can't represent, such as complex tables with merged cells, is kept as HTML.
