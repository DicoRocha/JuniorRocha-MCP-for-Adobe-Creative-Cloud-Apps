# Known issues and open items

Last reviewed on 19 December 2026, version 1.18.0. Items are grouped by where they show up.

## Not available through the server

| App | Feature | Reason |
|---|---|---|
| Illustrator | Opacity masks | No scripting access in Illustrator 31 |
| Illustrator | Arrowheads on strokes | No scripting access |
| Illustrator | Variable width profiles on strokes (`strokeWidthProfile`) | The property exists but rejects every value ("Illegal Argument", 25/11/2026); draw the tapered outline as a shape |
| Illustrator | The app's own Remove Background | No scripting access; `ai_recipe_pop_out` has Photoshop cut the photo out first |
| Photoshop | Pattern overlay layer style, Blur Gallery (iris blur) | Not implemented |
| Photoshop | Several copies of the same layer style on one layer | Applying a style of a type replaces the copies of that type; other types are kept |
| Premiere Pro | Adjustment layers, freeze frame | Not exposed by the scripting interfaces in use |
| Premiere Pro | Work area | Premiere Pro 27 ignores the setter; the tool reports `NOT_APPLIED` |
| Premiere Pro | Creating and styling native caption tracks, writing text into a `.mogrt` through UXP | Not exposed; captions are added as editable graphics instead |
| Premiere Pro | Enhance Audio, Enhance Speech and splitting a clip into dialogue, music and ambience (27.0) | No API in UXP (changelog up to 27.0) or ExtendScript/QE, and not in either list of audio effects (checked live on 27.0.1, 18/12/2026). The scriptable effects DeNoise, DeReverb, Adaptive Noise Reduction and Vocal Enhancer are available; Enhance Audio itself is a click for the person |
| All | Features that spend generative credits | Photoshop only so far, behind the AI features setting (checkbox *IA que gasta créditos* or `JRADB_MCP_AI=credits`; default off): `ps_generative` (Fill, Remove, Expand, Generate Image) and the Remove tool in `ps_recipe_background_blur_clean`; each call needs the person's consent (`confirmCredits` / `allowGenerativeCredits`). Illustrator Text to Vector, Lightroom and Premiere generative features are not built in |

## Phase 1 (1.18.0), status

| Item | Status |
|---|---|
| Tool annotations on all 306 tools | Unit tests |
| `jradb_history` | Tested live on Illustrator 31.1 (undo and redo across separate calls), After Effects 27.0.1 (undo 16, redo 2035) and Photoshop 28 (list, undo 3, redo, revertTo by name and by index), 18/12/2026. In Photoshop one step is one history state, and one MCP command can leave 2 or 3 states (a shape leaves "New Color Fill Layer" + "Name Change"). InDesign: the list works (one step per MCP command) and undo works since this version was installed (tested 19/12/2026: a text frame removed by one undo, the step moved to redo). Illustrator and After Effects have no readable history list; `revertTo` is Photoshop only |
| Unsaved-changes guard when closing (Illustrator, InDesign) | Tested live on Illustrator 31.1 and InDesign 22.0.1, 18/12/2026 |
| Exports still overwrite an existing file by default | Kept on purpose so existing workflows do not break; exports are annotated as destructive. An opt-in `overwrite: false` is a candidate |
| Style families (`estilos.json`) | All 24 fonts confirmed installed on the reference Windows machine via Illustrator, 18/12/2026; contrast checked by unit tests |
| Prompt shortcuts | Unit tests; how a client shows them (slash menu or prompt list) depends on the client |

## Phases 2 to 4 (1.18.0), status

| Item | Status |
|---|---|
| Photoshop recipes (poster, sticker, product scene, marketplace cards, before/after, ID photo, batch watermark and mockup, app screens) | Tested live on Photoshop 28.1 with real photos and AI generations, 18/12/2026. What only real photos showed is fixed: half-body cuts in posters, scene crop, chin line with a beard (the ID photo is now two calls with a check picture), text size at 300 ppi, 30 MP stickers, white watermark on light corners |
| `ps_image_stack` (median) | Tested live 19/12/2026 with 14 hand-held shots of a building with a passing motorbike and pedestrians: all moving things gone. Auto-align grows the canvas and left transparent and ghosted edges; the result is now cropped to the area every shot covers (`cropEdges`, default true; 1741 x 1141 became 1464 x 1007 from 1600 x 1071 shots) |
| Remove Background alert | On a picture that is not a photo, Photoshop shows an alert and the call waits for a click. Use real photos, or `cutout: false` |
| `ps_install_font` | Tested live on Windows 19/12/2026 with an OFL font (Abril Fatface): per-user Fonts folder + HKCU registry, visible in Photoshop at once without a restart |
| `ae_build_graphics_templates` and the caption templates | Built and exported live on After Effects 27.0.1. Children parented to a null whose Scale comes from an expression got 1/scale; scale is now reset after parenting |
| Slider ranges in `.mogrt` | Premiere clamps a template slider to the After Effects UI range (0 to 100 by default) and scripts cannot change it. The server rewrites `capPropMin`/`capPropMax` in the template's `definition.json` after export (`range` in `ae_export_mogrt`; Tamanho is 0 to 300). Accepted by Premiere 27.0.1, 18/12/2026 |
| `pr_plan_graphics`, `pr_captions_as_mogrt` | Tested live with the author's own vertical videos (Premiere 27.0.1). Captions got Shadow and Outline sliders after a printed shirt made them unreadable |
| `pr_clean_audio` | Chain DeNoise + DeReverb + Vocal Enhancer applied live. Enhance Speech itself has no API (see above) |
| `pr_manage_markers` | Many markers and beat markers (every N beats) tested live; removeAll tested |
| `pr_cut_from_script` | Plan and assembly tested live from three real takes, 18/12/2026: 9 of 11 lines placed back to back with no gaps. A line said with many improvised words in between is reported as missing with `closest`, never stitched from fragments |
| `pr_plan_shorts` | Unit tests on real transcripts |
| `pr_podcast_switch` | Razor and on/off switching tested live (Premiere 27.0.1, 18/12/2026) with two real takes as cameras and two mic files made from their speech, with 10% bleed: cuts within 0.2 s of each change of speaker. Real two-mic podcast footage is still to try |
| `media_transcribe` and the ffmpeg tools in the installed `.mcpb` | Up to 1.17 the package left out the optional speech engine (`sherpa-onnx-node`) and `ffmpeg-static`, so the installed extension answered `TRANSCRIBER_NOT_INSTALLED` / `FFMPEG_NOT_FOUND`. `package-mcpb` now copies both from the build folder's `node_modules` (this platform's binaries only, about +30 MB); tested by unpacking the package and transcribing a 20 s clip of the author in Portuguese. The Whisper model still downloads on first use. A Windows build carries only Windows binaries |

## Phase 5, 3D in After Effects 2027 (1.18.0), status

| Item | Status |
|---|---|
| Renderer names | "ADBE Advanced 3d" is the **Classic 3D** renderer (an old name); Advanced 3D is "ADBE Calder" and Cinema 4D is "ADBE Ernst". Setting "ADBE Advanced 3d" on a comp that held parametric meshes crashed After Effects 27.0.1 ("Set Artisan Task: 3D classico"). `ae_scene_3d` only switches to "ADBE Calder" |
| `ae_scene_3d` setup, mesh, lighting, camera | Tested live on After Effects 27.0.1, 18/12/2026: glTF product (WaterBottle) with a 360 environment light made in Magnific, floor, studio lights and an orbit camera; shadows and reflections render. Sphere and bevelled cube with material presets |
| Material opacity on meshes | The parametric material's Opacity is hidden to scripts; the tool sets the layer Opacity instead and says so |
| Materials of imported models | Read-only to scripts (`ADBE3D Material Parade`); change them in After Effects or in the model file |
| Animation choice of a model with several clips | Not scriptable (the property has no value); Time Remapping exists. `ae_inspect_model` warns before import |
| Environment light | Position and "Casts Shadows" are hidden until it has a source layer; the source is set with `lightSource` |
| Frame previews of Advanced 3D comps | `ae_get_comp_frame_preview` can time out (30 s) on a heavy comp; render a short work area with `ae_render_queue` |
| Cinema 4D link | After Effects 27.0 Cineware links only to Cinema 4D 2026 (Adobe, November 2026) |
| `.c4d` import (`ae_scene_3d { operation: "c4d" }`) | Not tested live: no .c4d file on the test machine. The tool warns when Cinema 4D 2026 is missing or no Cineware effect is added |
| Translucent bevelled mesh | A bevelled cube at layer opacity 55 with an environment light kept After Effects 27.0.1 busy for over 30 minutes on a short render. Keep glass meshes opaque while blocking, and preview one frame first |

## Phases 6 and 7 (1.18.0), status

| Item | Status |
|---|---|
| `id_preflight` layout checks (margins, partial bleed, grid, overlap, text over image, contrast) | Tested live in InDesign, 18/12/2026; page numbers in the margin are not flagged. Turn off with `layoutChecks: false` |
| `id_recipe_brand_guidelines` | Tested live with a real brand kit and logos, 18/12/2026; the result preflights with no issues |
| `id_recipe_presentation` (suico, revista) | Tested live with real portrait photos, 18/12/2026; portrait photos keep the top of the frame |
| `lr_apply_look` with `estilo` or `produto` | Tested live on Lightroom Classic 19/12/2026 (editorial-quente on a portrait, vidro-cosmetico on a product photo): snapshot first, settings read back, export shows the change. Both looks are gentle at intensity 1 (portrait mean R +3, B -6); use 1.3 to 1.5 for a visible style |
| `jradb_explore` and the `/comece-aqui` prompt | Unit tests; read-only, no app needed |

## Phase 8: FBX, product label, photo parallax and layout reference (1.18.0), status

| Item | Status |
|---|---|
| FBX import | `ae_inspect_model` reads binary FBX (units, axis, meshes, materials, textures). After Effects 27.0.1 imports FBX with `importFile` (FBX came in the 25.2 beta). Tested live with a can model, 19/12/2026 |
| Model scale | On a 3D model layer `sourceRectAtTime` gives the model box in model units x about 512; the unit is per format (glTF and GLB metres, FBX `UnitScaleFactor` / 100, OBJ unknown). `ae_scene_3d` setup sizes the model with `modelHeight` and stands it on the floor |
| Materials of imported models | Still read-only on 27.0.1; the scripting API to assign materials (`isMaterialSource`, `setMaterialOverride`) is only in the 27.1 beta. A label is therefore baked into a GLB with `ae_product_label` |
| `ae_product_label` | Tested live: a 4096 x 1983 brand label on the can, readable from the front; the seam faces away (`front: "+z"`). Glass or bevelled translucent meshes are still the slow case; the opaque labelled can rendered 8 s of video in 8 s |
| Frame previews with an empty sky | `saveFrameToPng` keeps the empty background transparent (it looks white); `ae_scene_3d` setup adds a locked studio backdrop solid at the bottom |
| `ae_parallax_scene` | Tested live with a Magnific landscape split into sky and ground and a cut-out portrait: the title crosses behind the person, the signature stays on screen with `fixo`, rendered to H.264 in 18 s. Frame previews (`saveFrameToPng`) do not show the depth of field; the render does |
| `ps_recipe_parallax_planes` | Tested live on Photoshop 28.1. Content-Aware Fill could not grow the sky under the skyline (it filled it with trees, or refused with "not enough source pixels"); the sky is extended with stacked blurred copies instead |
| `id_analyze_reference` | Tested live, also through the installed build (19/12/2026), on InDesign 2027 (22.0.1) with two Adobe Stock templates (a 16-page magazine and a 40-page annual report): grid, type survey, colours, rhythm, JPG previews, kit file and style import |
| `id_preflight` on real templates | Fixed after the live test: stacking order with several layers (page.allPageItems is not front to back), groups and parent-page items behind text, tinted placeholder frames, and one line per page for off-grid frames and text over pictures (142 findings became 42) |
| Classic 3D switch crash | Community threads also tie "Set Artisan Task" crashes to GPU drivers (NVIDIA Studio driver advised). The tools never switch a comp that holds meshes |

## AI features (1.18.0)

| Tool | Status |
|---|---|
| `ps_content_aware_fill` | Tested live, Photoshop 28.1 (Windows), 18/12/2026 |
| `ps_sky_replacement` | Tested live with the built-in preset and with a sky image file, Photoshop 28.1, 18/12/2026. Only the built-in preset BlueSky001 is named; other presets need `presetId` + `presetName` |
| `ps_generative` | Tested live 19/12/2026 on Photoshop 28.1 with the person's consent, on a copy of a product photo: remove (a mug, clean), fill (a dish with an orange slice), expand (300 px to the right, seamless) and generate in an area all worked, one layer each. The first call of the session took 3 minutes (Firefly warming up); the next ones 10 to 25 s |

## After Effects connection and file operations (1.17.0)

| Symptom | What changed | Still open |
|---|---|---|
| Link flapping every 2.5 s, open/save losing their answer | The hub keeps the working panel connection; a second copy of the panel (visible panel + background copy) is told to wait (code 4009). A command whose connection drops fails after 15 s (`BRIDGE_DISCONNECTED`) instead of its whole timeout, and a late answer is accepted on the panel's new connection | Panels older than CEP 1.4.29 keep retrying every 2.5 s (harmless, logged); reinstall the bridges |
| Save, open, import hanging in After Effects 27 | `ae_manage_project` open/save/import/new and the new `ae_run_script_file` run as `app.scheduleTask` 3 s later; the panel waits for the result file | With the Home screen open the task does not start (`SCHEDULED_TASK_TIMEOUT`): close the Home screen |
| A build ran in an empty Untitled project | `jradb_launch_app` with an `.aep` opens it when After Effects is already running; `ae_run_script_file` refuses an unsaved project (`NO_PROJECT`); open checks the active project afterwards (`OPEN_FAILED`) | Other creating tools do not check the project |
| Render job lost while aerender ran | Jobs are written to `logs/jobs`; after a server restart `media_job_status` follows them by the render's own signs (aerender's pid, a running aerender/AfterFX.com, recent writes to the `<name><guid>.m4v/.aac` temporary files), never by the pid alone: on Windows aerender.exe hands the render to another process (1.17.1). A "lost" verdict is not stored, so an output that appears later turns the job done. `waitSeconds` waits up to 50 s | Progress lines are shown only while the log is still being written |
| Listing render templates left the project dirty | `ae_render_queue { listTemplates: true }` (cached; a clean saved project is saved again) | — |
| `SKILLS_REQUIRED` after a server restart mid-job | The gate state is kept per MCP client for the idle window; the message names the skills to reload | — |
| Captions joining two sentences | `ae_word_captions` breaks at the transcript's punctuation (`breakOnPunctuation`) and hides it on screen (`stripPunctuation`); `replace` only changes the shown text | — |

## Illustrator production tools (1.16.0)

| Tool | Limit |
|---|---|
| `ai_preflight` | Bleed and the document colour profile cannot be read by script. Text overflow is detected for area text and text on a path. Missing fonts are not detected (Illustrator substitutes them silently); the fonts used are listed |
| `ai_find_objects` / `ai_modify_matching` by `fillColor` | A text frame with mixed colours answers with the colour of its whole range (its first character) |
| `ai_cleanup_path` | Our own simplification (Illustrator's Simplify has no script access): anchors within `tolerance`, then smoothed handles. It cannot reduce a wobble larger than the tolerance |
| `ai_export_assets` PDF / EPS | Illustrator writes them with Save As, so the document is saved as .ai first and reopened afterwards (its undo history starts over). An unsaved document is refused |

## Target document (1.15.0)

Every Photoshop, Illustrator and InDesign command goes to a named document (`documentName`), so the person can
work in another file of the same app at the same time. Limits that remain:

| Where | Behaviour |
|---|---|
| Photoshop, Illustrator, InDesign | Most commands only run on the document in front (Photoshop Action Manager, Illustrator menu commands and selection, InDesign ruler origin). The target comes to front for the command and the previous document goes back to front afterwards: the person sees a short switch, and the app does not answer while a command runs |
| Same | With one document open, a command without `documentName` goes to that document; with several, it is refused (`DOCUMENT_REQUIRED`) |
| Raw scripts (`*_execute_extendscript`, `ps_execute_uxp_script`) | Refused with several documents open only when the code uses `activeDocument` without taking a document by name; the check reads the code, it cannot follow what the script does |
| After Effects, Lightroom Classic | One project / catalog at a time: nothing to target |
| Premiere Pro | Several projects can be open; commands go to the active project. `pr_expect_project` makes them refuse when another project is active |

## Found during the macOS validation, to check on Windows too

| Tool | Observation |
|---|---|
| `ps_save_document` | After saving, the document is named `x.psd`; the earlier `documentName` no longer finds it |
| `pr_scene_edit_detection` | Found one of two hard cuts at medium sensitivity |
| `pr_clip_speed` | On some clips cut out of a longer source Premiere applies less speed than asked (150 % for 200 %). The tool keeps the content, reports the speed applied and adds a warning |
| `ai_get_artboard_preview` | Once, with five apps working at the same time, the reply did not arrive (the PNG was written) and the call timed out after 70 s; not reproduced in three repeats, and the next command worked normally |
| `media_analyze_audio` | Reported 60 BPM for a 120 BPM pulse (half time); the onsets were right |
| Text creation in Photoshop and Illustrator | With the World-Ready text engine as the app preference, new point text is laid out to the left of the anchor. The tools do not force the composer or the alignment yet |
| Hub port | Fixed in the panels (31001 since 1.9.0; it was 3001, a port many development servers use). If another program holds it, no bridge connects |

## New and fixed in 1.11.0 – 1.13.0 (23 November 2026), to confirm live

| Tool | Was | Now |
|---|---|---|
| `ae_render_queue` | The render ran inside After Effects and blocked it for the whole render (one froze and had to be restarted) | `engine: "auto"` (default) renders a saved, clean project with **aerender**, a separate After Effects process, and returns `renderJobId`; unsaved changes keep the render in the app with `engineNote` |
| `jradb_code` background jobs | A step over 60 s "timed out", the script threw and the render queued after it never started | Inside a background job each app call may wait as long as the job has left |
| All panels | A long script made the app look frozen with no sign of work | The panel shows "Executando: … · N s" while a command runs |
| `pr_export_frame_or_sequence` (sequence) | `exportAsMediaDirect` failed with "Unknown Error" | Falls back to Media Encoder by itself and returns `renderJobId` |
| `media_normalize_loudness` (new) | Loudness was fixed with hand-made ffmpeg commands that mapped streams by index | Two-pass EBU R128 (default -14 LUFS, -1.5 dBTP), streams mapped by type, original kept |
| `media_zone_report` (new) | — | Zone System report on L* (zones, clipping, key, midtone cast, zone map PNG) |
| `ps_organize_layers`, `ai_organize_objects`, `id_organize_objects` (new) | Files came out as flat stacks of layers | Groups by meaning (text on a shape, icon + text, lists, rows of buttons), plan first, stacking-safe; `ps_audit_document` warns `UNGROUPED_RELATED` |
| `pr_duplicate_sequence` (new) | Copies were made with scripts | Duplicates, renames, moves to a bin and activates |
| `media_build_captions` | Names were fixed by hand each time | `kitPath`: the kit's `termos`, `glossario` and client name fix the spelling |
| `ae_create_shape_layer` | The stroke was added under the fill (half its width hidden); trimming a filled outline trimmed the fill too | Stroke above the fill by default (`paintOrder`), stroke opacity and blend modes per paint, `trimTarget: "stroke"` draws on only the outline in the same layer; `ae_audit_motion` warns `SPLIT_FILL_STROKE` for a fill layer + outline layer of the same shape (blend-mode indices to confirm live) |
| `jradb_get_status`, panels | No word about new versions | A newer GitHub release is reported once a day at most, silent offline, never installed automatically (`JRADB_MCP_UPDATE_CHECK=off`) |

| Photoshop without a brush (new) | Dodge & burn and skin needed brush work the MCP cannot do | `ps_luminosity_masks`, `ps_recipe_zone_dodge_burn`, `ps_recipe_frequency_separation` (light, skin-tone mask), `ps_recipe_film_grain` (to confirm live: curves descriptor, Color Range skin tones) |
| Lightroom (new) | Old presets (process 2010, .lrtemplate) applied as they were, too strong on today's files | `lr_read_legacy_preset` translates and scales them (snapshot first); `lr_find_photos` returns `iso` for noise reduction by ISO (to confirm live: tone curve arrays through applyDevelopSettings) |
| Premiere (new) | Cuts clicked without audio fades; jump cuts in talking heads; looks typed by hand | `pr_apply_cut_plan` adds 2-frame Constant Power fades (`audioFadeFrames`) and `punchIn`; `pr_color` takes `look` + `intensity`; `pr_audit_timeline` lists `AUDIO_PEAKS` moments with `renderPath` (fades apply to every cut of that audio track) |
| Organisation (1.13) | Recipes made flat files; After Effects and Premiere projects stayed loose | `ps_recipe_social_set` and the InDesign recipes group by meaning (cards included); `ae_organize_project` (folders, labels, names) and `pr_organize_project` (bins) |
| Looks (1.13) | The reference looks existed only as Lightroom ranges | `lr_apply_look`, `ps_recipe_look` (adjustment layers, group opacity = intensity) and the same names in `pr_color` |
| Skills gate (1.13) | One lookup opened every tool for the rest of the session | A move to an app no looked-up skill covers, or 60 idle minutes, asks for a new lookup |
| PSD master (1.13.4) | Edited images went into other apps as PNG/JPG exports, so a later fix in Photoshop did not reach them | Placing/importing tools use the same-name PSD when it exists (`JRADB_MCP_PREFER_PSD=off`); `ai_recipe_pop_out` writes `<photo>_recorte.psd` and links it (embed only on request, PSD layers flattened) (to confirm live: Illustrator and Premiere with a layered PSD) |

Still open: `ae_manage_project` save that took ~70 s once and reconnected the panel (not reproduced yet).

## Fixed in 1.10.0 (21 November 2026), to confirm live

| Tool | Was | Now |
|---|---|---|
| `ae_render_queue` | An existing output file opened "already exists. Overwrite?" and After Effects stopped until someone clicked | The file is removed before the render starts (`overwrite: false` refuses with `OUTPUT_EXISTS`); a long render is followed as a job |
| Any After Effects command that fails | Undo reverted only the last part when the command had imported footage, leaving a half-built comp; a second run then found two comps with the same name | Items created by the failed command are removed and listed in `leftoversRemoved` |
| `ps_recipe_remove_background`, `ps_recipe_pop_out`, `ps_recipe_product_shot` with `closeAfter` | The file was written but the tool answered "No active document" | The preview comes from the written file, or from the named document |
| All creating or changing tools | Could run without the craft skills | Blocked with `SKILLS_REQUIRED` until skills were looked up (`JRADB_MCP_SKILLS_GATE`) |

## Platform

- **Windows** is the main tested platform.
- **macOS** was validated once; see [`MACOS.md`](MACOS.md) for what was and was not covered.
- The CEP panel package is a plain `.zip` unless Adobe's `ZXPSignCmd` is available when packaging; an unsigned
  `.zxp` is refused by extension installers. `SETUP` installs the panel by copying the folder, so no `.zxp` is
  needed for a normal install.
