import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  Download,
  FolderOpen,
  Layers,
  MoreVertical,
  Package,
  Play,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  SlidersHorizontal,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AssistantPanel } from '@/ai/AssistantPanel';
import { AssetBrowser } from '@/assets/AssetBrowser';
import { assetCache } from '@/assets/assetCache';
import { Button, IconButton } from '@/components/Button';
import { ConfirmDialog, Dialog } from '@/components/Dialog';
import { PanelTabs, type PanelTab } from '@/components/PanelTabs';
import { HierarchyPanel } from '@/hierarchy/HierarchyPanel';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import { InspectorPanel } from '@/inspector/InspectorPanel';
import { useAppStore, toast } from '@/stores/appStore';
import { useEditorStore } from '@/stores/editorStore';
import { formatClock } from '@/utils/format';
import { exportProject, reloadSavedProject, saveCurrentProject } from '@/utils/persistence';
import { PreviewScreen } from '@/viewport/PreviewScreen';
import { Viewport } from '@/viewport/Viewport';
import { AddObjectDialog } from './AddObjectDialog';
import { EditorToolbar } from './EditorToolbar';
import { ProjectSettingsDialog } from './ProjectSettingsDialog';

type DialogKind = null | 'add' | 'menu' | 'settings' | 'reload';

const SCENE_TAB: PanelTab = {
  id: 'scene',
  label: 'Scene',
  icon: <Layers size={17} />,
  content: <HierarchyPanel />,
};
const INSPECTOR_TAB: PanelTab = {
  id: 'inspector',
  label: 'Inspector',
  icon: <SlidersHorizontal size={17} />,
  content: <InspectorPanel />,
};
const ASSETS_TAB: PanelTab = {
  id: 'assets',
  label: 'Assets',
  icon: <Package size={17} />,
  content: <AssetBrowser />,
};
const CLAUDE_TAB: PanelTab = {
  id: 'claude',
  label: 'Claude',
  icon: <Sparkles size={17} />,
  content: <AssistantPanel />,
};

export default function EditorScreen() {
  const project = useEditorStore((s) => s.project);
  const dirty = useEditorStore((s) => s.dirty);
  const lastSavedAt = useEditorStore((s) => s.lastSavedAt);
  const mode = useEditorStore((s) => s.mode);
  const setMode = useEditorStore((s) => s.setMode);
  const autosave = useAppStore((s) => s.settings.autosave);
  const navigate = useAppStore((s) => s.navigate);
  const desktop = useIsDesktop();

  const [dialog, setDialog] = useState<DialogKind>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState('scene');

  // Decode imported assets for this project (reading their bytes from browser storage).
  useEffect(() => {
    if (!project) return;
    void assetCache.ensureLoaded(
      project.id,
      project.assets,
      () => useEditorStore.getState().bumpAssetRevision(),
      (message) => toast('error', message),
    );
  }, [project?.id, project?.assets]); // eslint-disable-line react-hooks/exhaustive-deps

  // Autosave shortly after the last change.
  useEffect(() => {
    if (!dirty || !autosave) return undefined;
    const timer = window.setTimeout(() => void saveCurrentProject({ silent: true }), 1200);
    return () => window.clearTimeout(timer);
  }, [project, dirty, autosave]);

  // Warn before leaving with unsaved changes; save when the tab is hidden.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (useEditorStore.getState().dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    const onVisibility = () => {
      const s = useEditorStore.getState();
      if (document.visibilityState === 'hidden' && s.dirty && useAppStore.getState().settings.autosave) {
        void saveCurrentProject({ silent: true });
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  // Leaving the editor: persist (if autosave) and release memory.
  useEffect(
    () => () => {
      const s = useEditorStore.getState();
      if (s.dirty) void saveCurrentProject({ silent: true });
      assetCache.clear();
    },
    [],
  );

  // Keyboard shortcuts (desktop): Delete/Backspace removes, Ctrl+D duplicates, Ctrl+S saves, W/E/R modes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const s = useEditorStore.getState();
      if (s.mode !== 'edit') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveCurrentProject();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && s.selectedId) {
        e.preventDefault();
        s.duplicateNode(s.selectedId);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && s.selectedId) {
        s.deleteNode(s.selectedId);
      } else if (e.key === 'w') s.setTransformMode('translate');
      else if (e.key === 'e') s.setTransformMode('rotate');
      else if (e.key === 'r') s.setTransformMode('scale');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!project) return null;

  if (mode === 'preview') return <PreviewScreen />;

  const goBack = async () => {
    if (useEditorStore.getState().dirty) await saveCurrentProject({ silent: true });
    useEditorStore.getState().closeProject();
    navigate('dashboard');
  };

  const statusText = dirty
    ? autosave
      ? 'Unsaved changes…'
      : 'Unsaved changes'
    : lastSavedAt
      ? `Saved ${formatClock(lastSavedAt)}`
      : 'Saved';

  const dialogs: ReactNode = (
    <>
      {dialog === 'add' && <AddObjectDialog onClose={() => setDialog(null)} />}
      {dialog === 'settings' && (
        <ProjectSettingsDialog
          initial={{ name: project.meta.name, description: project.meta.description, settings: project.settings }}
          onClose={() => setDialog(null)}
          onSave={(values) => {
            const s = useEditorStore.getState();
            s.updateProjectMeta({ name: values.name, description: values.description });
            s.updateProjectSettings(values.settings);
          }}
        />
      )}
      {dialog === 'reload' && (
        <ConfirmDialog
          title="Reload last saved version?"
          message="Unsaved changes will be discarded."
          confirmLabel="Discard and reload"
          danger
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            setDialog(null);
            void reloadSavedProject();
          }}
        />
      )}
      {dialog === 'menu' && (
        <Dialog title="Project" onClose={() => setDialog(null)}>
          <div className="menu-list">
            <Button
              block
              icon={<Save size={18} />}
              onClick={() => {
                setDialog(null);
                void saveCurrentProject();
              }}
            >
              Save to this device
            </Button>
            <Button block icon={<RotateCcw size={18} />} onClick={() => setDialog('reload')}>
              Reload last saved version
            </Button>
            <Button
              block
              icon={<Download size={18} />}
              onClick={() => {
                setDialog(null);
                void exportProject(project);
              }}
            >
              Export project file (.aether.json)
            </Button>
            <Button block icon={<SettingsIcon size={18} />} onClick={() => setDialog('settings')}>
              Project settings
            </Button>
            <Button
              block
              icon={<FolderOpen size={18} />}
              onClick={() => {
                setDialog(null);
                void goBack();
              }}
            >
              Close project
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );

  return (
    <div className="editor">
      <header className="editor__bar">
        <IconButton label="Back to projects" icon={<ArrowLeft size={22} />} onClick={() => void goBack()} />
        <div className="editor__title">
          <span className="editor__name">{project.meta.name}</span>
          <span className={`editor__status ${dirty ? 'is-dirty' : ''}`}>{statusText}</span>
        </div>
        <Button variant="ghost" icon={<Save size={18} />} onClick={() => void saveCurrentProject()}>
          <span className="hide-narrow">Save</span>
        </Button>
        <Button variant="primary" icon={<Play size={18} />} onClick={() => setMode('preview')}>
          Play
        </Button>
        <IconButton label="Project menu" icon={<MoreVertical size={22} />} onClick={() => setDialog('menu')} />
      </header>

      <EditorToolbar onAdd={() => setDialog('add')} />

      {desktop ? (
        <div className="editor__desktop">
          <PanelTabs className="editor__side" tabs={[SCENE_TAB, ASSETS_TAB]} />
          <div className="editor__center">
            <Viewport />
          </div>
          <PanelTabs className="editor__side" tabs={[INSPECTOR_TAB, CLAUDE_TAB]} />
        </div>
      ) : (
        <div className="editor__mobile">
          <div className="editor__center">
            <Viewport />
          </div>
          <div className={`editor__sheet ${panelOpen ? 'is-open' : ''}`}>
            <button
              type="button"
              className="editor__sheet-handle"
              aria-expanded={panelOpen}
              aria-label={panelOpen ? 'Collapse panels' : 'Expand panels'}
              onClick={() => setPanelOpen((v) => !v)}
            >
              {panelOpen ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
            </button>
            <PanelTabs
              tabs={[SCENE_TAB, INSPECTOR_TAB, ASSETS_TAB, CLAUDE_TAB]}
              activeId={mobileTab}
              onActiveChange={(id) => {
                setMobileTab(id);
                setPanelOpen(true);
              }}
              className={panelOpen ? '' : 'panel-tabs--collapsed'}
            />
          </div>
        </div>
      )}
      {dialogs}
    </div>
  );
}
