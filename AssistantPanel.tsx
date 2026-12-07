import { Copy, Info, Sparkles } from 'lucide-react';
import { MCP_TOOLS } from '@aether/ai-tools';
import { Button } from '@/components/Button';
import { toast } from '@/stores/appStore';
import { useEditorStore } from '@/stores/editorStore';
import { buildSceneSummary } from './sceneSummary';

/**
 * Claude panel. In v0.1.0 there is NO Claude connection: the panel explains
 * the planned design and offers one genuinely working helper (copy a scene summary).
 */
export function AssistantPanel() {
  const project = useEditorStore((s) => s.project);

  const copySummary = async () => {
    if (!project) return;
    try {
      await navigator.clipboard.writeText(buildSceneSummary(project));
      toast('success', 'Scene summary copied. Paste it into a Claude chat.');
    } catch {
      toast('error', 'Could not access the clipboard. Check browser permissions.');
    }
  };

  return (
    <div className="assistant">
      <div className="status-banner" role="note">
        <Info size={18} />
        <div>
          <strong>Claude connector: not available yet</strong>
          <p>
            AETHER ENGINE is not connected to Claude in this version. The editor never sends your scene
            anywhere, and there is no API key in this app.
          </p>
        </div>
      </div>

      <div className="assistant__block">
        <h3 className="block-title">
          <Sparkles size={16} /> Works today
        </h3>
        <p className="muted">
          Copy a JSON description of the open scene and paste it into a Claude conversation to get advice.
        </p>
        <Button icon={<Copy size={16} />} onClick={() => void copySummary()} disabled={!project}>
          Copy scene summary
        </Button>
      </div>

      <div className="assistant__block">
        <h3 className="block-title">Planned MCP tools</h3>
        <p className="muted">
          Design only - nothing below is callable yet. See <code>ai/documentation</code> in the repository.
        </p>
        <ul className="tool-list">
          {MCP_TOOLS.map((tool) => (
            <li key={tool.name} className="tool-list__item">
              <code>{tool.name}</code>
              <span className={`perm perm--${tool.permission}`}>{tool.permission}</span>
              <span className="tool-list__desc">{tool.description}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
