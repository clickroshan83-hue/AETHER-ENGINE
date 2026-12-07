import { Dialog } from '@/components/Dialog';
import { NodeIcon } from '@/components/nodeIcons';
import { useEditorStore } from '@/stores/editorStore';
import { nodeTypeLabel, type NodeType } from '@aether/project-format';

type AddableType = Exclude<NodeType, 'model'>;

const GROUPS: { title: string; types: AddableType[] }[] = [
  { title: 'Meshes', types: ['cube', 'sphere', 'plane', 'cylinder', 'cone'] },
  { title: 'Lights', types: ['directionalLight', 'pointLight'] },
  { title: 'Cameras', types: ['camera'] },
];

export function AddObjectDialog({ onClose }: { onClose: () => void }) {
  const addNode = useEditorStore((s) => s.addNode);
  return (
    <Dialog title="Add object" onClose={onClose}>
      {GROUPS.map((group) => (
        <div key={group.title} className="add-group">
          <h3 className="block-title">{group.title}</h3>
          <div className="add-grid">
            {group.types.map((type) => (
              <button
                key={type}
                type="button"
                className="add-tile"
                onClick={() => {
                  addNode(type);
                  onClose();
                }}
              >
                <NodeIcon type={type} size={26} />
                <span>{nodeTypeLabel(type)}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="muted">Imported 3D models are added from the Assets tab.</p>
    </Dialog>
  );
}
