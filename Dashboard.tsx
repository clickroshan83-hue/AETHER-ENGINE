import { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Download, FolderOpen, Plus, Search, Settings as SettingsIcon, Trash2, Upload } from 'lucide-react';
import { migrateProject, type Project, type ProjectSummary } from '@aether/project-format';
import { Button, IconButton } from '@/components/Button';
import { ConfirmDialog } from '@/components/Dialog';
import { ProjectSettingsDialog, type ProjectSettingsValues } from '@/editor/ProjectSettingsDialog';
import { toast } from '@/stores/appStore';
import { formatRelativeTime } from '@/utils/format';
import { exportProject, importProjectFile, openProject } from '@/utils/persistence';
import { deleteProject, listProjects, loadProject, saveProject } from '@/utils/storage';
import { NewProjectDialog } from './NewProjectDialog';

/** Deterministic accent hue per project so cards are visually distinguishable. */
function hueFor(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) % 360;
  return h;
}

function ProjectCard({
  project,
  onOpen,
  onSettings,
  onExport,
  onDelete,
}: {
  project: ProjectSummary;
  onOpen: () => void;
  onSettings: () => void;
  onExport: () => void;
  onDelete: () => void;
}) {
  const hue = 240 + (hueFor(project.id) % 70); // stay in the violet-blue range
  return (
    <article className="project-card">
      <div
        className="project-card__banner"
        style={{ background: `linear-gradient(135deg, hsl(${hue} 60% 22%), hsl(${hue + 25} 70% 12%))` }}
      >
        <Box size={30} />
      </div>
      <div className="project-card__body">
        <h3 className="project-card__name">{project.name}</h3>
        {project.description && <p className="project-card__desc">{project.description}</p>}
        <p className="project-card__meta">
          {project.objectCount} object{project.objectCount === 1 ? '' : 's'} · {project.sceneCount} scene
          {project.sceneCount === 1 ? '' : 's'} · edited {formatRelativeTime(project.updatedAt)}
        </p>
      </div>
      <div className="project-card__actions">
        <Button variant="primary" icon={<FolderOpen size={18} />} onClick={onOpen}>
          Open
        </Button>
        <IconButton label={`Settings for ${project.name}`} icon={<SettingsIcon size={19} />} onClick={onSettings} />
        <IconButton label={`Export ${project.name}`} icon={<Download size={19} />} onClick={onExport} />
        <IconButton label={`Delete ${project.name}`} variant="danger" icon={<Trash2 size={19} />} onClick={onDelete} />
      </div>
    </article>
  );
}

export default function Dashboard() {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const [unreadable, setUnreadable] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<ProjectSummary | null>(null);
  const [editing, setEditing] = useState<Project | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    try {
      const list = await listProjects();
      setProjects(list.summaries);
      setUnreadable(list.unreadable);
      setLoadError(null);
    } catch (error) {
      setProjects([]);
      setLoadError(error instanceof Error ? error.message : String(error));
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const withProject = async (id: string, fn: (p: Project) => void | Promise<void>) => {
    try {
      const p = await loadProject(id);
      if (!p) {
        toast('error', 'That project no longer exists.');
        await refresh();
        return;
      }
      await fn(p);
    } catch (error) {
      toast('error', error instanceof Error ? error.message : String(error));
    }
  };

  const saveSettings = async (project: Project, values: ProjectSettingsValues) => {
    try {
      const next = migrateProject({
        ...project,
        meta: {
          ...project.meta,
          name: values.name,
          description: values.description,
          updatedAt: new Date().toISOString(),
        },
        settings: values.settings,
      });
      await saveProject(next);
      toast('success', 'Project settings saved.');
      await refresh();
    } catch (error) {
      toast('error', `Could not save settings: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const filtered = (projects ?? []).filter((p) => {
    const q = query.trim().toLowerCase();
    return q === '' || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
  });

  return (
    <div className="dashboard">
      <section className="hero">
        <p className="hero__eyebrow">Game development, from your phone</p>
        <h1 className="hero__title">Build worlds in 3D.</h1>
        <p className="hero__text">
          Create scenes, arrange objects and preview your game - all in the browser. Projects are saved on
          this device.
        </p>
        <div className="hero__actions">
          <Button variant="primary" icon={<Plus size={20} />} onClick={() => setCreating(true)}>
            Create new project
          </Button>
          <Button icon={<Upload size={18} />} onClick={() => importRef.current?.click()}>
            Import project
          </Button>
          <input
            ref={importRef}
            type="file"
            hidden
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              if ((await importProjectFile(file)) !== null) await refresh();
            }}
          />
        </div>
      </section>

      <section aria-labelledby="recent-heading">
        <div className="section-head">
          <h2 id="recent-heading">Recent projects</h2>
          <label className="search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search projects"
              aria-label="Search projects"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>

        {loadError && (
          <div className="status-banner status-banner--error" role="alert">
            <div>
              <strong>Local storage is unavailable</strong>
              <p>{loadError} Projects cannot be saved in this browser session (private mode can cause this).</p>
            </div>
          </div>
        )}
        {unreadable > 0 && (
          <div className="status-banner" role="note">
            <div>
              <strong>
                {unreadable} stored project{unreadable === 1 ? '' : 's'} could not be read
              </strong>
              <p>They may be corrupt or from a newer version. They were not modified.</p>
            </div>
          </div>
        )}

        {projects === null ? (
          <p className="muted">Loading projects…</p>
        ) : projects.length === 0 ? (
          <div className="empty-state">
            <Box size={36} />
            <h3>No projects yet</h3>
            <p>Create your first project to open the 3D editor.</p>
            <Button variant="primary" icon={<Plus size={18} />} onClick={() => setCreating(true)}>
              Create new project
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Search size={32} />
            <h3>No matching projects</h3>
            <p>Nothing matches “{query}”.</p>
          </div>
        ) : (
          <div className="project-grid">
            {filtered.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                onOpen={() => void openProject(p.id)}
                onSettings={() => void withProject(p.id, (full) => setEditing(full))}
                onExport={() => void withProject(p.id, (full) => void exportProject(full))}
                onDelete={() => setDeleting(p)}
              />
            ))}
          </div>
        )}
      </section>

      {creating && <NewProjectDialog onClose={() => setCreating(false)} />}
      {editing && (
        <ProjectSettingsDialog
          initial={{ name: editing.meta.name, description: editing.meta.description, settings: editing.settings }}
          onClose={() => setEditing(null)}
          onSave={(values) => void saveSettings(editing, values)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete project?"
          message={`“${deleting.name}” and its imported files will be permanently removed from this device. Export it first if you want a backup.`}
          confirmLabel="Delete project"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            const target = deleting;
            setDeleting(null);
            try {
              await deleteProject(target.id);
              toast('success', `Deleted “${target.name}”.`);
            } catch (error) {
              toast('error', `Could not delete: ${error instanceof Error ? error.message : String(error)}`);
            }
            await refresh();
          }}
        />
      )}
    </div>
  );
}
