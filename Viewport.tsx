import { useEffect, useMemo, useRef } from 'react';
import { assetCache } from '@/assets/assetCache';
import { useAppStore } from '@/stores/appStore';
import { getActiveScene, useEditorStore } from '@/stores/editorStore';
import {
  ViewportController,
  type CameraState,
  type ViewportSettings,
} from './ViewportController';

/** Remembers the editor camera across preview round-trips within a session. */
let savedCamera: CameraState | null = null;

/** Imperative handle so the toolbar can reach the controller without prop drilling. */
export const viewportHandle: { current: ViewportController | null } = { current: null };

export function Viewport() {
  const containerRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<ViewportController | null>(null);

  const project = useEditorStore((s) => s.project);
  const selectedId = useEditorStore((s) => s.selectedId);
  const transformMode = useEditorStore((s) => s.transformMode);
  const assetRevision = useEditorStore((s) => s.assetRevision);
  const settings = useAppStore((s) => s.settings);

  const viewportSettings = useMemo<ViewportSettings | null>(() => {
    if (!project) return null;
    return {
      shadows: settings.shadows,
      pixelRatioCap: settings.pixelRatioCap,
      snapEnabled: settings.snapEnabled,
      translateStep: settings.translateStep,
      rotateStep: settings.rotateStep,
      scaleStep: settings.scaleStep,
      showGrid: project.settings.showGrid,
      showAxes: project.settings.showAxes,
      backgroundColor: project.settings.backgroundColor,
      ambientIntensity: project.settings.ambientIntensity,
    };
  }, [project, settings]);

  // Create the controller once, when the component mounts.
  useEffect(() => {
    const container = containerRef.current;
    const initial = viewportSettingsFromStores();
    if (!container || !initial) return undefined;

    const controller = new ViewportController(
      container,
      {
        onSelect: (id) => useEditorStore.getState().select(id),
        onTransform: (id, t) => useEditorStore.getState().updateNode(id, t),
      },
      initial,
    );
    if (savedCamera) controller.setCameraState(savedCamera);
    controllerRef.current = controller;
    viewportHandle.current = controller;

    return () => {
      savedCamera = controller.getCameraState();
      controller.dispose();
      controllerRef.current = null;
      viewportHandle.current = null;
    };
  }, []);

  useEffect(() => {
    controllerRef.current?.setTransformMode(transformMode);
  }, [transformMode]);

  // Push project/selection/settings changes into the 3D scene.
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller || !project || !viewportSettings) return;
    controller.setSettings(viewportSettings);
    controller.sync(getActiveScene(project).nodes, project.materials, assetCache, selectedId);
    // assetRevision is included so models/textures appear as soon as they finish loading.
  }, [project, selectedId, viewportSettings, assetRevision]);

  return (
    <div className="viewport" ref={containerRef} role="img" aria-label="3D scene viewport">
      <div className="viewport__hint" aria-hidden="true">
        Drag to orbit · two fingers to pan and zoom · tap an object to select
      </div>
    </div>
  );
}

function viewportSettingsFromStores(): ViewportSettings | null {
  const project = useEditorStore.getState().project;
  if (!project) return null;
  const s = useAppStore.getState().settings;
  return {
    shadows: s.shadows,
    pixelRatioCap: s.pixelRatioCap,
    snapEnabled: s.snapEnabled,
    translateStep: s.translateStep,
    rotateStep: s.rotateStep,
    scaleStep: s.scaleStep,
    showGrid: project.settings.showGrid,
    showAxes: project.settings.showAxes,
    backgroundColor: project.settings.backgroundColor,
    ambientIntensity: project.settings.ambientIntensity,
  };
}
