import { lazy, Suspense, useEffect } from 'react';
import { ToastHost } from '@/components/ToastHost';
import { useAppStore, type Screen } from '@/stores/appStore';
import { useEditorStore } from '@/stores/editorStore';
import { saveCurrentProject } from '@/utils/persistence';
import { AppShell } from './AppShell';

// The editor pulls in Three.js, so it is split into its own chunk and loaded on demand.
const EditorScreen = lazy(() => import('@/editor/EditorScreen'));
const Dashboard = lazy(() => import('@/dashboard/Dashboard'));
const SettingsScreen = lazy(() => import('@/settings/SettingsScreen'));
const HelpScreen = lazy(() => import('@/help/HelpScreen'));

const SCREENS: Screen[] = ['dashboard', 'editor', 'settings', 'help'];

function Loading() {
  return (
    <div className="loading" role="status">
      <span className="loading__ring" aria-hidden="true" />
      Loading…
    </div>
  );
}

/** Keeps the in-app screen in sync with the browser history so Android's Back button works. */
function useHistorySync() {
  useEffect(() => {
    history.replaceState({ aetherScreen: useAppStore.getState().screen }, '');
    const onPop = (event: PopStateEvent) => {
      const target = (event.state as { aetherScreen?: Screen } | null)?.aetherScreen;
      const screen: Screen = target && SCREENS.includes(target) ? target : 'dashboard';
      if (screen !== 'editor' && useEditorStore.getState().project) {
        // Leaving the editor with Back: save first (it captures the project synchronously).
        if (useEditorStore.getState().dirty) void saveCurrentProject({ silent: true });
        useEditorStore.getState().closeProject();
      }
      useAppStore.getState().setScreenFromHistory(screen);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
}

export function App() {
  const screen = useAppStore((s) => s.screen);
  const hasProject = useEditorStore((s) => s.project !== null);
  useHistorySync();

  const showEditor = screen === 'editor' && hasProject;

  return (
    <>
      <Suspense fallback={<Loading />}>
        {showEditor ? (
          <EditorScreen />
        ) : (
          <AppShell>
            {screen === 'settings' ? <SettingsScreen /> : screen === 'help' ? <HelpScreen /> : <Dashboard />}
          </AppShell>
        )}
      </Suspense>
      <ToastHost />
    </>
  );
}
