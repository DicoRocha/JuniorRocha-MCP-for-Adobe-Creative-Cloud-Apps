# After Effects

Compositions, layers, keyframes, easing, effects, text animators, transitions and audits.

[← All tools](README.md)

| Tool | What it does |
|---|---|
| [`ae_get_project_info`](#ae_get_project_info) | Get After Effects project metadata, file path, color depth, item counts, all compositions, and render queue summary. |
| [`ae_manage_project`](#ae_manage_project) | Create a new project, open/save an .aep project, import footage/audio/image sequences or layered PSD/AI files, create folders, purge caches, or change project settings… |
| [`ae_run_script_file`](#ae_run_script_file) | Run a long ExtendScript file (.jsx) in After Effects - a scene build with many layers, a batch of comps - as a scheduled task, waiting for its result instead of losing it. |
| [`ae_list_compositions`](#ae_list_compositions) | List all compositions in the active After Effects project with resolution, duration, frame rate, and layer count. |
| [`ae_create_composition`](#ae_create_composition) | Create a new composition in Adobe After Effects and optionally open it in the viewer. |
| [`ae_modify_composition`](#ae_modify_composition) | Modify composition settings (dimensions, duration, fps, background color, work area, motion blur) or precompose layers. |
| [`ae_get_comp_frame_preview`](#ae_get_comp_frame_preview) | Multimodal Visual Feedback: Render a specific frame of an After Effects composition to PNG (`saveFrameToPng`) and return it as inline base64 ImageContent. |
| [`ae_set_easing`](#ae_set_easing) | Ease keyframes that already exist: presets easyEase (33/33, F9), gentle (45), smooth (60), strong (85, expo-like), snappy (95 in / 20 out), linear, hold, or custom… |
| [`ae_manage_markers`](#ae_manage_markers) | Composition or layer markers: list, add (time, comment, duration, chapter, url, label colour 0–16) or remove (by time, or all). |
| [`ae_contact_sheet`](#ae_contact_sheet) | Contact sheet of a composition: renders frames (given times, or `count` frames spread over the work area) and lays them out in one PNG grid — see the whole animation at once… |
| [`ae_import_vector_as_shapes`](#ae_import_vector_as_shapes) | Bring Illustrator artwork into After Effects as editable shape layers: imports the .ai (or PDF/EPS) as a comp with one layer per Illustrator layer, runs Create Shapes from… |
| [`ae_audit_motion`](#ae_audit_motion) | Check a composition before rendering: expressions with errors, missing footage, linear keyframes on motion properties (position, scale, anchor, paths, text animators — opacity… |
| [`ae_camera_transition`](#ae_camera_transition) | Camera-style transition over a cut inside a comp (the fast, blurred looks of short-form video): whip (whip pan with directional blur), zoom (zoom blur in/out), spin (180° spin… |
| [`ae_paper_transition`](#ae_paper_transition) | Paper tear or burn between a layer and whatever is below it, built inside After Effects (no matte footage): the outgoing layer gets Motion Tile + Linear Wipe + Roughen Edges,… |
| [`ae_time_remap`](#ae_time_remap) | Time on a footage or pre-comp layer: freeze a frame (hold one source time for the whole layer), set time-remap keyframes for speed changes ({ time in comp seconds,… |
| [`ae_morph_shapes`](#ae_morph_shapes) | Morph one shape layer into another (logo to icon, circle to star): both outlines are resampled to the same number of points, with the same winding and aligned start, then keyed… |
| [`ae_word_captions`](#ae_word_captions) | Word-by-word animated captions in a comp (Reels/TikTok/Shorts): one text layer per block of 1–4 words; the word being spoken changes colour at its real time (text animator +… |
| [`ae_pop_words`](#ae_pop_words) | Beat-synced words in 3D (lyric video, kinetic typography on music): one 3D text layer per word with a layer marker on the word's time and a scale expression that reaches 100 %… |
| [`ae_measure_landings`](#ae_measure_landings) | Lyric-video camera gate, part 1: where each word sits on screen at its own time. |
| [`ae_audit_camera`](#ae_audit_camera) | Lyric-video camera gate, part 2: samples the active camera frame by frame (world position and view direction, parents and expressions included) and reports stretches where it… |
| [`ae_text_ring`](#ae_text_ring) | A line of text as a ring of standing letters in 3D (text on a circular path with per-character 3D). |
| [`ae_create_lower_third`](#ae_create_lower_third) | Recipe: lower third in one call — name + role in the brand fonts, a box that resizes to the text and an accent bar (expressions on sourceRectAtTime), eased entrance and exit,… |
| [`ae_create_title_card`](#ae_create_title_card) | Recipe: title card in one call — kicker in the label font and accent colour, title whose words rise and fade in (text animator by words), an accent line that draws in, brand… |
| [`ae_create_counter`](#ae_create_counter) | Recipe: animated number in one call — counts from → to with a strong ease (slider 'Valor' + Source Text expression), prefix/suffix, decimals, Brazilian separators by default… |
| [`ae_recipe_kinetic_type`](#ae_recipe_kinetic_type) | Recipe: kinetic type in one call, editable — flip (letters turn in on X, one after the other), slot (words roll up inside a window the size of the text), pushIn (slow zoom… |
| [`ae_recipe_sale_countdown`](#ae_recipe_sale_countdown) | Recipe: sale countdown — title in the accent colour, 'TERMINA EM' label, HH:MM:SS that ticks down with the video (expression, so any length works) with a small pulse each… |
| [`ae_recipe_particles`](#ae_recipe_particles) | Recipe: particles with CC Particle World (comes with After Effects): snow, dust (floating specks), confetti, sparks or bokeh (big soft dots). |
| [`ae_recipe_stop_motion`](#ae_recipe_stop_motion) | Recipe: stop-motion feel on layers that already exist — Posterize Time holds frames (12 fps classic, 8 choppier), Turbulent Displace with a stepped evolution makes the outline… |
| [`ae_recipe_chart`](#ae_recipe_chart) | Recipe: animated chart from data — bar (bars grow one after the other, values count up), line (the line draws itself, dots and values appear as it passes) or donut (the ring… |
| [`ae_recipe_map_journey`](#ae_recipe_map_journey) | Recipe: journey on a map — a dashed line draws itself through the stops (x/y in % of the frame), a dot rides the tip, each stop's pin and name pop when the line reaches it;… |
| [`ae_recipe_ken_burns`](#ae_recipe_ken_burns) | Recipe: photo slideshow with the Ken Burns move — each photo covers the frame, zooms slowly (alternating in and out) around a focal point and drifts sideways, with soft… |
| [`ae_create_logo_reveal`](#ae_create_logo_reveal) | Recipe: logo reveal in one call — an accent circle grows behind, the logo (png/ai/psd) scales in with a strong ease and holds still for the last second or more; brand background. |
| [`ae_create_transition`](#ae_create_transition) | Recipe: transition kit in one call — scene A → scene B (two placeholder precomps to replace) with one move in the brand colours: wipe (accent band crosses the frame), circle… |
| [`ae_get_layers`](#ae_get_layers) | List all layers in an After Effects composition (1-based index, name, type, timing, 3D status, parent, effect count). |
| [`ae_create_layer`](#ae_create_layer) | Create a new Text, Solid, Adjustment, Null, Camera, Light, or empty Shape layer in an After Effects composition. |
| [`ae_organize_project`](#ae_organize_project) | Organise an After Effects project without changing the picture: root items into folders by type (01 Comps, 02 Pre-comps, 03 Midia, 04 Audio, 05 Solidos; existing folders… |
| [`ae_create_shape_layer`](#ae_create_shape_layer) | Create a parametric or custom Bezier vector Shape Layer in After Effects. |
| [`ae_modify_layer`](#ae_modify_layer) | Update layer transform (position, scale, rotation, opacity, anchorPoint), timing (inPoint, outPoint, startTime, stretch), parenting, 3D state, motionBlur, or duplicate/delete a… |
| [`ae_get_property_tree`](#ae_get_property_tree) | Universal Property Navigator: Recursively inspect all PropertyGroups and Properties on an After Effects layer (Transform, Effects, Masks, Vector Contents, Text Animators,… |
| [`ae_set_property`](#ae_set_property) | Set the static value of any property or deep sub-property (effect parameter, shape transform, mask feather, text property, 3D material) by its propertyPath. |
| [`ae_set_keyframes`](#ae_set_keyframes) | Add or replace multiple keyframes on any After Effects property with support for Linear, Hold, and Bezier (easeIn, easeOut, easeInOut) temporal interpolation. |
| [`ae_set_expression`](#ae_set_expression) | Apply, update, or disable an After Effects expression on any property and automatically validate `expressionError`. |
| [`ae_list_effects`](#ae_list_effects) | Search every effect installed in this After Effects (native and third-party) by name, matchName or category. |
| [`ae_apply_effect`](#ae_apply_effect) | Apply any installed effect (native or third-party) to a layer by matchName or display name and set its parameters. |
| [`ae_manage_effect`](#ae_manage_effect) | List, describe, enable/disable, rename, duplicate, reorder or remove effects already on an After Effects layer. |
| [`ae_list_presets`](#ae_list_presets) | Find After Effects animation presets (.ffx): the built-in Presets folder, every 'User Presets' folder and any extra folders. |
| [`ae_export_mogrt`](#ae_export_mogrt) | Turn a comp into a Motion Graphics template for Premiere: expose properties in Essential Graphics (text layers' Source Text by default; also colours, sliders, checkboxes) under… |
| [`ae_apply_preset`](#ae_apply_preset) | Apply an animation preset (.ffx) to one layer. |
| [`ae_add_text_animator`](#ae_add_text_animator) | Add a text animator to a text layer: animated properties (position, scale, rotation, opacity, tracking, blur, colors), a range selector (start/end/offset, based on… |
| [`ae_add_mask`](#ae_add_mask) | Add a mask to a layer: rectangle, ellipse or a custom path (layer coordinates, origin at the layer's top-left), with mode, feather, expansion, opacity and inversion. |
| [`ae_render_queue`](#ae_render_queue) | Add a composition to the After Effects Render Queue, configure templates and output path, and optionally start rendering or send to Adobe Media Encoder. |
| [`ae_execute_menu_command`](#ae_execute_menu_command) | Execute any After Effects menu command by its menu string (resolved via `app.findMenuCommandId`) or numeric command ID. |
| [`ae_execute_extendscript`](#ae_execute_extendscript) | After Effects ExtendScript escape hatch: execute arbitrary ExtendScript (.jsx) code inside After Effects wrapped in an automatic Undo Group (`app.beginUndoGroup` /… |
| [`ae_build_graphics_templates`](#ae_build_graphics_templates) | Builds the base Motion Graphics templates used by pr_plan_graphics — counter (counts up to the number), list (title + up to 4 items), choice (split screen with 'OU'), quote,… |
| [`ae_inspect_model`](#ae_inspect_model) | Reads a 3D model (.glb, .gltf or .fbx) without After Effects: meshes, triangles or polygons, vertices, materials, textures (with pixel size for glTF; embedded or linked and… |
| [`ae_scene_3d`](#ae_scene_3d) | 3D scenes with After Effects' Advanced 3D renderer (24+; built for 27). |
| [`ae_product_label`](#ae_product_label) | Puts a printed label on a round product model (can, bottle, jar, tube) for After Effects: reads the FBX, finds the body (the tallest mesh) and its straight wall, wraps the… |
| [`ae_parallax_scene`](#ae_parallax_scene) | 2.5D parallax from photos in After Effects: each image becomes a plane at its own depth in front of one camera (a landscape or sky far back, a cut-out person or product in… |

## `ae_get_project_info`

Get After Effects project metadata, file path, color depth, item counts, all compositions, and render queue summary.

No parameters.

## `ae_manage_project`

Create a new project, open/save an .aep project, import footage/audio/image sequences or layered PSD/AI files, create folders, purge caches, or change project settings (bitsPerChannel: 16 removes banding in soft gradients) in After Effects.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `new` · `open` · `save` · `import` · `createFolder` · `purge` · `settings` | yes |  |
| `bitsPerChannel` | number |  | new / settings: project colour depth. |
| `filePath` | string |  | Absolute path for open, save, or import. |
| `importAs` | `footage` · `comp` · `compCroppedLayers` |  | How to import multi-layer PSD/AI files. Default: `"footage"`. |
| `sequence` | boolean |  | Import numbered images as an image sequence. Default: `false`. |
| `folderName` | string |  | Folder name when operation='createFolder'. |
| `discardChanges` | boolean |  | new/open: close the current project without saving when it has unsaved changes (otherwise PROJECT_DIRTY). |
| `timeoutSeconds` | integer |  | open/save/import: how long to wait for After Effects (default 70 s; use jradb_code background for more than ~70 s). |

## `ae_run_script_file`

Run a long ExtendScript file (.jsx) in After Effects - a scene build with many layers, a batch of comps - as a scheduled task, waiting for its result instead of losing it. Returns the script's last expression as text (end the script with a short status string, e.g. 'ok 42 layers'). By default refuses when no saved project is open, so a build never lands in an empty Untitled project. For more than ~70 s run it inside jradb_code with background: true and a larger timeoutSeconds.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string | yes | Absolute path of the .jsx file. |
| `timeoutSeconds` | integer |  | How long to wait for the script. Default: `70`. |
| `requireProject` | boolean |  | Fail with NO_PROJECT when the active project was never saved (set false to build in a new project). Default: `true`. |
| `undoGroupName` | string |  | Undo step name shown in Edit > Undo. |

## `ae_list_compositions`

List all compositions in the active After Effects project with resolution, duration, frame rate, and layer count.

No parameters.

## `ae_create_composition`

Create a new composition in Adobe After Effects and optionally open it in the viewer.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `name` | string |  | Name of the composition. Default: `"Main Comp"`. |
| `width` | integer |  |  Default: `1920`. |
| `height` | integer |  |  Default: `1080`. |
| `pixelAspect` | number |  |  Default: `1`. |
| `duration` | number |  | Duration in seconds. Default: `10`. |
| `frameRate` | number |  | Frames per second. Default: `30`. |
| `bgColor` | number[] |  | Normalized RGB array [r, g, b] where each channel is between 0.0 and 1.0. Default: `[0.05,0.05,0.05]`. |
| `openInViewer` | boolean |  |  Default: `true`. |

## `ae_modify_composition`

Modify composition settings (dimensions, duration, fps, background color, work area, motion blur) or precompose layers.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  | Target composition name (defaults to active composition). |
| `compIndex` | integer |  | 1-based item index in project. |
| `newName` | string |  |  |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `bgColor` | number[] |  | Normalized RGB array [r, g, b] where each channel is between 0.0 and 1.0. |
| `workAreaStart` | number |  |  |
| `workAreaDuration` | number |  |  |
| `motionBlur` | boolean |  |  |
| `precomposeLayerIndices` | integer[] |  | 1-based layer indices to precompose into a nested composition. |
| `precomposeLayerNames` | string[] |  | Layer names to precompose (instead of indices). |
| `precompName` | string |  |  |
| `moveAllAttributes` | boolean |  |  Default: `true`. |

## `ae_get_comp_frame_preview`

Multimodal Visual Feedback: Render a specific frame of an After Effects composition to PNG (`saveFrameToPng`) and return it as inline base64 ImageContent.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `time` | number |  | Time in seconds to sample (defaults to current playhead time). |
| `outputPath` | string |  | Optional custom output path for the PNG. |
| `includeImageContent` | boolean |  |  Default: `true`. |

## `ae_set_easing`

Ease keyframes that already exist: presets easyEase (33/33, F9), gentle (45), smooth (60), strong (85, expo-like), snappy (95 in / 20 out), linear, hold, or custom influenceIn/influenceOut (0.1–100) and speed. Targets every animated property of the given layers (names or indices; default: selected layers, else all) or one propertyPath, optionally only keys in fromTime–toTime or keyIndices; side 'in'/'out' keeps the other side as it is.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerNames` | string[] |  |  |
| `layerIndices` | integer[] |  |  |
| `propertyPath` | string or number[] |  | e.g. ['Transform','Position']; default: all animated properties. |
| `preset` | `easyEase` · `gentle` · `smooth` · `strong` · `snappy` · `linear` · `hold` · `custom` |  |  Default: `"easyEase"`. |
| `influenceIn` | number |  |  |
| `influenceOut` | number |  |  |
| `speed` | number |  | Speed at the key (default 0 = comes to rest). |
| `side` | `both` · `in` · `out` |  |  Default: `"both"`. |
| `fromTime` | number |  |  |
| `toTime` | number |  |  |
| `keyIndices` | integer[] |  |  |

## `ae_manage_markers`

Composition or layer markers: list, add (time, comment, duration, chapter, url, label colour 0–16) or remove (by time, or all). Use them for beats, script blocks, cut points and handoff notes; layer markers when a layer is given.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerName` | string |  |  |
| `layerIndex` | integer |  |  |
| `operation` | `list` · `add` · `remove` |  |  Default: `"list"`. |
| `markers` | object[] |  |  |
| `times` | number[] |  | remove: markers at these times. |
| `all` | boolean |  | remove: every marker. |

## `ae_contact_sheet`

Contact sheet of a composition: renders frames (given times, or `count` frames spread over the work area) and lays them out in one PNG grid — see the whole animation at once (timing, layout, legibility) in a single look. Returns the image and the times in reading order.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `times` | number[] |  |  |
| `aroundSeconds` | number |  | Filmstrip of consecutive frames centred on this time (a cut, a word landing): `count` frames, `stepSeconds` apart. |
| `stepSeconds` | number |  | With aroundSeconds: time between frames (default 1/60 s). |
| `count` | integer |  |  Default: `12`. |
| `columns` | integer |  |  |
| `cellWidth` | integer |  | Width of each frame in the sheet, px (default 320). |
| `outputPath` | string |  |  |
| `includeImageContent` | boolean |  |  Default: `true`. |

## `ae_import_vector_as_shapes`

Bring Illustrator artwork into After Effects as editable shape layers: imports the .ai (or PDF/EPS) as a comp with one layer per Illustrator layer, runs Create Shapes from Vector Layer on each and removes the footage originals. Name the Illustrator layers first (one per part that will move). Then animate with Trim Paths, ae_set_keyframes, ae_set_easing.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string | yes | Absolute path of the .ai / .pdf / .eps. |
| `compName` | string |  |  |
| `deleteOriginals` | boolean |  |  Default: `true`. |

## `ae_audit_motion`

Check a composition before rendering: expressions with errors, missing footage, linear keyframes on motion properties (position, scale, anchor, paths, text animators — opacity is fine linear), text layers on screen for less than ~0.3 s per word + 0.5 s, and gradients in an 8-bpc project. Returns findings by severity.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `secondsPerWord` | number |  |  |
| `holdSeconds` | number |  |  |

## `ae_camera_transition`

Camera-style transition over a cut inside a comp (the fast, blurred looks of short-form video): whip (whip pan with directional blur), zoom (zoom blur in/out), spin (180° spin blur), shake (impact shake that decays, no keyframes on position), glitch (digital tear: horizontal jumps + square wave warp that peak on the cut) or flash (white/colour flash). Non-destructive: one adjustment layer across the cut with Motion Tile + Transform + blur, an 'Intensidade' slider to tune the strength in Effect Controls, extreme eases (90 % influence). The two clips stay untouched below.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `cutSeconds` | number | yes | Time of the cut between the two clips, in comp seconds. |
| `style` | `whip` · `zoom` · `spin` · `shake` · `glitch` · `flash` |  |  Default: `"whip"`. |
| `direction` | `left` · `right` · `up` · `down` · `in` · `out` |  | whip: left/right/up/down; zoom: in/out; spin: left/right. |
| `durationSeconds` | number |  | Whole move, centred on the cut (default 0.5 s; shake: starts at the cut, default 0.6 s). |
| `intensity` | number |  | Starting value of the Intensidade slider (default 100). |
| `color` | string |  | flash: '#RRGGBB' (default white). |

## `ae_paper_transition`

Paper tear or burn between a layer and whatever is below it, built inside After Effects (no matte footage): the outgoing layer gets Motion Tile + Linear Wipe + Roughen Edges, and a paper-coloured strip (tear, with shadow) or a glowing ember strip (burn) follows the edge. The frame stays intact before the transition. Tune 'MCP Borda' (Border, Scale) and the wipe angle in Effect Controls. The burn adds a charred band and a glowing ember along a straight front (not an organic fire).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerName` | string |  | The outgoing layer (on top of the next scene). |
| `layerIndex` | integer |  |  |
| `startSeconds` | number | yes |  |
| `durationSeconds` | number |  | Default 0.8 s. |
| `style` | `tear` · `burn` |  |  Default: `"tear"`. |
| `angle` | number |  | Wipe angle in degrees (default 90; 0 = vertical travel). |
| `edgeColor` | string |  | '#RRGGBB' of the paper / ember strip (default off-white / orange). |
| `roughness` | number |  | Roughen Edges border in px (default 16 tear, 30 burn). |
| `seed` | integer |  |  |
| `trimLayer` | boolean |  | Trim the outgoing layer at the end of the transition (default true). |

## `ae_time_remap`

Time on a footage or pre-comp layer: freeze a frame (hold one source time for the whole layer), set time-remap keyframes for speed changes ({ time in comp seconds, sourceSeconds }), turn time remapping off, and set stretch (200 = half speed) and frame blending (frameMix or pixelMotion smooth slow motion). Shape, text and solid layers cannot be time-remapped.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerName` | string |  |  |
| `layerIndex` | integer |  |  |
| `operation` | `freeze` · `keyframes` · `disable` · `settings` |  |  Default: `"freeze"`. |
| `sourceSeconds` | number |  | freeze: the frame to hold, in the layer's own time. |
| `keyframes` | object[] |  |  |
| `extendTo` | number |  | keyframes: move the layer's out point to this comp time (slow motion needs a longer layer). |
| `stretch` | number |  | Percent: 100 normal, 200 half speed, 50 double speed. |
| `frameBlending` | `none` · `frameMix` · `pixelMotion` |  |  |

## `ae_morph_shapes`

Morph one shape layer into another (logo to icon, circle to star): both outlines are resampled to the same number of points, with the same winding and aligned start, then keyed on the first layer's path together with the fill colour; the first layer ends and the second starts at the end of the morph. Works with paths, rectangles and ellipses (not polystars); only the first path of each layer is morphed, and parented layers are refused. Text: Create Shapes from Text first. Check a frame in the middle with ae_get_comp_frame_preview.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `fromLayerName` | string |  |  |
| `fromLayerIndex` | integer |  |  |
| `toLayerName` | string |  |  |
| `toLayerIndex` | integer |  |  |
| `startSeconds` | number | yes |  |
| `durationSeconds` | number |  | Default 0.6 s. |
| `points` | integer |  | Outline points (default 160; more = sharper corners). |
| `morphColor` | boolean |  | Key the fill colour too (default true). |
| `hideTarget` | boolean |  | End the first layer and start the second at the end of the morph (default true). |

## `ae_word_captions`

Word-by-word animated captions in a comp (Reels/TikTok/Shorts): one text layer per block of 1–4 words; the word being spoken changes colour at its real time (text animator + expression selector), words not yet said are dimmed, each block pops in, optional pill behind the text (sized with sourceRectAtTime, centred on the cap height) and the block never exceeds the safe width. Give wordsPath (<name>.words.json from media_transcribe with wordTimestamps) or words; styles: 'centro' (default, clean, shadow), 'pilula' (brand pill behind), 'impacto' (bigger, thick outline, strong pop), 'leitura' (no colour change, words light up as read).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `wordsPath` | string |  | JSON with { words: [{ word, start, end }] } (times in seconds of the comp). |
| `words` | object[] |  |  |
| `style` | `centro` · `pilula` · `impacto` · `leitura` |  |  Default: `"centro"`. |
| `font` | string |  | PostScript name of the brand's heavy font (e.g. 'Satoshi-Black'). |
| `fontSize` | number |  |  |
| `baseColor` | string |  | '#RRGGBB' (default white). |
| `activeColor` | string |  | Colour of the spoken word (brand accent; default '#FFC107'). |
| `pillColor` | string |  | Pill colour for style 'pilula' (brand colour). |
| `upperCase` | boolean |  |  Default: `true`. |
| `maxWords` | integer |  |  Default: `3`. |
| `maxChars` | integer |  |  Default: `18`. |
| `offsetSeconds` | number |  | Shift all times (the clip starts later in the comp). |
| `y` | number |  | Baseline y in px (default 72 % of the comp height; keep clear of faces and of the platform UI). |
| `singleLayer` | boolean |  | One text layer for the whole video (Source Text picks the block by time): the style is edited in one place. Default: one layer per block. |
| `replace` | object |  | Fix words the engine misheard: { 'beta.': 'Beta.' } (case-insensitive match on the word). Only what is shown changes: blocks still break at the original punctuation. |
| `breakOnPunctuation` | boolean |  | End a block at sentence punctuation (. ! ? …) of the transcript. Default: `true`. |
| `stripPunctuation` | boolean |  | Hide punctuation on screen; the break still follows it. Default: `true`. |

## `ae_pop_words`

Beat-synced words in 3D (lyric video, kinetic typography on music): one 3D text layer per word with a layer marker on the word's time and a scale expression that reaches 100 % exactly ON the marker (damped overshoot after it), plus a camera that travels from word to word so that every landing sits at a different place and size of the frame (inside the safe zone). Give wordsPath (<name>.words.json from media_transcribe with wordTimestamps, after the person checked the text) or words. Then check with ae_measure_landings and ae_audit_camera.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `wordsPath` | string |  | JSON with { words: [{ word, start, end }] } (seconds of the comp). |
| `words` | object[] |  |  |
| `offsetSeconds` | number |  | Shift all times (the song starts later in the comp). |
| `font` | string |  | PostScript name (default Arial-BoldMT). |
| `fonts` | string[] |  | PostScript names cycled word by word. |
| `fontSize` | number |  | Base size in px (default 16 % of the comp width). |
| `sizePattern` | number[] |  | Multipliers cycled word by word (default 1, 0.62, 1.3, 0.8, 1.12, 0.55): scale contrast between neighbours. |
| `colors` | string[] |  | '#RRGGBB' cycled word by word (default white). |
| `upperCase` | boolean |  |  Default: `true`. |
| `camera` | boolean |  | Create the travelling camera (false: words land directly on their screen targets, no camera). Default: `true`. |
| `stepZ` | number |  | Depth between consecutive words in px (default 900). |
| `minGap` | number |  | Words closer than this (seconds) share a camera stop and stack as lines of one block (default 0.4; 0 = one camera move per word, only for slow lyrics). |
| `maxWordsPerStop` | integer |  | Most words in one stop (default 5); a longer run is cut at its largest pause. |
| `holdStops` | integer |  | A word fades out when this many later stops have started (default 1; 0 = stays, the camera flies past it). |
| `travel` | number |  | Seconds the camera takes between two stops (default 0.45): it holds on a block and leaves late. |
| `lead` | number |  | Seconds of slam before the landing (default 0.08). |
| `overshoot` | number |  | Overshoot after the landing (default 0.14). |
| `rotationSettle` | number |  | Degrees of rotation that settle after the landing (default 4; alternates sign). |
| `drift` | number |  | Slow camera drift in px so a hold still breathes (default 10; 0 = off). |
| `namePrefix` | string |  | Layer name prefix (default 'Palavra '). |

## `ae_measure_landings`

Lyric-video camera gate, part 1: where each word sits on screen at its own time. Reads the projected centre and ink size of every word layer (layers named with the prefix, time = first layer marker) through the active camera, without rendering, and reports the spread per block of 10 consecutive words (floors on a 1080x1920 frame: 150 px in x, 250 px in y; 120 px in x when a block holds a wide word), consecutive words on the same spot and size, the number of framings and words outside the safe zone. pass=false lists what to move.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `namePrefix` | string |  | Layers whose name starts with this (default 'Palavra '). |
| `layerNames` | string[] |  | Exact layer names instead of the prefix. |
| `blockSize` | integer |  |  Default: `10`. |
| `includeRows` | boolean |  | Return the table of every word (id, frame, cx, cy, inkW, inkH). Default: `false`. |

## `ae_audit_camera`

Lyric-video camera gate, part 2: samples the active camera frame by frame (world position and view direction, parents and expressions included) and reports stretches where it stands still for 0.25 s or more, and jumps that are not declared cuts. A motion piece with a 3D camera should return pass=true before it is rendered.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `from` | number |  |  |
| `to` | number |  |  |
| `stepFrames` | integer |  |  Default: `1`. |
| `minStaticSeconds` | number |  |  Default: `0.25`. |
| `cuts` | number[] |  | Times of the declared hidden cuts (a jump there is expected). |

## `ae_text_ring`

A line of text as a ring of standing letters in 3D (text on a circular path with per-character 3D). With `times` (one per word) the ring spins so that each word is in front at its time, arriving exactly on it; otherwise spinDegreesPerSecond gives a constant spin. Returns the angle of every word. First run: check a frame and calibrate standAngle / frontOffsetDegrees / direction.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `text` | string | yes | The whole line; words are split on spaces. |
| `times` | number[] |  | Time of each word, in order (seconds of the comp). |
| `spinDegreesPerSecond` | number |  |  |
| `radius` | number |  | px (default 60 % of the comp width). |
| `arcDegrees` | number |  | Arc the line fills when fit is on. Default: `300`. |
| `fit` | boolean |  | Resize the font so the line fills arcDegrees. Default: `true`. |
| `font` | string |  |  |
| `fontSize` | number |  |  |
| `color` | string |  | '#RRGGBB' (default white). |
| `upperCase` | boolean |  |  Default: `true`. |
| `center` | number[] |  | World position of the ring centre [x, y, z]. |
| `standAngle` | number |  | Per-character X rotation that stands the letters up (default -90). |
| `frontOffsetDegrees` | number |  | Added to every spin angle: which point of the ring faces the camera (default 180, measured live for a camera on -z). |
| `direction` | `cw` · `ccw` |  |  Default: `"cw"`. |
| `name` | string |  |  |

## `ae_create_lower_third`

Recipe: lower third in one call — name + role in the brand fonts, a box that resizes to the text and an accent bar (expressions on sourceRectAtTime), eased entrance and exit, transparent comp. Then audited (ae_audit_motion); with mogrtPath, exported as .mogrt with Nome/Funcao fields for pr_insert_mogrt.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `name` | string | yes | e.g. 'Junior Rocha'. |
| `role` | string |  |  |
| `scale` | number |  |  |

## `ae_create_title_card`

Recipe: title card in one call — kicker in the label font and accent colour, title whose words rise and fade in (text animator by words), an accent line that draws in, brand background (background: false for transparent). Audited; optional .mogrt.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `title` | string | yes |  |
| `kicker` | string |  |  |
| `titleSize` | number |  | Title size at 1080 px (default 110). |
| `background` | boolean |  |  |

## `ae_create_counter`

Recipe: animated number in one call — counts from → to with a strong ease (slider 'Valor' + Source Text expression), prefix/suffix, decimals, Brazilian separators by default (1.234,5), label under it, small scale pop. Audited; optional .mogrt with Valor and Legenda.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `to` | number | yes |  |
| `from` | number |  |  |
| `decimals` | integer |  |  |
| `prefix` | string |  |  |
| `suffix` | string |  |  |
| `thousands` | string |  | Thousands separator (default '.'). |
| `decimal` | string |  | Decimal separator (default ','). |
| `label` | string |  |  |
| `countSeconds` | number |  |  |
| `numberSize` | number |  |  |
| `background` | boolean |  |  |

## `ae_recipe_kinetic_type`

Recipe: kinetic type in one call, editable — flip (letters turn in on X, one after the other), slot (words roll up inside a window the size of the text), pushIn (slow zoom while the letters open up) or echo (the word pops and stacked copies in the accent colour follow it). The size fits the frame from the longest line; line breaks with \n.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `text` | string | yes |  |
| `style` | `flip` · `slot` · `pushIn` · `echo` |  |  Default: `"flip"`. |
| `size` | number |  | Font size at 1080 px (default: fits the frame). |
| `tracking` | number |  | pushIn: tracking reached at the end (default 80). |
| `copies` | integer |  | echo: copies (default 4). |
| `upperCase` | boolean |  |  |
| `background` | boolean |  |  |

## `ae_recipe_sale_countdown`

Recipe: sale countdown — title in the accent colour, 'TERMINA EM' label, HH:MM:SS that ticks down with the video (expression, so any length works) with a small pulse each second, and a call-to-action pill.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `title` | string |  |  |
| `label` | string |  |  |
| `cta` | string |  |  |
| `hours` | integer |  |  Default: `3`. |
| `minutes` | integer |  |  Default: `59`. |
| `seconds` | integer |  |  Default: `59`. |
| `showDays` | boolean |  | Show days when the time is over 24 h ('2d 03:10:00'). |
| `timerSize` | number |  |  |
| `background` | boolean |  |  |

## `ae_recipe_particles`

Recipe: particles with CC Particle World (comes with After Effects): snow, dust (floating specks), confetti, sparks or bokeh (big soft dots). Pre-rolled so the screen is already full on frame 0. In a new comp, or as a layer on top of an existing one (intoComp).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `style` | `snow` · `dust` · `confetti` · `sparks` · `bokeh` |  |  Default: `"dust"`. |
| `amount` | number |  | Multiplies the birth rate (default 1). |
| `size` | number |  | Multiplies the particle size (default 1). |
| `intoComp` | string |  | Add the particle layer to this comp instead of creating one. |
| `background` | boolean |  |  |

## `ae_recipe_stop_motion`

Recipe: stop-motion feel on layers that already exist — Posterize Time holds frames (12 fps classic, 8 choppier), Turbulent Displace with a stepped evolution makes the outline 'boil', and position/rotation jitter a little on each held frame. Default: every unlocked visible layer of the comp.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerNames` | string[] |  |  |
| `frameRate` | number |  |  Default: `12`. |
| `boil` | boolean |  |  Default: `true`. |
| `boilAmount` | number |  |  |
| `boilSize` | number |  |  |
| `jitter` | boolean |  |  Default: `true`. |
| `jitterPx` | number |  |  |
| `jitterDeg` | number |  |  |

## `ae_recipe_chart`

Recipe: animated chart from data — bar (bars grow one after the other, values count up), line (the line draws itself, dots and values appear as it passes) or donut (the ring fills slice by slice, legend with %). Editable shape layers in the brand colours; seriesColors for several colours.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `type` | `bar` · `line` · `donut` | yes |  |
| `data` | object[] | yes |  |
| `title` | string |  |  |
| `max` | number |  | Top of the scale (default: a round number above the biggest value). |
| `prefix` | string |  |  |
| `suffix` | string |  |  |
| `decimals` | integer |  |  |
| `seriesColors` | string[] |  | '#RRGGBB' per bar/slice (default: the accent colour). |
| `background` | boolean |  |  |

## `ae_recipe_map_journey`

Recipe: journey on a map — a dashed line draws itself through the stops (x/y in % of the frame), a dot rides the tip, each stop's pin and name pop when the line reaches it; optional map image with a slow zoom (mapPath).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `points` | object[] | yes |  |
| `mapPath` | string |  |  |
| `lineWidth` | number |  |  |
| `dashed` | boolean |  |  |

## `ae_recipe_ken_burns`

Recipe: photo slideshow with the Ken Burns move — each photo covers the frame, zooms slowly (alternating in and out) around a focal point and drifts sideways, with soft cross-fades. A vertical photo in a horizontal frame is shown whole over a blurred copy (fitTall cover: fills and tilts instead). The comp length follows the photos.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `images` | string[] | yes |  |
| `secondsEach` | number |  |  Default: `4`. |
| `crossfade` | number |  |  |
| `zoom` | number |  |  Default: `1.15`. |
| `driftPct` | number |  |  |
| `focus` | object or null[] |  | Per photo, the point to keep in frame (0–1 of the photo; e.g. the face). Default: centre, or the upper third of a photo taller than the frame. |
| `fitTall` | `blurFill` · `cover` |  | A photo much taller than the frame: blurFill (default) shows it whole over a blurred copy; cover fills the frame and tilts, keeping the focus point (or its upper third). |

## `ae_create_logo_reveal`

Recipe: logo reveal in one call — an accent circle grows behind, the logo (png/ai/psd) scales in with a strong ease and holds still for the last second or more; brand background. For a stroke-drawn reveal of a vector logo use ae_import_vector_as_shapes + Trim Paths instead. Audited.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `logoPath` | string | yes |  |
| `logoWidthPct` | number |  | Logo width as % of the comp (default 40). |
| `keepCircle` | boolean |  |  |
| `background` | boolean |  |  |

## `ae_create_transition`

Recipe: transition kit in one call — scene A → scene B (two placeholder precomps to replace) with one move in the brand colours: wipe (accent band crosses the frame), circle (accent circle covers and uncovers), push (A out, B in), zoom (A zooms and blurs out, B settles in) or fade. Strong eases, motion blur, markers at the start and end of the move. Audited. Use between two clips in Premiere or as a template.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `kitPath` | string |  | 00_briefing/kit-de-marca.json (cores por uso, tipos titulo/corpo/rotulo). Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `colors` | object |  | '#RRGGBB' per role; overrides the kit. |
| `fonts` | object |  | PostScript names (ps_list_fonts). |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas from the format table (default 1920×1080). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `compName` | string |  |  |
| `mogrtPath` | string |  | Also export a .mogrt with the text fields exposed (save the project first). |
| `allowLocalFonts` | boolean |  | Export the .mogrt even with fonts not from Adobe Fonts: After Effects then asks for an OK click. |
| `preview` | boolean |  |  Default: `true`. |
| `style` | `wipe` · `circle` · `push` · `zoom` · `fade` |  | Default wipe. |
| `transitionSeconds` | number |  | Length of the move (default 0.8 s). |
| `angle` | number |  | wipe: band angle in degrees (default 12). |

## `ae_get_layers`

List all layers in an After Effects composition (1-based index, name, type, timing, 3D status, parent, effect count).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |

## `ae_create_layer`

Create a new Text, Solid, Adjustment, Null, Camera, Light, or empty Shape layer in an After Effects composition.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerType` | `text` · `solid` · `adjustment` · `null` · `camera` · `light` · `shape` |  |  Default: `"text"`. |
| `name` | string |  |  |
| `text` | string |  | Text string when layerType='text'. |
| `boxSize` | number[] |  | Optional [width, height] for box text. |
| `fontSize` | number |  |  Default: `72`. |
| `font` | string |  | PostScript font name. |
| `fillColor` | number[] |  | Normalized RGB array [r, g, b] where each channel is between 0.0 and 1.0. |
| `tracking` | number |  |  |
| `justification` | `left` · `center` · `right` |  | Text alignment (After Effects defaults to left). |
| `leading` | number |  | Line spacing in px (turns auto leading off). |
| `color` | number[] |  | Solid color [r,g,b] in 0..1 when layerType='solid'. |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `position` | number[] |  | [x, y] or [x, y, z] position. |
| `inPoint` | number |  |  |
| `outPoint` | number |  |  |
| `threeDLayer` | boolean |  |  |

## `ae_organize_project`

Organise an After Effects project without changing the picture: root items into folders by type (01 Comps, 02 Pre-comps, 03 Midia, 04 Audio, 05 Solidos; existing folders untouched), label colours by layer role (text yellow, shape blue, footage aqua, pre-comp sandstone, null/control purple, adjustment lavender, audio sea foam, camera/light orange) and names for layers left with default names (null -> CTRL <child>, shape -> its group name, pre-comp -> its comp). Also lists fill/outline pairs that should be one shape layer. apply: false (default) only reports.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  | Only this comp for labels and names (default: every comp). |
| `compIndex` | integer |  |  |
| `apply` | boolean |  |  Default: `false`. |

## `ae_create_shape_layer`

Create a parametric or custom Bezier vector Shape Layer in After Effects. Fill and stroke go in the SAME layer, each with its own colour, opacity and blend mode (never one layer for the fill and another for the outline); optional Trim Paths on the outline only.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `name` | string |  |  Default: `"Shape Layer 1"`. |
| `groupName` | string |  |  Default: `"Shape Group 1"`. |
| `shapeType` | `rectangle` · `ellipse` · `polystar` · `path` |  |  Default: `"rectangle"`. |
| `size` | number[] |  |  Default: `[400,400]`. |
| `roundness` | number |  |  Default: `0`. |
| `points` | integer |  | Star/Polygon points. |
| `outerRadius` | number |  |  |
| `innerRadius` | number |  |  |
| `vertices` | number[][] |  | Bezier vertices [[x,y], ...] when shapeType='path'. |
| `inTangents` | number[][] |  |  |
| `outTangents` | number[][] |  |  |
| `closed` | boolean |  |  Default: `true`. |
| `fillColor` | number[] |  | Normalized RGB array [r, g, b] where each channel is between 0.0 and 1.0. |
| `fillOpacity` | number |  |  |
| `strokeColor` | number[] |  | Normalized RGB array [r, g, b] where each channel is between 0.0 and 1.0. |
| `strokeWidth` | number |  |  |
| `strokeOpacity` | number |  |  |
| `fillBlendMode` | `normal` · `darken` · `multiply` · `colorBurn` · `linearBurn` · `darkerColor` · `lighten` · `screen` · `colorDodge` · `linearDodge` · `lighterColor` · `overlay` · `softLight` · `hardLight` · `linearLight` · `vividLight` · `pinLight` · `hardMix` · `difference` · `exclusion` · `subtract` · `divide` · `hue` · `saturation` · `color` · `luminosity` |  |  |
| `strokeBlendMode` | `normal` · `darken` · `multiply` · `colorBurn` · `linearBurn` · `darkerColor` · `lighten` · `screen` · `colorDodge` · `linearDodge` · `lighterColor` · `overlay` · `softLight` · `hardLight` · `linearLight` · `vividLight` · `pinLight` · `hardMix` · `difference` · `exclusion` · `subtract` · `divide` · `hue` · `saturation` · `color` · `luminosity` |  |  |
| `lineCap` | integer |  | 1 butt, 2 round, 3 projecting. |
| `lineJoin` | integer |  | 1 miter, 2 round, 3 bevel. |
| `paintOrder` | `strokeOverFill` · `fillOverStroke` |  | strokeOverFill (default) shows the whole stroke width; fillOverStroke hides its inner half. Default: `"strokeOverFill"`. |
| `trimTarget` | `stroke` · `all` |  | With fill + stroke + trimPaths: 'stroke' (default) draws on only the outline (its own group in the same layer); 'all' trims the fill too. Default: `"stroke"`. |
| `trimPaths` | object |  |  |
| `position` | number[] |  |  |

## `ae_modify_layer`

Update layer transform (position, scale, rotation, opacity, anchorPoint), timing (inPoint, outPoint, startTime, stretch), parenting, 3D state, motionBlur, or duplicate/delete a layer in After Effects.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerIndex` | integer |  | 1-based layer index. |
| `layerName` | string |  | Layer name (if layerIndex omitted). |
| `operation` | `update` · `duplicate` · `delete` |  |  Default: `"update"`. |
| `newName` | string |  |  |
| `enabled` | boolean |  |  |
| `solo` | boolean |  |  |
| `locked` | boolean |  |  |
| `threeDLayer` | boolean |  |  |
| `motionBlur` | boolean |  |  |
| `inPoint` | number |  |  |
| `outPoint` | number |  |  |
| `startTime` | number |  |  |
| `stretch` | number |  |  |
| `parentLayerIndex` | integer |  | 1-based parent layer index, or 0 to unparent. |
| `position` | number[] |  |  |
| `scale` | number[] |  |  |
| `rotation` | number |  |  |
| `opacity` | number |  |  |
| `anchorPoint` | number[] |  |  |
| `blendMode` | string |  | Blending mode in camelCase: normal, multiply, screen, overlay, softLight, hardLight, add, colorDodge, colorBurn, darken, lighten, difference, exclusion, hue, saturation, color, luminosity, linearLight, vividLight, pinLight, hardMix, linearBurn, darkerColor, lighterColor, subtract, divide... |
| `adjustmentLayer` | boolean |  |  |
| `trackMatte` | object |  | Use another layer as track matte (AE 2023+ any layer; older versions use the layer directly above). |

## `ae_get_property_tree`

Universal Property Navigator: Recursively inspect all PropertyGroups and Properties on an After Effects layer (Transform, Effects, Masks, Vector Contents, Text Animators, Camera/Light Options) returning exact matchNames and values.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerIndex` | integer |  |  |
| `layerName` | string |  |  |
| `rootPath` | string or integer[] |  | Optional starting property path (e.g. ['ADBE Effect Parade']). |
| `maxDepth` | integer |  |  Default: `3`. |

## `ae_set_property`

Set the static value of any property or deep sub-property (effect parameter, shape transform, mask feather, text property, 3D material) by its propertyPath.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerIndex` | integer |  |  |
| `layerName` | string |  |  |
| `propertyPath` | string or integer[] | yes | Path of matchNames, display names, or 1-based indices (e.g. ['ADBE Transform Group', 'ADBE Opacity'] or ['Position']). |
| `value` | any | yes | Value to set (number, [x,y], [r,g,b], boolean, etc.). |

## `ae_set_keyframes`

Add or replace multiple keyframes on any After Effects property with support for Linear, Hold, and Bezier (easeIn, easeOut, easeInOut) temporal interpolation.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerIndex` | integer |  |  |
| `layerName` | string |  |  |
| `propertyPath` | string or integer[] | yes | Property path (e.g. ['ADBE Transform Group', 'ADBE Position'] or ['Scale']). |
| `clearExisting` | boolean |  | Remove existing keyframes before adding. Default: `false`. |
| `keyframes` | object[] | yes |  |

## `ae_set_expression`

Apply, update, or disable an After Effects expression on any property and automatically validate `expressionError`.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `layerIndex` | integer |  |  |
| `layerName` | string |  |  |
| `propertyPath` | string or integer[] | yes |  |
| `expression` | string | yes | JavaScript expression (e.g. 'wiggle(3, 25)'). Pass empty string to remove. |
| `enabled` | boolean |  |  Default: `true`. |

## `ae_list_effects`

Search every effect installed in this After Effects (native and third-party) by name, matchName or category. Returns matchNames to use with ae_apply_effect. Display names follow the app's language; matchNames do not.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `search` | string |  | Words to look for, e.g. 'blur', 'glow', 'Sapphire'. Accents and case are ignored. |
| `category` | string |  | Filter by category, e.g. 'Blur & Sharpen', 'Distort', 'Generate'. |
| `includeInternal` | boolean |  | Include hidden effects that have no category. Default: `false`. |
| `limit` | integer |  |  Default: `200`. |
| `refresh` | boolean |  | Re-read the list from After Effects (after installing plugins). Default: `false`. |

## `ae_apply_effect`

Apply any installed effect (native or third-party) to a layer by matchName or display name and set its parameters. Returns every parameter of the new effect (name, matchName, value, range) and lists parameters it could not set. Animate parameters afterwards with ae_set_keyframes, propertyPath ['ADBE Effect Parade', '<effect name>', '<parameter>'].

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  | Composition name (defaults to the active composition). |
| `compIndex` | integer |  | 1-based project item index of the composition. |
| `layerIndex` | integer |  | 1-based layer index. |
| `layerName` | string |  | Layer name (when layerIndex is omitted). |
| `effectMatchNameOrName` | string | yes | Effect matchName (recommended, e.g. 'ADBE Gaussian Blur 2', 'ADBE Glo2') or display name. Find them with ae_list_effects. |
| `effectCustomName` | string |  | Name for this effect instance in Effect Controls. |
| `properties` | object |  | Parameter name or matchName → value, e.g. { 'Blurriness': 35 } or { 'ADBE Gaussian Blur 2-0001': 35 }. |

## `ae_manage_effect`

List, describe, enable/disable, rename, duplicate, reorder or remove effects already on an After Effects layer.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  | Composition name (defaults to the active composition). |
| `compIndex` | integer |  | 1-based project item index of the composition. |
| `layerIndex` | integer |  | 1-based layer index. |
| `layerName` | string |  | Layer name (when layerIndex is omitted). |
| `operation` | `list` · `describe` · `enable` · `disable` · `rename` · `duplicate` · `move` · `remove` |  |  Default: `"list"`. |
| `effectIndex` | integer |  | 1-based position in Effect Controls. |
| `effectName` | string |  | Effect instance name or matchName (when effectIndex is omitted). |
| `newName` | string |  | For rename / duplicate. |
| `newIndex` | integer |  | For move: new 1-based position. |
| `includeParameters` | boolean |  | For list: include every parameter value. Default: `false`. |

## `ae_list_presets`

Find After Effects animation presets (.ffx): the built-in Presets folder, every 'User Presets' folder and any extra folders.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `search` | string |  | Words to look for in the preset name or category, e.g. 'typewriter', 'fade'. |
| `folders` | string[] |  | Extra absolute folders to scan for .ffx files. |
| `limit` | integer |  |  Default: `200`. |

## `ae_export_mogrt`

Turn a comp into a Motion Graphics template for Premiere: expose properties in Essential Graphics (text layers' Source Text by default; also colours, sliders, checkboxes) under friendly names, and export the .mogrt. Save the project first. Place it in Premiere with pr_insert_mogrt and fill it by those names.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `outputPath` | string | yes | Absolute path of the .mogrt to write. |
| `templateName` | string |  |  |
| `allowLocalFonts` | boolean |  | Export even with fonts not from Adobe Fonts (After Effects asks for an OK click). |
| `properties` | object[] | yes |  |

## `ae_apply_preset`

Apply an animation preset (.ffx) to one layer. Use the full path from ae_list_presets (or an exact preset name). Presets key from the current time: pass time (seconds) to start the animation there. Returns the effects, text animators and keyframed properties the preset added.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  | Composition name (defaults to the active composition). |
| `compIndex` | integer |  | 1-based project item index of the composition. |
| `layerIndex` | integer |  | 1-based layer index. |
| `layerName` | string |  | Layer name (when layerIndex is omitted). |
| `time` | number |  | Start time in seconds (moves the time indicator first). |
| `presetPath` | string |  | Absolute path to the .ffx file. |
| `presetName` | string |  | Exact preset name, searched in the preset folders when presetPath is omitted. |
| `folders` | string[] |  | Extra folders to search for presetName. |

## `ae_add_text_animator`

Add a text animator to a text layer: animated properties (position, scale, rotation, opacity, tracking, blur, colors), a range selector (start/end/offset, based on characters/words/lines, shape, ease high/low, random order) and an optional keyframed reveal of the selector. Typical reveal: properties {opacity: 0, position: [0, 40]}, animate offset from 0 to 100.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  | Composition name (defaults to the active composition). |
| `compIndex` | integer |  | 1-based project item index of the composition. |
| `layerIndex` | integer |  | 1-based layer index. |
| `layerName` | string |  | Layer name (when layerIndex is omitted). |
| `name` | string |  | Animator name. |
| `properties` | object | yes | Values the selected characters move to (the animator's target state). |
| `selector` | object |  |  |
| `animate` | object |  | Keyframes the selector so the effect sweeps across the text. |

## `ae_add_mask`

Add a mask to a layer: rectangle, ellipse or a custom path (layer coordinates, origin at the layer's top-left), with mode, feather, expansion, opacity and inversion.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  | Composition name (defaults to the active composition). |
| `compIndex` | integer |  | 1-based project item index of the composition. |
| `layerIndex` | integer |  | 1-based layer index. |
| `layerName` | string |  | Layer name (when layerIndex is omitted). |
| `shape` | `rectangle` · `ellipse` · `path` |  |  Default: `"rectangle"`. |
| `rect` | number[] |  | [left, top, width, height] in layer pixels; defaults to the whole layer. |
| `vertices` | number[][] |  | For shape 'path': list of [x, y] points. |
| `inTangents` | number[][] |  |  |
| `outTangents` | number[][] |  |  |
| `closed` | boolean |  |  Default: `true`. |
| `mode` | `none` · `add` · `subtract` · `intersect` · `lighten` · `darken` · `difference` |  |  Default: `"add"`. |
| `feather` | number or number[] |  |  |
| `expansion` | number |  |  |
| `opacity` | number |  |  |
| `inverted` | boolean |  |  |
| `name` | string |  |  |

## `ae_render_queue`

Add a composition to the After Effects Render Queue, configure templates and output path, and optionally start rendering or send to Adobe Media Encoder.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  |
| `compIndex` | integer |  |  |
| `outputPath` | string |  | Absolute path for rendered output file (required unless listTemplates). |
| `renderSettingsTemplate` | string |  |  |
| `outputModuleTemplate` | string |  |  |
| `listTemplates` | boolean |  | Only list the render settings and output module template names (cached per After Effects version; refreshTemplates: true re-reads them). Leaves the project as clean as it was. |
| `refreshTemplates` | boolean |  |  |
| `queueInAME` | boolean |  | Queue in Adobe Media Encoder instead of blocking AE UI. Default: `false`. |
| `startRenderImmediately` | boolean |  |  Default: `false`. |
| `overwrite` | boolean |  | An existing file at the output path is replaced (default). false: refuse with OUTPUT_EXISTS. Either way After Effects never stops on its 'Overwrite?' dialog. Default: `true`. |
| `engine` | `auto` · `app` · `aerender` |  | Who renders. auto (default): aerender, a separate After Effects process, when the project is saved with no unsaved changes, so the app stays usable during the render; otherwise inside the app. app: always inside the app (blocks it). aerender: only aerender (error if the project has unsaved changes). Default: `"auto"`. |

## `ae_execute_menu_command`

Execute any After Effects menu command by its menu string (resolved via `app.findMenuCommandId`) or numeric command ID.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `commandName` | string |  | Exact menu command title (e.g. 'Easy Ease', 'Time-Reverse Keyframes', 'Purge All Memory and Disk Cache...'). |
| `commandId` | integer |  | Numeric command ID if already known. |

## `ae_execute_extendscript`

After Effects ExtendScript escape hatch: execute arbitrary ExtendScript (.jsx) code inside After Effects wrapped in an automatic Undo Group (`app.beginUndoGroup` / `app.endUndoGroup`), with dialogs suppressed, and JSON serializer. Do not write app.beginUndoGroup/endUndoGroup yourself (the MCP already groups the script; if you do, they are tracked and closed for you, never left unbalanced). Keep scripts short (one comp per call). Do not call app.project.save() here: save with ae_manage_project (operation 'save') in its own call — a script that edited several comps and then saved froze After Effects on 13/11/2026 while Premiere held the project by Dynamic Link.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `code` | string | yes | ExtendScript (ES3) code to evaluate in After Effects. Has full access to `app`, `app.project`, `CompItem`, `RenderQueue`, etc. |
| `undoGroupName` | string |  |  Default: `"MCP Custom ExtendScript"`. |

## `ae_build_graphics_templates`

Builds the base Motion Graphics templates used by pr_plan_graphics — counter (counts up to the number), list (title + up to 4 items), choice (split screen with 'OU'), quote, name (lower third) and call to action (pill) — for 16:9 and 9:16, and exports them as .mogrt. Each has editable texts, an accent colour, position sliders (% of the frame) and a size slider in % (vertical is already 35% bigger, since a phone shows it small), and keeps its in/out animation when the clip gets longer in Premiere. Needs After Effects open with an empty or saved project (it creates a new project and saves it next to the templates). Use the brand's Adobe Fonts font so the export does not stop on a font dialog.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `types` | `counter` · `list` · `choice` · `quote` · `name` · `cta`[] |  | Default: all six. |
| `orientations` | `horizontal` · `vertical`[] |  |  Default: `["horizontal","vertical"]`. |
| `outputDir` | string |  | Default: the built-in templates folder that pr_plan_graphics reads. |
| `font` | string |  | PostScript name for the texts (Adobe Fonts). Default: `"Montserrat-SemiBold"`. |
| `fontBold` | string |  | PostScript name for titles and numbers (default: font). |
| `accent` | string |  |  Default: `"#FFC107"`. |
| `text` | string |  |  Default: `"#FFFFFF"`. |
| `plate` | string |  |  Default: `"#111111"`. |
| `allowLocalFonts` | boolean |  |  Default: `false`. |

## `ae_inspect_model`

Reads a 3D model (.glb, .gltf or .fbx) without After Effects: meshes, triangles or polygons, vertices, materials, textures (with pixel size for glTF; embedded or linked and found for FBX), animations, skinning and size, plus warnings for what will make it heavy or wrong in After Effects (too many triangles, huge textures, several animations, centimetre units, missing texture files, no textures). FBX also gives unitScaleFactor and metresPerUnit, which ae_scene_3d uses to size the model. Run it before ae_scene_3d.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string | yes | Path to the .glb, .gltf or .fbx. |
| `maxTriangles` | integer |  |  Default: `500000`. |
| `maxTextureSide` | integer |  |  Default: `4096`. |

## `ae_scene_3d`

3D scenes with After Effects' Advanced 3D renderer (24+; built for 27). operation 'setup': renderer on, imports a model (.glb/.gltf/.fbx/.obj) sized by modelHeight and resting on the floor, an environment light lit by a 360 image (equirectangular photo or HDRI), a floor that receives shadows, a key spot light with shadows and a camera. 'mesh': a parametric mesh (cubo, esfera, plano, toro, cone, cilindro) with dimensions, bevel and material. 'material': PBR preset or values on a parametric mesh (a model's own materials are read-only to scripts). 'lighting': light preset (estudio = 3 points, contraluz, janela) aimed at targetLayer. 'camera': rig (orbita = turntable around targetLayer, or an eased arc with degrees/startDegrees and push to come closer; dolly, grua, paralaxe) over 'seconds'; cameras and lights aim at a model's visual centre. 'animate': product motion on a model or mesh (girar, mostrar-rotulo, entrada, flutuar; they combine). 'c4d': imports a Cinema 4D scene (.c4d) as a Cineware layer and reports the installed Cinema 4D versions (After Effects 27 links only to Cinema 4D 2026). Never switch a comp with meshes to Classic 3D: that crashed After Effects 27.0.1. Check frames with ae_render_queue on a short work area (heavy 3D comps can time out ae_get_comp_frame_preview); for a camera move, ae_audit_camera.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `setup` · `mesh` · `material` · `lighting` · `camera` · `animate` · `c4d` | yes |  |
| `compName` | string |  | Composition (default: active). setup + newComp creates it with this name. |
| `newComp` | boolean |  |  Default: `false`. |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `duration` | number |  |  |
| `frameRate` | number |  |  |
| `modelPath` | string |  | setup: model file to import. Run ae_inspect_model on it first. |
| `modelScale` | number |  | setup: model scale in %. modelHeight is easier. |
| `modelHeight` | number |  | setup: height of the model on screen at the floor, in px, or a fraction of the frame height when 1 or less (0.4 = 40%). |
| `modelUnit` | number |  | setup: metres per model unit. Read from the file for glTF (1) and FBX (UnitScaleFactor / 100); give it for OBJ. |
| `onFloor` | boolean |  | setup: rest the bottom of the model on the floor, centred. Default: `true`. |
| `envImagePath` | string |  | setup: 360 image (equirectangular) that lights the scene and shows in reflections. |
| `envIntensity` | number |  |  |
| `environment` | boolean |  |  Default: `true`. |
| `floor` | boolean |  |  Default: `true`. |
| `floorColor` | string |  |  |
| `background` | string |  | setup: comp background colour, #RRGGBB (default: the floor colour, so the floor edge melts into it). |
| `floorY` | number |  | setup: floor height in comp pixels (default 15% below centre). |
| `floorSize` | number |  |  |
| `keyLight` | boolean |  |  Default: `true`. |
| `camera` | boolean |  |  Default: `true`. |
| `meshType` | `cubo` · `esfera` · `plano` · `toro` · `cone` · `cilindro` |  |  |
| `name` | string |  |  |
| `dimensions` | object |  | mesh: e.g. {width, height, depth} or {radius, sides}, {ringRadius, pipeRadius}. |
| `bevel` | number |  | mesh: rounded edge radius (cubo, cilindro). |
| `position` | number[] |  |  |
| `orientation` | number[] |  |  |
| `material` | object |  | PBR material of a parametric mesh. A preset sets roughness/metallic/opacity; explicit values win. |
| `layerName` | string |  | material: the mesh layer; animate: the model or mesh layer. |
| `preset` | `estudio` · `contraluz` · `janela` |  |  |
| `targetLayer` | string |  | lighting/camera: layer to aim at (default: comp centre). |
| `rig` | `orbita` · `dolly` · `grua` · `paralaxe` |  |  |
| `seconds` | number |  |  |
| `distance` | number |  |  |
| `degrees` | number |  | orbita: total turn (default 360; under 360 the arc is eased). |
| `startDegrees` | number |  | orbita: angle at the start (e.g. -25 with degrees 50 swings from left to right of the front). |
| `push` | number |  | orbita: also come closer while orbiting (0.2 = 20% closer at the end). |
| `motions` | `girar` · `mostrar-rotulo` · `entrada` · `flutuar`[] |  | animate: girar = full turns; mostrar-rotulo = starts turned away and swings the label front to the camera; entrada = drops in and settles; flutuar = gentle float and sway (expression). |
| `turns` | number |  | animate girar: number of turns over 'seconds'. |
| `layerIndex` | integer |  |  |
| `c4dPath` | string |  | c4d: the Cinema 4D scene file (.c4d) to bring in as a Cineware layer. |

## `ae_product_label`

Puts a printed label on a round product model (can, bottle, jar, tube) for After Effects: reads the FBX, finds the body (the tallest mesh) and its straight wall, wraps the label image around it (the middle of the image faces the camera) and writes a new .glb in metres with the label and a metal finish for the rest. After Effects 27.0 cannot change an imported model's materials by script, so the label goes into the file. Returns the aspect the label art needs (circumference / wall height) and warns when the image is stretched. Then ae_scene_3d setup with modelPath = outPath. Tested live on After Effects 27.0.1 with a real soda can FBX.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `modelPath` | string | yes | Binary .fbx of the product. |
| `labelPath` | string | yes | Label art, PNG or JPEG, as wide as the circumference (the answer gives labelAspect; 4096 px wide is plenty). |
| `outPath` | string |  | Where to write the .glb (default: next to the model, <name>_rotulo.glb). |
| `meshName` | string |  | Mesh that gets the label (default: the tallest). |
| `band` | number[] |  | Label band as fractions of the body height from the bottom, e.g. [0.12, 0.86] (default: the straight wall). |
| `front` | `+z` · `-z` · `+x` · `-x` |  |  Default: `"+z"`. |
| `mirror` | boolean |  | Flip the wrap when the text reads mirrored. Default: `false`. |
| `labelMetallic` | number |  |  Default: `0.35`. |
| `labelRoughness` | number |  |  Default: `0.32`. |
| `metalColor` | string |  | Colour of the unlabelled metal, #RRGGBB (default aluminium #C8CBD1). |

## `ae_parallax_scene`

2.5D parallax from photos in After Effects: each image becomes a plane at its own depth in front of one camera (a landscape or sky far back, a cut-out person or product in front), scaled so it looks framed from the first frame and never shows an edge during the move; text planes go in between (e.g. a title that crosses behind the person) with a letter reveal. Camera moves: empurrar (push in), lateral, empurrar-lateral (default), subir, afastar, orbita (short arc), parada. Optional depth of field on a focus plane. A new comp uses Classic 3D (fast for image planes). Use photos: a landscape or scene photo (ps_recipe_parallax_planes splits sky, ground and person into planes for more depth) and a cut-out from ps_recipe_remove_background. Warns when a photo is enlarged past its pixels.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `compName` | string |  |  Default: `"Paralaxe"`. |
| `newComp` | boolean |  |  Default: `true`. |
| `width` | integer |  |  Default: `1920`. |
| `height` | integer |  |  Default: `1080`. |
| `duration` | number |  |  Default: `8`. |
| `frameRate` | number |  |  Default: `30`. |
| `planes` | object[] | yes | Back to front order is not needed: depth decides. |
| `texts` | object[] |  |  |
| `move` | `empurrar` · `lateral` · `empurrar-lateral` · `subir` · `afastar` · `orbita` · `parada` |  |  Default: `"empurrar-lateral"`. |
| `amount` | number |  | Strength of the move (0.5 = gentle, 1 = strong). Default: `0.5`. |
| `focus` | string |  | Plane or text name to keep sharp: turns on depth of field. |
| `blur` | number |  | Depth of field strength (default 0.5). |
| `renderer` | `classico` · `avancado` |  |  Default: `"classico"`. |
| `kitPath` | string |  | kit-de-marca.json or 'estilo:<id>': title font and text colour. |
