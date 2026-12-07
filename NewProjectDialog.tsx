import { useState } from 'react';
import { createProject, type ProjectTemplate } from '@aether/project-format';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { toast } from '@/stores/appStore';
import { openProject } from '@/utils/persistence';
import { saveProject } from '@/utils/storage';

const TEMPLATES: { id: ProjectTemplate; title: string; text: string }[] = [
  { id: 'starter', title: 'Starter scene', text: 'A ground plane, a cube, a directional light and a camera.' },
  { id: 'empty', title: 'Empty scene', text: 'Start from nothing and add your own objects.' },
];

/** Full-height sheet on phones, centred dialog on larger screens. */
export function NewProjectDialog({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [template, setTemplate] = useState<ProjectTemplate>('starter');
  const [busy, setBusy] = useState(false);
  const valid = name.trim().length > 0;

  const create = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      const project = createProject({ name, description, template });
      await saveProject(project);
      onClose();
      await openProject(project.id);
    } catch (error) {
      toast('error', `Could not create the project: ${error instanceof Error ? error.message : String(error)}`);
      setBusy(false);
    }
  };

  return (
    <Dialog
      title="New project"
      onClose={onClose}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" disabled={!valid || busy} onClick={() => void create()}>
            {busy ? 'Creating…' : 'Create project'}
          </Button>
        </>
      }
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <label className="form__field">
          <span className="form__label">Project name</span>
          <input
            className="text-input"
            value={name}
            maxLength={60}
            placeholder="My first game"
            autoFocus
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label className="form__field">
          <span className="form__label">Description (optional)</span>
          <textarea
            className="text-input text-input--area"
            rows={2}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <fieldset className="form__field">
          <legend className="form__label">Template</legend>
          <div className="template-grid">
            {TEMPLATES.map((t) => (
              <label key={t.id} className={`template-card ${template === t.id ? 'is-active' : ''}`}>
                <input
                  type="radio"
                  name="template"
                  value={t.id}
                  checked={template === t.id}
                  onChange={() => setTemplate(t.id)}
                />
                <span className="template-card__title">{t.title}</span>
                <span className="template-card__text">{t.text}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
