import type { ReactNode } from 'react';
import { Copy, Crosshair, Home, Magnet, Maximize2, Move, Plus, RotateCw, Trash2 } from 'lucide-react';
import { IconButton } from '@/components/Button';
import { useAppStore } from '@/stores/appStore';
import { useEditorStore, type TransformMode } from '@/stores/editorStore';
import { viewportHandle } from '@/viewport/Viewport';

const MODES: { mode: TransformMode; label: string; icon: ReactNode }[] = [
  { mode: 'translate', label: 'Move', icon: <Move size={20} /> },
  { mode: 'rotate', label: 'Rotate', icon: <RotateCw size={20} /> },
  { mode: 'scale', label: 'Scale', icon: <Maximize2 size={20} /> },
];

/** Horizontally scrollable scene toolbar. All buttons are at least 44px for touch. */
export function EditorToolbar({ onAdd }: { onAdd: () => void }) {
  const transformMode = useEditorStore((s) => s.transformMode);
  const setTransformMode = useEditorStore((s) => s.setTransformMode);
  const selectedId = useEditorStore((s) => s.selectedId);
  const duplicateNode = useEditorStore((s) => s.duplicateNode);
  const deleteNode = useEditorStore((s) => s.deleteNode);
  const snapEnabled = useAppStore((s) => s.settings.snapEnabled);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const hasSelection = selectedId !== null;

  return (
    <div className="toolbar" role="toolbar" aria-label="Scene tools">
      <IconButton variant="accent" label="Add object" icon={<Plus size={22} />} onClick={onAdd} />
      <span className="toolbar__sep" aria-hidden="true" />
      {MODES.map((m) => (
        <IconButton
          key={m.mode}
          label={m.label}
          icon={m.icon}
          active={transformMode === m.mode}
          onClick={() => setTransformMode(m.mode)}
        />
      ))}
      <IconButton
        label={snapEnabled ? 'Snapping on' : 'Snapping off'}
        icon={<Magnet size={20} />}
        active={snapEnabled}
        onClick={() => updateSettings({ snapEnabled: !snapEnabled })}
      />
      <span className="toolbar__sep" aria-hidden="true" />
      <IconButton
        label="Duplicate selected"
        icon={<Copy size={20} />}
        disabled={!hasSelection}
        onClick={() => selectedId && duplicateNode(selectedId)}
      />
      <IconButton
        label="Delete selected"
        variant="danger"
        icon={<Trash2 size={20} />}
        disabled={!hasSelection}
        onClick={() => selectedId && deleteNode(selectedId)}
      />
      <span className="toolbar__sep" aria-hidden="true" />
      <IconButton
        label="Frame selected"
        icon={<Crosshair size={20} />}
        disabled={!hasSelection}
        onClick={() => viewportHandle.current?.frameSelected()}
      />
      <IconButton label="Reset camera" icon={<Home size={20} />} onClick={() => viewportHandle.current?.resetCamera()} />
    </div>
  );
}
