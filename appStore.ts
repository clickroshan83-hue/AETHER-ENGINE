import { create } from 'zustand';
import { clamp } from '@aether/shared';

export type Screen = 'dashboard' | 'editor' | 'settings' | 'help';
export type ToastKind = 'info' | 'success' | 'error';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

export interface AppSettings {
  autosave: boolean;
  shadows: boolean;
  /** Upper limit for the renderer pixel ratio. Lower is faster on phones. */
  pixelRatioCap: number;
  snapEnabled: boolean;
  translateStep: number;
  rotateStep: number;
  scaleStep: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  autosave: true,
  shadows: true,
  pixelRatioCap: 1.5,
  snapEnabled: false,
  translateStep: 0.5,
  rotateStep: 15,
  scaleStep: 0.25,
};

const SETTINGS_KEY = 'aether.settings.v1';

function sanitizeSettings(raw: unknown): AppSettings {
  const o = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
  const num = (v: unknown, d: number, min: number, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : d;
  return {
    autosave: bool(o.autosave, DEFAULT_SETTINGS.autosave),
    shadows: bool(o.shadows, DEFAULT_SETTINGS.shadows),
    pixelRatioCap: num(o.pixelRatioCap, DEFAULT_SETTINGS.pixelRatioCap, 1, 3),
    snapEnabled: bool(o.snapEnabled, DEFAULT_SETTINGS.snapEnabled),
    translateStep: num(o.translateStep, DEFAULT_SETTINGS.translateStep, 0.01, 100),
    rotateStep: num(o.rotateStep, DEFAULT_SETTINGS.rotateStep, 1, 180),
    scaleStep: num(o.scaleStep, DEFAULT_SETTINGS.scaleStep, 0.01, 100),
  };
}

function loadSettings(): AppSettings {
  try {
    const text = localStorage.getItem(SETTINGS_KEY);
    return sanitizeSettings(text ? JSON.parse(text) : {});
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function persistSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage may be unavailable (private mode). Settings then last for this session only.
  }
}

let toastCounter = 0;

interface AppState {
  screen: Screen;
  toasts: Toast[];
  settings: AppSettings;
  /** Navigate to a screen and record it in the browser history (so Android Back works). */
  navigate: (screen: Screen) => void;
  /** Used by the popstate handler: update the screen without touching history. */
  setScreenFromHistory: (screen: Screen) => void;
  pushToast: (kind: ToastKind, message: string) => void;
  dismissToast: (id: number) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;
}

export const useAppStore = create<AppState>()((set, get) => ({
  screen: 'dashboard',
  toasts: [],
  settings: typeof localStorage === 'undefined' ? { ...DEFAULT_SETTINGS } : loadSettings(),

  navigate: (screen) => {
    if (get().screen === screen) return;
    if (typeof history !== 'undefined') history.pushState({ aetherScreen: screen }, '');
    set({ screen });
  },

  setScreenFromHistory: (screen) => set({ screen }),

  pushToast: (kind, message) => {
    toastCounter += 1;
    const id = toastCounter;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, kind, message }] }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => get().dismissToast(id), kind === 'error' ? 6000 : 3500);
    }
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  updateSettings: (patch) => {
    const settings = sanitizeSettings({ ...get().settings, ...patch });
    persistSettings(settings);
    set({ settings });
  },

  resetSettings: () => {
    persistSettings(DEFAULT_SETTINGS);
    set({ settings: { ...DEFAULT_SETTINGS } });
  },
}));

/** Convenience helper for non-component code. */
export function toast(kind: ToastKind, message: string): void {
  useAppStore.getState().pushToast(kind, message);
}
