import { useState } from 'react';
import type { ProjectSettings } from '@aether/project-format';
import { Button } from '@/components/Button';
import { ColorField, FieldRow, SliderField, Switch } from '@/components/Controls';
import { Dialog } from '@/components/Dialog';

export interface ProjectSettingsValues {
  name: string;
  description: string;
  settings: ProjectSettings;
}

interface Props {
  initial: ProjectSettingsValues;
  onSave: (values: ProjectSettingsValues) => void;
  onClose: () => void;
}

/** Edits project name, description and scene environment settings. */
export function ProjectSettingsDialog({ initial, onSave, onClose }: Props) {
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [settings, setSettings] = useState(initial.settings);
  const valid = name.trim().length > 0;

  return (
    <Dialog
      title="Project settings"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!valid}
            onClick={() => {
              onSave({ name: name.trim(), description: description.trim(), settings });
              onClose();
            }}
          >
            Save settings
          </Button>
        </>
      }
    >
      <div className="form">
        <label className="form__field">
          <span className="form__label">Project name</span>
          <input
            className="text-input"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={!valid}
          />
          {!valid && <span className="form__error">A name is required.</span>}
        </label>
        <label className="form__field">
          <span className="form__label">Description</span>
          <textarea
            className="text-input text-input--area"
            rows={3}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <FieldRow label="Background">
          <ColorField
            ariaLabel="Viewport background color"
            value={settings.backgroundColor}
            onChange={(backgroundColor) => setSettings({ ...settings, backgroundColor })}
          />
        </FieldRow>
        <SliderField
          label="Ambient light"
          value={settings.ambientIntensity}
          min={0}
          max={2}
          step={0.05}
          onChange={(ambientIntensity) => setSettings({ ...settings, ambientIntensity })}
        />
        <Switch
          label="Show grid"
          checked={settings.showGrid}
          onChange={(showGrid) => setSettings({ ...settings, showGrid })}
        />
        <Switch
          label="Show coordinate axes"
          description="Red = X, green = Y, blue = Z"
          checked={settings.showAxes}
          onChange={(showAxes) => setSettings({ ...settings, showAxes })}
        />
      </div>
    </Dialog>
  );
}
