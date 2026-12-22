import { useSyncExternalStore } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { GripHorizontal, GripVertical } from "lucide-react";

const compact = window.matchMedia("(max-width: 759px)");
function subscribe(listener) {
  compact.addEventListener("change", listener);
  return () => compact.removeEventListener("change", listener);
}

function Divider({ horizontal, label }) {
  const Grip = horizontal ? GripHorizontal : GripVertical;
  return (
    <Separator className="arena-grip" aria-label={label} title={`${label} · Drag or use arrow keys`}>
      <Grip size={16} aria-hidden="true" />
    </Separator>
  );
}

export default function ArenaWorkspace({ file, editor, tests, editorSize = "62%", resultsMin = 185 }) {
  const stacked = useSyncExternalStore(subscribe, () => compact.matches);
  const solution = (
    <Group orientation="vertical" id="arena-solution">
      <Panel defaultSize={editorSize} minSize={170}>{editor}</Panel>
      <Divider horizontal label="Resize editor and tests" />
      <Panel minSize={resultsMin}>{tests}</Panel>
    </Group>
  );
  if (stacked) {
    return <div className="arena-stack">{file}<div>{solution}</div></div>;
  }
  return (
    <div className="arena-wide">
      <Group orientation="horizontal" id="arena-workspace">
        <Panel defaultSize="45%" minSize={305}>{file}</Panel>
        <Divider label="Resize case file and solution" />
        <Panel minSize={360}>{solution}</Panel>
      </Group>
    </div>
  );
}
