import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, Play, Square } from 'lucide-react';
import { PreviewRuntime, type RuntimeStats } from '@aether/engine';
import { assetCache } from '@/assets/assetCache';
import { Button } from '@/components/Button';
import { useAppStore } from '@/stores/appStore';
import { getActiveScene, useEditorStore } from '@/stores/editorStore';
import { formatDuration } from '@/utils/format';

/**
 * Preview ("Play") mode. Deliberately a separate screen from the editor: the
 * editor viewport is unmounted while previewing, and nothing here edits the project.
 */
export function PreviewScreen() {
  const containerRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef<PreviewRuntime | null>(null);
  const [stats, setStats] = useState<RuntimeStats>({ state: 'stopped', elapsedSeconds: 0, fps: 0 });
  const [error, setError] = useState<string | null>(null);
  const setMode = useEditorStore((s) => s.setMode);

  useEffect(() => {
    const container = containerRef.current;
    const project = useEditorStore.getState().project;
    if (!container || !project) return undefined;
    const settings = useAppStore.getState().settings;
    let runtime: PreviewRuntime;
    try {
      runtime = new PreviewRuntime({
        container,
        nodes: getActiveScene(project).nodes,
        materials: project.materials,
        resources: assetCache,
        backgroundColor: project.settings.backgroundColor,
        ambientIntensity: project.settings.ambientIntensity,
        shadows: settings.shadows,
        pixelRatioCap: settings.pixelRatioCap,
        onStats: setStats,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The preview could not start (WebGL unavailable?).');
      return undefined;
    }
    runtimeRef.current = runtime;
    runtime.play();
    return () => {
      runtime.dispose();
      runtimeRef.current = null;
    };
  }, []);

  const playing = stats.state === 'playing';

  return (
    <div className="preview">
      <header className="preview__bar">
        <Button variant="ghost" icon={<ArrowLeft size={18} />} onClick={() => setMode('edit')}>
          Back to editor
        </Button>
        <div className="preview__controls" role="group" aria-label="Playback controls">
          <Button
            variant="primary"
            icon={playing ? <Pause size={18} /> : <Play size={18} />}
            onClick={() => (playing ? runtimeRef.current?.pause() : runtimeRef.current?.play())}
          >
            {playing ? 'Pause' : 'Play'}
          </Button>
          <Button
            variant="secondary"
            icon={<Square size={16} />}
            onClick={() => runtimeRef.current?.stop()}
            disabled={stats.state === 'stopped'}
          >
            Stop
          </Button>
        </div>
        <span className={`chip chip--${stats.state}`}>
          {stats.state === 'playing' ? 'Playing' : stats.state === 'paused' ? 'Paused' : 'Stopped'}
        </span>
      </header>

      <div className="preview__stage" ref={containerRef}>
        {error && <div className="preview__error">{error}</div>}
        <div className="preview__hud" aria-live="off">
          <span>PREVIEW</span>
          <span>{formatDuration(stats.elapsedSeconds)}</span>
          <span>{stats.fps} fps</span>
        </div>
      </div>

      <p className="preview__note">
        Preview mode renders your scene with its lights from the scene camera. Drag to look around.
        Physics, scripting and audio are not implemented yet.
      </p>
    </div>
  );
}
