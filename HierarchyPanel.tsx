import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Eye, EyeOff, Layers, Pencil, Trash2 } from 'lucide-react';
import { IconButton } from '@/components/Button';
import { NodeIcon, nodeTypeName } from '@/components/nodeIcons';
import { getActiveScene, useEditorStore } from '@/stores/editorStore';
import { cls } from '@/utils/format';
import type { SceneNode } from '@aether/project-format';

function RenameInput({ initial, onDone }: { initial: string; onDone: (name: string | null) => void }) {
  const [text, setText] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  return (
    <input
      ref={ref}
      className="rename-input"
      aria-label="Object name"
      value={text}
      maxLength={80}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => onDone(text)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onDone(text);
        if (e.key === 'Escape') onDone(null);
      }}
    />
  );
}

function Row({ node, selected }: { node: SceneNode; selected: boolean }) {
  const select = useEditorStore((s) => s.select);
  const updateNode = useEditorStore((s) => s.updateNode);
  const toggleVisible = useEditorStore((s) => s.toggleVisible);
  const deleteNode = useEditorStore((s) => s.deleteNode);
  const [renaming, setRenaming] = useState(false);

  return (
    <li className={cls('tree-row', selected && 'is-selected', !node.visible && 'is-hidden')}>
      <span className="tree-row__icon" aria-hidden="true">
        <NodeIcon type={node.type} />
      </span>
      {renaming ? (
        <RenameInput
          initial={node.name}
          onDone={(name) => {
            if (name !== null) updateNode(node.id, { name });
            setRenaming(false);
          }}
        />
      ) : (
        <button
          type="button"
          className="tree-row__main"
          aria-current={selected ? 'true' : undefined}
          onClick={() => select(node.id)}
          onDoubleClick={() => setRenaming(true)}
        >
          <span className="tree-row__name">{node.name}</span>
          <span className="tree-row__type">{nodeTypeName(node.type)}</span>
        </button>
      )}
      <IconButton
        label={node.visible ? `Hide ${node.name}` : `Show ${node.name}`}
        icon={node.visible ? <Eye size={18} /> : <EyeOff size={18} />}
        onClick={() => toggleVisible(node.id)}
      />
      <IconButton label={`Rename ${node.name}`} icon={<Pencil size={17} />} onClick={() => setRenaming(true)} />
      <IconButton
        label={`Delete ${node.name}`}
        icon={<Trash2 size={17} />}
        variant="danger"
        onClick={() => deleteNode(node.id)}
      />
    </li>
  );
}

export function HierarchyPanel() {
  const project = useEditorStore((s) => s.project);
  const selectedId = useEditorStore((s) => s.selectedId);
  const [expanded, setExpanded] = useState(true);
  if (!project) return null;
  const scene = getActiveScene(project);

  return (
    <div className="hierarchy">
      <button
        type="button"
        className="tree-root"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
      >
        {expanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
        <Layers size={18} />
        <span className="tree-root__name">{scene.name}</span>
        <span className="tree-root__count">{scene.nodes.length}</span>
      </button>
      {expanded &&
        (scene.nodes.length === 0 ? (
          <div className="empty-hint">
            <p>This scene is empty.</p>
            <p>Use the + button in the toolbar to add a cube, light or camera.</p>
          </div>
        ) : (
          <ul className="tree" aria-label={`Objects in ${scene.name}`}>
            {scene.nodes.map((node) => (
              <Row key={node.id} node={node} selected={node.id === selectedId} />
            ))}
          </ul>
        ))}
    </div>
  );
}
