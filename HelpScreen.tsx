import { APP_VERSION } from '@aether/shared';

/** In-app documentation. Mirrors docs/EDITOR_GUIDE.md. */
export default function HelpScreen() {
  return (
    <div className="page prose">
      <h1 className="page__title">Help &amp; documentation</h1>
      <p className="muted">AETHER ENGINE v{APP_VERSION} - foundation release</p>

      <section className="card">
        <h2 className="card__title">Getting started</h2>
        <ol>
          <li>On the Projects screen, tap <strong>Create new project</strong> and pick the Starter scene.</li>
          <li>Tap <strong>+</strong> in the toolbar to add objects. Tap an object to select it.</li>
          <li>Use <strong>Move / Rotate / Scale</strong>, then drag the coloured handles.</li>
          <li>Fine-tune values in the <strong>Inspector</strong> tab.</li>
          <li>Press <strong>Play</strong> to preview. Your work autosaves on this device.</li>
        </ol>
      </section>

      <section className="card">
        <h2 className="card__title">Controls</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Touch</th>
              <th>Mouse / keyboard</th>
            </tr>
          </thead>
          <tbody>
            <tr><td>Orbit camera</td><td>Drag with one finger</td><td>Left-drag</td></tr>
            <tr><td>Zoom</td><td>Pinch</td><td>Scroll wheel</td></tr>
            <tr><td>Pan</td><td>Drag with two fingers</td><td>Right-drag</td></tr>
            <tr><td>Select object</td><td>Tap it</td><td>Click it</td></tr>
            <tr><td>Deselect</td><td>Tap empty space</td><td>Click empty space</td></tr>
            <tr><td>Move / Rotate / Scale</td><td>Toolbar buttons</td><td>W / E / R</td></tr>
            <tr><td>Duplicate</td><td>Toolbar button</td><td>Ctrl+D</td></tr>
            <tr><td>Delete</td><td>Toolbar button</td><td>Delete</td></tr>
            <tr><td>Save now</td><td>Save button</td><td>Ctrl+S</td></tr>
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2 className="card__title">Importing assets</h2>
        <p>
          Open the <strong>Assets</strong> tab and tap <strong>Import files</strong>. Supported: GLB, glTF
          (self-contained only), PNG, JPG/JPEG and WebP. Files are checked by content, not just by name.
          Models are scaled to fit about 2 units. Audio import is not available yet.
        </p>
      </section>

      <section className="card">
        <h2 className="card__title">Saving, backups and sharing</h2>
        <p>
          Projects live in your browser's storage on this device. Use <strong>Export</strong> (project menu or
          project card) to create a <code>.aether.json</code> file that includes imported assets, and{' '}
          <strong>Import project</strong> on the Projects screen to restore it.
        </p>
      </section>

      <section className="card">
        <h2 className="card__title">Current limitations</h2>
        <ul>
          <li>No undo/redo yet.</li>
          <li>No physics, scripting, audio, animation playback or terrain tools yet.</li>
          <li>Preview lets you look around the scene; there is no gameplay logic.</li>
          <li>No Android APK export yet. The editor runs in the browser.</li>
          <li>The Claude panel is documentation only: there is no Claude connection yet.</li>
          <li>Objects are a flat list per scene (no parenting).</li>
        </ul>
      </section>
    </div>
  );
}
