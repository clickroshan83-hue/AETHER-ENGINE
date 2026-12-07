import type { Project } from '@aether/project-format';

/**
 * Builds a plain-text/JSON description of the open scene that the user can copy
 * and paste into a Claude chat. This is a manual workflow - the editor is NOT
 * connected to Claude. It mirrors what the planned `inspect_scene` tool will return.
 */
export function buildSceneSummary(project: Project): string {
  const scene = project.scenes.find((s) => s.id === project.activeSceneId) ?? project.scenes[0];
  const materials = new Map(project.materials.map((m) => [m.id, m] as const));
  const assets = new Map(project.assets.map((a) => [a.id, a] as const));
  const summary = {
    project: project.meta.name,
    formatVersion: project.formatVersion,
    scene: scene.name,
    settings: project.settings,
    objects: scene.nodes.map((n) => {
      const material = n.materialId ? materials.get(n.materialId) : undefined;
      const asset = n.assetId ? assets.get(n.assetId) : undefined;
      return {
        name: n.name,
        type: n.type,
        visible: n.visible,
        position: n.position,
        rotationDegrees: n.rotation,
        scale: n.scale,
        ...(material
          ? { material: { color: material.color, roughness: material.roughness, metalness: material.metalness } }
          : {}),
        ...(asset ? { asset: asset.name } : {}),
        ...(n.light ? { light: n.light } : {}),
        ...(n.camera ? { camera: n.camera } : {}),
      };
    }),
  };
  return JSON.stringify(summary, null, 2);
}
