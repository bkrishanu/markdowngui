import { forwardRef, useMemo } from 'react';
import CodeMirror, { type ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { markdown } from '@codemirror/lang-markdown';
import { EditorView } from '@codemirror/view';

interface Props {
  value: string;
  onChange: (value: string) => void;
}

export const CodeEditor = forwardRef<ReactCodeMirrorRef, Props>(function CodeEditor({ value, onChange }, ref) {
  const extensions = useMemo(() => [markdown(), EditorView.lineWrapping], []);
  return (
    <CodeMirror
      ref={ref}
      className="code-editor"
      value={value}
      onChange={onChange}
      extensions={extensions}
      height="100%"
      autoFocus
      basicSetup={{ foldGutter: false, highlightActiveLine: true, autocompletion: false }}
    />
  );
});
