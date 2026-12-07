import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { APP_NAME, APP_VERSION } from '@aether/shared';
import { Button } from '@/components/Button';
import { FieldRow, Segmented, Switch } from '@/components/Controls';
import { ConfirmDialog } from '@/components/Dialog';
import { NumberField } from '@/components/NumberField';
import { toast, useAppStore } from '@/stores/appStore';
import { formatBytes } from '@/utils/format';
import { clearAllData } from '@/utils/storage';

export default function SettingsScreen() {
  const settings = useAppStore((s) => s.settings);
  const update = useAppStore((s) => s.updateSettings);
  const reset = useAppStore((s) => s.resetSettings);
  const [confirmClear, setConfirmClear] = useState(false);
  const [usage, setUsage] = useState<string | null>(null);

  useEffect(() => {
    const storage = navigator.storage;
    if (!storage || typeof storage.estimate !== 'function') return;
    void storage.estimate().then((e) => {
      if (typeof e.usage === 'number') {
        setUsage(`${formatBytes(e.usage)} used${e.quota ? ` of ~${formatBytes(e.quota)}` : ''}`);
      }
    });
  }, []);

  return (
    <div className="page">
      <h1 className="page__title">Settings</h1>

      <section className="card">
        <h2 className="card__title">Saving</h2>
        <Switch
          label="Autosave"
          description="Save changes to this device a moment after you stop editing. When off, use Save; leaving the project still saves it."
          checked={settings.autosave}
          onChange={(autosave) => update({ autosave })}
        />
      </section>

      <section className="card">
        <h2 className="card__title">Performance</h2>
        <Switch
          label="Shadows"
          description="Directional-light shadows. Turn off if the viewport feels slow."
          checked={settings.shadows}
          onChange={(shadows) => update({ shadows })}
        />
        <FieldRow label="Render resolution">
          <Segmented
            ariaLabel="Maximum pixel ratio"
            value={String(settings.pixelRatioCap)}
            options={[
              { value: '1', label: 'Low' },
              { value: '1.5', label: 'Medium' },
              { value: '2', label: 'High' },
            ]}
            onChange={(v) => update({ pixelRatioCap: Number(v) })}
          />
        </FieldRow>
      </section>

      <section className="card">
        <h2 className="card__title">Snapping</h2>
        <Switch
          label="Snap transforms"
          description="Round move, rotate and scale to the steps below."
          checked={settings.snapEnabled}
          onChange={(snapEnabled) => update({ snapEnabled })}
        />
        <FieldRow label="Move step">
          <NumberField
            ariaLabel="Move step"
            value={settings.translateStep}
            min={0.01}
            max={100}
            step={0.25}
            onChange={(translateStep) => update({ translateStep })}
          />
        </FieldRow>
        <FieldRow label="Rotate step">
          <NumberField
            ariaLabel="Rotate step in degrees"
            value={settings.rotateStep}
            min={1}
            max={180}
            step={5}
            suffix="°"
            onChange={(rotateStep) => update({ rotateStep })}
          />
        </FieldRow>
        <FieldRow label="Scale step">
          <NumberField
            ariaLabel="Scale step"
            value={settings.scaleStep}
            min={0.01}
            max={100}
            step={0.05}
            onChange={(scaleStep) => update({ scaleStep })}
          />
        </FieldRow>
      </section>

      <section className="card">
        <h2 className="card__title">Storage</h2>
        <p className="muted">
          Projects and imported files are stored in this browser only (IndexedDB){usage ? `. ${usage}.` : '.'} Clearing
          site data in your browser also deletes them - use Export to keep backups.
        </p>
        <div className="card__actions">
          <Button
            onClick={() => {
              reset();
              toast('success', 'Settings reset to defaults.');
            }}
          >
            Reset settings
          </Button>
          <Button variant="danger" icon={<Trash2 size={18} />} onClick={() => setConfirmClear(true)}>
            Delete all projects
          </Button>
        </div>
      </section>

      <section className="card">
        <h2 className="card__title">About</h2>
        <p className="muted">
          {APP_NAME} v{APP_VERSION} - an Android-first, web-based 3D game editor. MIT licensed.
        </p>
      </section>

      {confirmClear && (
        <ConfirmDialog
          title="Delete all projects?"
          message="Every project and imported file stored by AETHER ENGINE in this browser will be permanently deleted."
          confirmLabel="Delete everything"
          danger
          onCancel={() => setConfirmClear(false)}
          onConfirm={async () => {
            setConfirmClear(false);
            try {
              await clearAllData();
              toast('success', 'All local projects were deleted.');
            } catch (error) {
              toast('error', `Could not delete: ${error instanceof Error ? error.message : String(error)}`);
            }
          }}
        />
      )}
    </div>
  );
}
