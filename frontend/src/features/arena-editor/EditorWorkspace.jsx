import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { ChevronUp, GripHorizontal, GripVertical, PanelLeftOpen, Terminal } from "lucide-react";

const storageKey = "code-arena:workspace:v1";
const compact = window.matchMedia("(max-width: 759px)");
function subscribe(listener) {
  compact.addEventListener("change", listener);
  return () => compact.removeEventListener("change", listener);
}

function readLayout() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    // Storage can be unavailable in private browsing.
  }
  const size = (value, fallback) => Number.isFinite(value) && value > 0 && value < 100 ? value : fallback;
  return {
    file: size(saved?.file, 45),
    console: size(saved?.console, 25),
    fileClosed: saved?.fileClosed === true,
    consoleClosed: saved?.consoleClosed === true,
    focus: saved?.focus === true,
  };
}

export function useWorkspaceLayout() {
  const [layout, setLayout] = useState(readLayout);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(layout));
    } catch {
      // Resizing still works for this session.
    }
  }, [layout]);
  const change = useCallback((patch) => setLayout((old) => ({ ...old, ...patch })), []);
  const reveal = useCallback(() => change({ focus: false, consoleClosed: false }), [change]);
  return { layout, change, reveal };
}

export function PanelButton({ icon: Icon, label, onClick, pressed, disabled }) {
  return (
    <button type="button" className="ae-panel-button" title={label} aria-label={label}
      aria-pressed={pressed} disabled={disabled} onClick={onClick}>
      <Icon aria-hidden="true" />
    </button>
  );
}

// Only completed user resizes change the saved split. A temporary collapse
// (including focus mode) must not overwrite the last expanded percentage.
function useSplit(name, size, closed, change) {
  const panelRef = useRef(null);
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (closed) panel.collapse();
    else if (panel.isCollapsed()) panel.resize(`${size}%`);
  }, [closed, size]);
  function onLayoutChanged(layout, meta) {
    if (!meta.isUserInteraction) return;
    const value = layout[name];
    change(value > 0 ? { [name]: value, [`${name}Closed`]: false } : { [`${name}Closed`]: true });
  }
  return { panel: { id: name, panelRef, collapsible: true, defaultSize: closed ? "0%" : `${size}%` }, onLayoutChanged };
}

export default function EditorWorkspace({ file, editor, results, layout, change }) {
  const stacked = useSyncExternalStore(subscribe, () => compact.matches);
  const hideFile = layout.focus || layout.fileClosed;
  const hideConsole = layout.focus || layout.consoleClosed;
  const left = useSplit("file", layout.file, hideFile, change);
  const bottom = useSplit("console", layout.console, hideConsole, change);
  const title = "Results";
  const solution = (
    <div className="ae-solution">
      <Group orientation="vertical" id="arena-solution" onLayoutChanged={bottom.onLayoutChanged}>
        <Panel id="editor" minSize={170}>{editor}</Panel>
        <Separator className="arena-grip" disabled={hideConsole} aria-label="Resize editor and results"
          title="Resize results · Drag down to collapse"><GripHorizontal /></Separator>
        <Panel {...bottom.panel} minSize={112} inert={hideConsole}>{results}</Panel>
      </Group>
      {hideConsole && !layout.focus && (
        <button className="ae-reopen" title={`Expand ${title}`} onClick={() => change({ consoleClosed: false })}>
          <Terminal />{title}<ChevronUp />
        </button>
      )}
    </div>
  );

  return (
    <div className={stacked ? "arena-stack ae-stack" : "arena-wide ae-wide"}
      data-file-closed={hideFile} data-console-closed={hideConsole}>
      {hideFile && !layout.focus && (
        <PanelButton icon={PanelLeftOpen} label="Expand Case File" onClick={() => change({ fileClosed: false })} />
      )}
      {stacked ? <>
        <div hidden={hideFile}>{file}</div>
        {solution}
      </> : (
        <Group orientation="horizontal" id="arena-workspace" onLayoutChanged={left.onLayoutChanged}>
          <Panel {...left.panel} minSize={305} inert={hideFile}>{file}</Panel>
          <Separator className="arena-grip" disabled={hideFile} aria-label="Resize case file and solution"
            title="Resize Case File · Drag or use arrow keys"><GripVertical /></Separator>
          <Panel id="solution" minSize={360}>{solution}</Panel>
        </Group>
      )}
    </div>
  );
}
