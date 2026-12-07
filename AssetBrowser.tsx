import { useRef, useState, type ReactNode } from 'react';
import { Film, Image as ImageIcon, Music, Package, Palette, Plus, Trash2, Upload } from 'lucide-react';
import { Button, IconButton } from '@/components/Button';
import { getActiveScene, useEditorStore } from '@/stores/editorStore';
import { cls, formatBytes } from '@/utils/format';
import { assetCache } from './assetCache';
import { importAssetFiles, removeAsset } from './assetImport';
import { ACCEPT_ATTRIBUTE } from './assetValidation';

type Category = 'models' | 'materials' | 'textures' | 'audio' | 'scenes';

const CATEGORIES: { id: Category; label: string; icon: ReactNode }[] = [
  { id: 'models', label: 'Models', icon: <Package size={16} /> },
  { id: 'materials', label: 'Materials', icon: <Palette size={16} /> },
  { id: 'textures', label: 'Textures', icon: <ImageIcon size={16} /> },
  { id: 'audio', label: 'Audio', icon: <Music size={16} /> },
  { id: 'scenes', label: 'Scenes', icon: <Film size={16} /> },
];

export function AssetBrowser() {
  const project = useEditorStore((s) => s.project);
  const selectedId = useEditorStore((s) => s.selectedId);
  const addModelNode = useEditorStore((s) => s.addModelNode);
  const updateMaterial = useEditorStore((s) => s.updateMaterial);
  const select = useEditorStore((s) => s.select);
  const addScene = useEditorStore((s) => s.addScene);
  const switchScene = useEditorStore((s) => s.switchScene);
  // Re-render when decoding finishes so "Ready / Failed" labels update.
  useEditorStore((s) => s.assetRevision);

  const [category, setCategory] = useState<Category>('models');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!project) return null;
  const scene = getActiveScene(project);
  const models = project.assets.filter((a) => a.kind === 'model');
  const textures = project.assets.filter((a) => a.kind === 'texture');
  const selectedNode = scene.nodes.find((n) => n.id === selectedId);
  const selectedMaterial = selectedNode?.materialId
    ? project.materials.find((m) => m.id === selectedNode.materialId)
    : undefined;

  const onFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setBusy(true);
    try {
      await importAssetFiles(files);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const status = (id: string) =>
    assetCache.getError(id) ? 'Failed to load' : assetCache.isReady(id) ? 'Ready' : 'Loading…';

  const importBar = (
    <div className="asset-import">
      <Button variant="primary" icon={<Upload size={18} />} onClick={() => fileRef.current?.click()} disabled={busy}>
        {busy ? 'Importing…' : 'Import files'}
      </Button>
      <p className="muted">GLB, glTF (self-contained), PNG, JPG, JPEG, WebP. Files stay on this device.</p>
      <input
        ref={fileRef}
        type="file"
        hidden
        multiple
        accept={ACCEPT_ATTRIBUTE}
        onChange={(e) => void onFiles(e.target.files)}
      />
    </div>
  );

  return (
    <div className="assets">
      <div className="chip-row" role="tablist" aria-label="Asset categories">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={category === c.id}
            className={cls('chip-btn', category === c.id && 'is-active')}
            onClick={() => setCategory(c.id)}
          >
            {c.icon}
            {c.label}
          </button>
        ))}
      </div>

      {category === 'models' && (
        <>
          {importBar}
          {models.length === 0 ? (
            <div className="empty-hint">
              <p>No models imported.</p>
            </div>
          ) : (
            <ul className="asset-list">
              {models.map((a) => (
                <li key={a.id} className="asset-row">
                  <div className="asset-row__info">
                    <span className="asset-row__name">{a.name}</span>
                    <span className="asset-row__meta">
                      {a.format.toUpperCase()} · {formatBytes(a.size)} · {status(a.id)}
                    </span>
                  </div>
                  <Button
                    icon={<Plus size={16} />}
                    disabled={!assetCache.isReady(a.id)}
                    onClick={() => addModelNode(a.id)}
                  >
                    Add
                  </Button>
                  <IconButton
                    label={`Remove ${a.name}`}
                    variant="danger"
                    icon={<Trash2 size={17} />}
                    onClick={() => void removeAsset(a.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {category === 'textures' && (
        <>
          {importBar}
          {textures.length === 0 ? (
            <div className="empty-hint">
              <p>No textures imported.</p>
            </div>
          ) : (
            <ul className="asset-list">
              {textures.map((a) => (
                <li key={a.id} className="asset-row">
                  <div className="asset-row__info">
                    <span className="asset-row__name">{a.name}</span>
                    <span className="asset-row__meta">
                      {a.format.toUpperCase()} · {formatBytes(a.size)} · {status(a.id)}
                    </span>
                  </div>
                  <Button
                    disabled={!selectedMaterial || !assetCache.isReady(a.id)}
                    title={selectedMaterial ? 'Use as colour map' : 'Select a mesh object first'}
                    onClick={() => selectedMaterial && updateMaterial(selectedMaterial.id, { textureAssetId: a.id })}
                  >
                    Apply
                  </Button>
                  <IconButton
                    label={`Remove ${a.name}`}
                    variant="danger"
                    icon={<Trash2 size={17} />}
                    onClick={() => void removeAsset(a.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {category === 'materials' && (
        <>
          <p className="muted">Materials are created with each mesh object. Edit them in the Inspector.</p>
          {project.materials.length === 0 ? (
            <div className="empty-hint">
              <p>No materials yet. Add a mesh object to create one.</p>
            </div>
          ) : (
            <ul className="asset-list">
              {project.materials.map((m) => {
                const user = project.scenes.flatMap((s) => s.nodes).find((n) => n.materialId === m.id);
                const inActive = user ? scene.nodes.some((n) => n.id === user.id) : false;
                return (
                  <li key={m.id} className="asset-row">
                    <span className="swatch" style={{ background: m.color }} aria-hidden="true" />
                    <div className="asset-row__info">
                      <span className="asset-row__name">{m.name}</span>
                      <span className="asset-row__meta">
                        R {m.roughness.toFixed(2)} · M {m.metalness.toFixed(2)}
                      </span>
                    </div>
                    <Button disabled={!inActive} onClick={() => user && select(user.id)}>
                      Select object
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {category === 'audio' && (
        <div className="empty-hint">
          <p>Audio import is not available in v0.1.0.</p>
          <p>Audio playback and the audio engine module are planned (see the roadmap).</p>
        </div>
      )}

      {category === 'scenes' && (
        <>
          <Button variant="primary" icon={<Plus size={18} />} onClick={() => addScene()}>
            New scene
          </Button>
          <ul className="asset-list">
            {project.scenes.map((s) => (
              <li key={s.id} className="asset-row">
                <div className="asset-row__info">
                  <span className="asset-row__name">{s.name}</span>
                  <span className="asset-row__meta">
                    {s.nodes.length} object{s.nodes.length === 1 ? '' : 's'}
                    {s.id === scene.id ? ' · open' : ''}
                  </span>
                </div>
                <Button disabled={s.id === scene.id} onClick={() => switchScene(s.id)}>
                  {s.id === scene.id ? 'Open' : 'Switch'}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
