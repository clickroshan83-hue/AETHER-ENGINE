import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { MaterialDef, SceneNode } from '@aether/project-format';
import { SceneSync, type SceneResources } from '../scene/sceneSync';

export type RuntimeState = 'stopped' | 'playing' | 'paused';

export interface RuntimeStats {
  state: RuntimeState;
  elapsedSeconds: number;
  fps: number;
}

export interface PreviewOptions {
  container: HTMLElement;
  nodes: readonly SceneNode[];
  materials: readonly MaterialDef[];
  resources: SceneResources;
  backgroundColor: string;
  ambientIntensity: number;
  shadows: boolean;
  pixelRatioCap: number;
  onStats?: (stats: RuntimeStats) => void;
}

/**
 * Minimal runtime for "Play" mode (v0.1).
 *
 * It renders the scene exactly as authored (lights, materials, models) from the
 * scene's first camera - or a default camera when the scene has none - and lets
 * the user look around. There is NO physics, scripting or audio yet; the
 * runtime only provides the play / pause / stop lifecycle those systems will hook into.
 */
export class PreviewRuntime {
  private readonly options: PreviewOptions;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(60, 1, 0.05, 500);
  private readonly controls: OrbitControls;
  private readonly sync = new SceneSync();
  private readonly resizeObserver: ResizeObserver;
  private readonly initialPosition = new THREE.Vector3(6, 5, 8);
  private readonly initialTarget = new THREE.Vector3(0, 0.5, 0);
  private initialFov = 60;

  private state: RuntimeState = 'stopped';
  private elapsed = 0;
  private lastTime = performance.now();
  private lastStatsTime = 0;
  private frames = 0;
  private fps = 0;
  private fpsWindowStart = performance.now();
  private raf = 0;
  private dirty = true;
  private disposed = false;

  constructor(options: PreviewOptions) {
    this.options = options;
    const { container } = options;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.pixelRatioCap));
    this.renderer.shadowMap.enabled = options.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    this.scene.background = new THREE.Color(options.backgroundColor);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3b3f5c, options.ambientIntensity));
    this.scene.add(this.sync.root);

    const materialMap = new Map(options.materials.map((m) => [m.id, m] as const));
    this.sync.apply(options.nodes, materialMap, options.resources, {
      editorGizmos: false,
      shadows: options.shadows,
    });
    this.captureInitialPose();

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.addEventListener('change', () => {
      this.dirty = true;
    });
    this.resetPose();
    this.controls.enabled = false;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();

    this.raf = requestAnimationFrame(this.tick);
    this.emitStats();
  }

  get currentState(): RuntimeState {
    return this.state;
  }

  play(): void {
    if (this.disposed || this.state === 'playing') return;
    this.state = 'playing';
    this.lastTime = performance.now();
    this.controls.enabled = true;
    this.emitStats();
  }

  pause(): void {
    if (this.disposed || this.state !== 'playing') return;
    this.state = 'paused';
    this.controls.enabled = false;
    this.emitStats();
  }

  /** Stops playback and returns to the starting view. */
  stop(): void {
    if (this.disposed) return;
    this.state = 'stopped';
    this.elapsed = 0;
    this.controls.enabled = false;
    this.resetPose();
    this.dirty = true;
    this.emitStats();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.sync.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // ---------------------------------------------------------------------------

  private captureInitialPose(): void {
    const sceneCamera = this.sync.getSceneCamera(this.options.nodes);
    if (!sceneCamera) return;
    sceneCamera.updateWorldMatrix(true, false);
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    sceneCamera.getWorldPosition(position);
    sceneCamera.getWorldQuaternion(quaternion);
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(quaternion);
    this.initialPosition.copy(position);
    this.initialTarget.copy(position).addScaledVector(forward, 8);
    this.initialFov = sceneCamera.fov;
  }

  private resetPose(): void {
    this.camera.position.copy(this.initialPosition);
    this.camera.fov = this.initialFov;
    this.camera.updateProjectionMatrix();
    this.controls.target.copy(this.initialTarget);
    this.controls.update();
  }

  private resize(): void {
    const { clientWidth: w, clientHeight: h } = this.options.container;
    if (w === 0 || h === 0) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private emitStats(): void {
    this.options.onStats?.({ state: this.state, elapsedSeconds: this.elapsed, fps: this.fps });
  }

  private tick = (): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    const now = performance.now();

    if (this.state === 'playing') {
      const dt = Math.min((now - this.lastTime) / 1000, 0.1);
      this.elapsed += dt;
      this.controls.update();
      this.dirty = true;
    }
    this.lastTime = now;

    if (this.dirty) {
      this.renderer.render(this.scene, this.camera);
      this.dirty = false;
      this.frames += 1;
    }

    if (now - this.fpsWindowStart >= 1000) {
      this.fps = Math.round((this.frames * 1000) / (now - this.fpsWindowStart));
      this.frames = 0;
      this.fpsWindowStart = now;
    }
    if (now - this.lastStatsTime >= 250) {
      this.lastStatsTime = now;
      this.emitStats();
    }
  };
}
