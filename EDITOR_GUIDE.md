# Editor guide

## Projects (dashboard)
- **Create new project**: name (required), optional description, template (Starter scene or Empty).
- **Search** filters by name and description. **Open** loads the project in the editor.
- Card buttons: **settings** (name, description, background colour, ambient light, grid, axes),
  **export** (`.aether.json` with embedded assets) and **delete** (asks for confirmation).
- **Import project** restores a `.aether.json` as a new project.

## Viewport
| Action | Touch | Mouse / keyboard |
|---|---|---|
| Orbit | one finger drag | left-drag |
| Zoom | pinch | wheel |
| Pan | two-finger drag | right-drag |
| Select | tap object | click |
| Deselect | tap empty space | click empty space |

Toolbar (scrolls sideways on small screens): **Add** object, **Move / Rotate / Scale**, **Snap**,
**Duplicate**, **Delete**, **Frame selected**, **Reset camera**. Keyboard: `W` `E` `R` switch mode,
`Ctrl+D` duplicate, `Delete` remove, `Ctrl+S` save.

Axis colours: X red, Y green, Z blue. Directional lights and cameras point along their local -Z axis.

## Panels
- **Scene**: the object list with type, visibility (eye), rename (pencil or double-click) and delete.
  Tapping a row selects the object in the viewport. The scene name row collapses the list.
- **Inspector**: name, visibility, position/rotation (degrees)/scale, material (colour, roughness,
  metalness, texture), light (colour, intensity, range) and camera (FOV, near, far). Changes apply live.
- **Assets**: Models, Materials, Textures, Audio (not available yet), Scenes.
- **Claude**: status of the planned integration and a "Copy scene summary" helper.

On phones the panels sit in a bottom sheet; the arrow handle collapses it so the viewport gets the full screen.

## Assets
Supported: `.glb`, `.gltf` (self-contained), `.png`, `.jpg`, `.jpeg`, `.webp`. Limits: models 50 MB, textures 20 MB.
Files are verified by their contents, and errors explain what is wrong. Imported models are scaled to
about 2 units and stand on the ground. Select a mesh, then **Apply** a texture, or use the Inspector's
texture dropdown. An asset that is still used cannot be removed.

## Saving
Autosave stores the project in this browser shortly after each change (toggle in Settings). **Save** saves
immediately; **Reload last saved version** discards unsaved changes; **Export** writes a portable file.

## Preview
**Play** opens the preview: the scene is rendered from its first camera (or a default view). Drag to look
around, **Pause** freezes the clock, **Stop** resets the view, **Back to editor** returns. The preview has
no physics, scripting or audio yet.
