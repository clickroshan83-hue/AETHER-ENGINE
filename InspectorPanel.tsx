import { useState, type ReactNode } from 'react';
import { ColorField, FieldRow, SliderField, Switch } from '@/components/Controls';
import { NumberField, Vec3Field } from '@/components/NumberField';
import { NodeIcon, nodeTypeName } from '@/components/nodeIcons';
import { getActiveScene, useEditorStore } from '@/stores/editorStore';
import { isLight, isPrimitive } from '@aether/project-format';

function Section({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="inspector__section">
      <button
        type="button"
        className="inspector__section-head"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{title}</span>
        <span aria-hidden="true">{open ? '–' : '+'}</span>
      </button>
      {open && <div className="inspector__section-body">{children}</div>}
    </section>
  );
}

export function InspectorPanel() {
  const project = useEditorStore((s) => s.project);
  const selectedId = useEditorStore((s) => s.selectedId);
  const updateNode = useEditorStore((s) => s.updateNode);
  const updateLight = useEditorStore((s) => s.updateLight);
  const updateCamera = useEditorStore((s) => s.updateCamera);
  const updateMaterial = useEditorStore((s) => s.updateMaterial);

  if (!project) return null;
  const node = selectedId ? getActiveScene(project).nodes.find((n) => n.id === selectedId) : undefined;
  if (!node) {
    return (
      <div className="empty-hint">
        <p>Nothing selected.</p>
        <p>Tap an object in the viewport or in the Scene tab to edit its properties.</p>
      </div>
    );
  }

  const material = node.materialId ? project.materials.find((m) => m.id === node.materialId) : undefined;
  const textures = project.assets.filter((a) => a.kind === 'texture');
  const asset = node.assetId ? project.assets.find((a) => a.id === node.assetId) : undefined;

  return (
    <div className="inspector">
      <div className="inspector__header">
        <span className="inspector__icon">
          <NodeIcon type={node.type} size={20} />
        </span>
        <div className="inspector__title">
          <input
            className="text-input"
            aria-label="Object name"
            value={node.name}
            maxLength={80}
            onChange={(e) => updateNode(node.id, { name: e.target.value })}
          />
          <span className="inspector__type">{nodeTypeName(node.type)}</span>
        </div>
      </div>

      <Switch
        label="Visible"
        checked={node.visible}
        onChange={(visible) => updateNode(node.id, { visible })}
      />

      <Section title="Transform">
        <Vec3Field
          label="Position"
          value={node.position}
          step={0.1}
          onChange={(position) => updateNode(node.id, { position })}
        />
        <Vec3Field
          label="Rotation"
          value={node.rotation}
          step={5}
          suffix="°"
          onChange={(rotation) => updateNode(node.id, { rotation })}
        />
        <Vec3Field
          label="Scale"
          value={node.scale}
          step={0.1}
          min={0.001}
          onChange={(scale) => updateNode(node.id, { scale })}
        />
      </Section>

      {isPrimitive(node.type) && material && (
        <Section title="Material">
          <FieldRow label="Color">
            <ColorField
              ariaLabel="Material color"
              value={material.color}
              onChange={(color) => updateMaterial(material.id, { color })}
            />
          </FieldRow>
          <SliderField
            label="Roughness"
            value={material.roughness}
            min={0}
            max={1}
            step={0.01}
            onChange={(roughness) => updateMaterial(material.id, { roughness })}
          />
          <SliderField
            label="Metalness"
            value={material.metalness}
            min={0}
            max={1}
            step={0.01}
            onChange={(metalness) => updateMaterial(material.id, { metalness })}
          />
          <FieldRow label="Texture">
            {textures.length === 0 ? (
              <span className="muted">Import a texture in the Assets tab</span>
            ) : (
              <select
                className="select"
                aria-label="Material texture"
                value={material.textureAssetId ?? ''}
                onChange={(e) =>
                  updateMaterial(material.id, { textureAssetId: e.target.value === '' ? null : e.target.value })
                }
              >
                <option value="">None</option>
                {textures.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}
          </FieldRow>
        </Section>
      )}

      {node.type === 'model' && (
        <Section title="Model">
          <p className="muted">
            Source: {asset ? asset.name : 'missing asset'}. Materials are embedded in the model file and are
            not editable here yet.
          </p>
        </Section>
      )}

      {isLight(node.type) && node.light && (
        <Section title="Light">
          <FieldRow label="Color">
            <ColorField
              ariaLabel="Light color"
              value={node.light.color}
              onChange={(color) => updateLight(node.id, { color })}
            />
          </FieldRow>
          <FieldRow label="Intensity">
            <NumberField
              ariaLabel="Light intensity"
              value={node.light.intensity}
              min={0}
              max={10000}
              step={node.type === 'pointLight' ? 5 : 0.25}
              onChange={(intensity) => updateLight(node.id, { intensity })}
            />
          </FieldRow>
          {node.type === 'pointLight' && (
            <FieldRow label="Range (0 = ∞)">
              <NumberField
                ariaLabel="Light range"
                value={node.light.distance}
                min={0}
                max={10000}
                step={1}
                onChange={(distance) => updateLight(node.id, { distance })}
              />
            </FieldRow>
          )}
          {node.type === 'directionalLight' && (
            <p className="muted">The light shines along the object's forward direction. Rotate it to aim.</p>
          )}
        </Section>
      )}

      {node.type === 'camera' && node.camera && (
        <Section title="Camera">
          <FieldRow label="Field of view">
            <NumberField
              ariaLabel="Field of view"
              value={node.camera.fov}
              min={1}
              max={170}
              step={1}
              suffix="°"
              onChange={(fov) => updateCamera(node.id, { fov })}
            />
          </FieldRow>
          <FieldRow label="Near">
            <NumberField
              ariaLabel="Near clip"
              value={node.camera.near}
              min={0.01}
              max={1000}
              step={0.05}
              onChange={(near) => updateCamera(node.id, { near })}
            />
          </FieldRow>
          <FieldRow label="Far">
            <NumberField
              ariaLabel="Far clip"
              value={node.camera.far}
              min={1}
              max={10000}
              step={10}
              onChange={(far) => updateCamera(node.id, { far })}
            />
          </FieldRow>
          <p className="muted">The first visible camera is used as the starting view in Play preview.</p>
        </Section>
      )}
    </div>
  );
}
