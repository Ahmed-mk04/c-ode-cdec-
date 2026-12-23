import { useEffectEvent, useLayoutEffect, useRef } from "react";
import { editor, languages } from "monaco-editor/editor/editor.api.js";
import "monaco-editor/editor/contrib/bracketMatching/browser/bracketMatching.js";
import "monaco-editor/editor/contrib/clipboard/browser/clipboard.js";
import * as python from "monaco-editor/languages/definitions/python/python.js";
import * as cpp from "monaco-editor/languages/definitions/cpp/cpp.js";
import EditorWorker from "monaco-editor/editor/editor.worker.js?worker";
import { hasProtectedDeclaration } from "./drafts";

window.MonacoEnvironment = { getWorker: () => new EditorWorker() };
for (const [id, definition] of Object.entries({ python, c: cpp, cpp })) {
  languages.register({ id });
  languages.setLanguageConfiguration(id, definition.conf);
  languages.setMonarchTokensProvider(id, definition.language);
}
editor.defineTheme("code-arena", {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "keyword", foreground: "E6D36E" },
    { token: "comment", foreground: "728F9B", fontStyle: "italic" },
    { token: "number", foreground: "E5B188" },
    { token: "string", foreground: "8FD5B5" },
    { token: "type", foreground: "7EC8D5" },
    { token: "identifier", foreground: "D6E4E9" },
    { token: "delimiter", foreground: "93AEBA" },
    { token: "operator", foreground: "BCCFD8" },
    { token: "annotation", foreground: "BBAADF" },
  ],
  colors: {
    "editor.background": "#061218",
    "editor.foreground": "#D6E4E9",
    "editorGutter.background": "#07151B",
    "editor.lineHighlightBackground": "#0D222B",
    "editor.lineHighlightBorder": "#00000000",
    "editorLineNumber.foreground": "#5F7A86",
    "editorLineNumber.activeForeground": "#F0DD62",
    "editorCursor.foreground": "#F0DD62",
    "editor.selectionBackground": "#214452",
    "editor.inactiveSelectionBackground": "#19343F",
    "editor.selectionHighlightBackground": "#2F677755",
    "editorIndentGuide.background1": "#1A303A",
    "editorIndentGuide.activeBackground1": "#3C5A66",
    "editorBracketMatch.background": "#F0DD6218",
    "editorBracketMatch.border": "#C9B850",
    "editorBracketHighlight.foreground1": "#7CC6D2",
    "editorBracketHighlight.foreground2": "#DCC27F",
    "editorBracketHighlight.foreground3": "#B9A9DE",
    "editorError.foreground": "#FF9C9C",
    "editorOverviewRuler.border": "#00000000",
    "scrollbarSlider.background": "#5F879436",
    "scrollbarSlider.hoverBackground": "#5F87946B",
  },
});

export default function CodeEditor({ language, draft, signature, declaration, onEdit, views, fontSize }) {
  const host = useRef(null);
  const instance = useRef(null);
  const models = useRef(new Map());
  const activeKey = useRef(null);
  const key = draft.key;
  const readText = useEffectEvent(() => draft.code);
  const changed = useEffectEvent((text) => {
    if (text !== draft.code) onEdit(text);
  });

  useLayoutEffect(() => {
    const pane = editor.create(host.current, {
      model: null, theme: "code-arena", automaticLayout: true,
      fontFamily: '"JetBrains Mono", monospace',
      lineNumbers: "on", lineNumbersMinChars: 3, matchBrackets: "always",
      padding: { top: 8 }, minimap: { enabled: false }, scrollBeyondLastLine: false,
      hideCursorInOverviewRuler: true,
      wordWrap: "on", wrappingIndent: "same",
      quickSuggestions: false, suggestOnTriggerCharacters: false, wordBasedSuggestions: "off",
      inlineSuggest: { enabled: false }, parameterHints: { enabled: false },
      snippetSuggestions: "none", formatOnType: false, formatOnPaste: false,
      autoClosingBrackets: "never", autoClosingQuotes: "never", autoSurround: "never",
      autoIndent: "keep", tabSize: 4, stickyScroll: { enabled: false },
    });
    instance.current = pane;
    const cache = models.current;
    document.fonts.ready.then(() => editor.remeasureFonts());
    return () => {
      if (activeKey.current) views.set(activeKey.current, pane.saveViewState());
      pane.dispose();
      cache.forEach((model) => model.dispose());
      cache.clear();
    };
  }, [views]);

  useLayoutEffect(() => {
    instance.current.updateOptions({ fontSize, lineHeight: Math.round(fontSize * 1.5) });
  }, [fontSize]);

  useLayoutEffect(() => {
    const pane = instance.current;
    let model = models.current.get(key);
    if (!model) {
      model = editor.createModel(readText(), language);
      models.current.set(key, model);
    } else if (model.getValue() !== readText()) {
      model.setValue(readText());
    }
    activeKey.current = key;
    pane.setModel(model);
    pane.updateOptions({ ariaLabel: "Solution code" });
    if (views.has(key)) pane.restoreViewState(views.get(key));
    let accepted = model.getValue();
    let restoring = false;
    const listener = model.onDidChangeContent(() => {
      if (restoring) return;
      const value = model.getValue();
      if (!hasProtectedDeclaration(value, signature, declaration)) {
        restoring = true;
        model.setValue(accepted);
        const declarationLine = declaration ? accepted.split("\n").indexOf(declaration) + 1 : signature.split("\n").length;
        pane.setPosition({ lineNumber: Math.min(declarationLine + 1, model.getLineCount()), column: 1 });
        restoring = false;
        return;
      }
      accepted = value;
      changed(value);
    });
    return () => {
      listener.dispose();
      if (!model.isDisposed()) views.set(key, pane.saveViewState());
    };
  }, [key, language, signature, declaration, views]);

  useLayoutEffect(() => {
    const model = models.current.get(key);
    if (model.getValue() !== draft.code) model.setValue(draft.code);
  }, [draft, key]);

  return <div ref={host} className="ae-monaco" />;
}
