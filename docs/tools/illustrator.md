# Illustrator

Shapes, paths, pathfinder, gradients, live effects, swatches, artboards and export.

[← All tools](README.md)

| Tool | What it does |
|---|---|
| [`ai_organize_objects`](#ai_organize_objects) | Organise an Illustrator document (each layer) in groups by meaning: text on a shape becomes a label group, an icon with its text (and the lines under it) an item group,… |
| [`ai_get_document_info`](#ai_get_document_info) | Retrieve active Adobe Illustrator document metadata, dimensions, color space, artboards, layers, and page item counts. |
| [`ai_manage_document`](#ai_manage_document) | Create, open, save, save-as, or close an Adobe Illustrator document (.ai, .svg, .eps, .pdf). |
| [`ai_manage_artboards`](#ai_manage_artboards) | Artboards of an Illustrator document: list, add (rect, width/height or a named preset, placed right of the last one), setActive, rename, duplicate (with its artwork, next to… |
| [`ai_manage_layers`](#ai_manage_layers) | Add, rename, toggle visibility/lock, or delete layers in the active Illustrator document. |
| [`ai_create_shape`](#ai_create_shape) | Create vector primitive shapes (rectangle, rounded rectangle, ellipse, polygon, star) in Illustrator with fill and stroke styling. |
| [`ai_create_bezier_path`](#ai_create_bezier_path) | Draw custom precision vector paths and Bezier curves in Illustrator by specifying anchor points and left/right control handles. |
| [`ai_create_text`](#ai_create_text) | Create a typography TextFrame in Illustrator, configure font/size/color, and optionally convert text to vector outlines (`createOutlines`). |
| [`ai_text_on_path`](#ai_text_on_path) | Text on a circular arc for seals, badges and stamps: 'text' runs over the top of the circle (outside), 'bottomText' under it, upright, in the same ring; both centred and… |
| [`ai_get_artboard_preview`](#ai_get_artboard_preview) | Multimodal Visual Feedback: Export the active Illustrator artboard as a PNG24 preview and return it as inline base64 ImageContent so the AI can visually inspect the vector artwork. |
| [`ai_batch_variants`](#ai_batch_variants) | Variations from a spreadsheet (Illustrator's answer to data-driven graphics): in an open template, page items are named after the data columns — text frames get the text,… |
| [`ai_export_assets`](#ai_export_assets) | Export one Illustrator artboard, or only some objects (uuids), to SVG, PNG24, JPEG, WebP, TIFF, PSD (layers), PDF (with a PDF preset such as '[High Quality Print]' or… |
| [`ai_center_text_in_shape`](#ai_center_text_in_shape) | Centres a text frame inside a shape (button, pill, tag) by the CAP HEIGHT of the text, which is how the eye reads it: the bounding box of a line with descenders or accents sits… |
| [`ai_export_artboards`](#ai_export_artboards) | Export for Screens (File > Export > Export for Screens): every artboard, or a range, in ONE call — one file per artboard, named after the artboard. |
| [`ai_find_objects`](#ai_find_objects) | Find existing objects in an Illustrator document by name, type, layer or style (fill, stroke, font, text). |
| [`ai_modify_objects`](#ai_modify_objects) | Edit existing Illustrator objects (by uuid, name, layer or current selection): move to an artboard position, move by an offset, resize, scale, rotate, fill/stroke colour and… |
| [`ai_apply_live_effect`](#ai_apply_live_effect) | Apply a non-destructive Illustrator Live Effect (Effect menu) to objects: dropShadow (offsetX=7, offsetY=7 (pt), blur=5, opacity=0.75 (0-1), color='#000000',… |
| [`ai_graphic_style`](#ai_graphic_style) | List the document's Graphic Styles, or apply / merge one onto objects. |
| [`ai_swatches`](#ai_swatches) | List the document's swatches (with RGB/CMYK values) or add a new RGB swatch. |
| [`ai_apply_gradient`](#ai_apply_gradient) | Create a linear or radial gradient (2+ colour stops) and fill objects with it. |
| [`ai_align_distribute`](#ai_align_distribute) | Align objects (left, centerH, right, top, centerV, bottom) to their combined bounds, the artboard or the first (key) object, and/or distribute them evenly — by centres, or with… |
| [`ai_mask`](#ai_mask) | Clipping masks: 'clip' turns the top object of the set into the mask shape and clips the objects below it (the result is a clipped group); 'releaseClip' undoes it. |
| [`ai_stroke`](#ai_stroke) | Stroke settings of paths (groups and compound paths are entered): dashed line (dashes: [dash, gap, ...] in points), caps, joins, miter limit, width and colour. |
| [`ai_image_trace`](#ai_image_trace) | Image Trace: turn a placed or embedded image (or an image file, placed for you) into vector paths. |
| [`ai_text_styles`](#ai_text_styles) | Paragraph and character styles of the document: list, create, update (attributes and/or newName), apply to text objects, or remove. |
| [`ai_pathfinder`](#ai_pathfinder) | Combine shapes with Pathfinder: unite, minusFront, intersect, exclude, divide, trim, merge, crop, outline, minusBack. |
| [`ai_execute_menu_or_action`](#ai_execute_menu_or_action) | Execute any Illustrator menu command string (`app.executeMenuCommand`, e.g. |
| [`ai_send_cpp_script_message`](#ai_send_cpp_script_message) | Native C++ SDK Bridge (`AIScriptMessageSuite` from Adobe Illustrator 2026 SDK): Send a message selector and JSON/string payload via `app.sendScriptMessage(pluginName, selector,… |
| [`ai_execute_extendscript`](#ai_execute_extendscript) | Illustrator ExtendScript escape hatch: execute arbitrary .jsx ExtendScript code in Adobe Illustrator (works via CEP WebSocket or zero-plugin Windows COM DoJavaScript). |
| [`ai_extract_tokens`](#ai_extract_tokens) | Design tokens of the open Illustrator file: colours actually used (fills, strokes, text; merged when nearly equal, ranked by area/use, with swatch names), fonts and the type… |
| [`ai_style_guide`](#ai_style_guide) | Draws a style guide next to the artboard, on its own NON-PRINTING layer ('Guia de estilo (nao imprime)', redrawn on each call): colour chips with hex and swatch name, a sample… |
| [`ai_check_contrast`](#ai_check_contrast) | WCAG contrast: for colour pairs you give, or for every text frame of the open file against the filled shape under its centre (else the white artboard). |
| [`ai_check_text`](#ai_check_text) | Finds forgotten placeholder text (lorem ipsum, XXX, 'Título aqui', 'seu texto', [brackets], TBD) in every text frame, overset text, and words spelled more than one way (e-mail… |
| [`ai_logo_stress_test`](#ai_logo_stress_test) | Stress test of a logo before the logo package: copies the logo (artboard art or the selection) into a sheet at 16, 32 and 64 px high, in its colours, in one colour and inverted… |
| [`ai_prepress`](#ai_prepress) | Prepress: cropMarks draws crop marks (Registration colour, 0.25 pt, offset from the trim) at every artboard corner on a 'Marcas de corte' layer; overprintBlack sets plain black… |
| [`ai_symbols`](#ai_symbols) | Symbols: list (with instance counts), place an instance (x, y, scale %), replace every instance (or those of one symbol) with another symbol, create a symbol from the… |
| [`ai_links`](#ai_links) | Placed images: list (file, missing), relink (all, those whose path contains 'from', or only missing ones) to a file ('to') or to the same file name in another folder… |
| [`ai_import_svg`](#ai_import_svg) | Imports an SVG (or other vector file) into the open document as editable paths in a group — not a linked or embedded image — at x/y (top-left, pt) and optional width. |
| [`ai_color_ramp`](#ai_color_ramp) | Tonal ramp (50–900) from a brand colour, added as swatches named '<name> 50' … '<name> 900' (same hue, lightness 96 % → 14 %), with each step's contrast on white and on black… |
| [`ai_recipe_isometric`](#ai_recipe_isometric) | Recipe: puts the selected flat art onto an isometric face (top, left or right) with one exact matrix — the scale/shear/rotate (SSR) method in one step — so icons, labels and… |
| [`ai_recipe_chart`](#ai_recipe_chart) | Recipe: chart from data as plain editable vector (not an Illustrator graph object): bar (vertical), barH (horizontal), line or donut, with value labels, category labels and a… |
| [`ai_recipe_icon_grid`](#ai_recipe_icon_grid) | Recipe: icon family consistency. |
| [`ai_recipe_logo_package`](#ai_recipe_logo_package) | Recipe: logo delivery package from the OPEN Illustrator document (approved logo on one artboard; an artboard named 'simbolo'/'icone'/'symbol' is used for the square marks). |
| [`ai_recipe_carousel_artboards`](#ai_recipe_carousel_artboards) | Seamless Instagram carousel in Illustrator: a new document with count artboards side by side and NO space between them (named 01..NN, default 1080x1440 pt = px, 3:4), a layer… |
| [`ai_recipe_pop_out`](#ai_recipe_pop_out) | Recipe: 'out of bounds' / pop-out portrait built with clipping masks in the OPEN Illustrator document (also asked for as: person coming out of a circle, breaking the frame). |
| [`ai_preflight`](#ai_preflight) | Production check of an Illustrator document before delivery, in one pass, read only. |
| [`ai_replace_text`](#ai_replace_text) | Find and replace text inside Illustrator text frames, keeping the formatting: each replacement takes the style of the first character it replaces (font, size, colour, tracking). |
| [`ai_replace_font`](#ai_replace_font) | Replace one font with another everywhere in an Illustrator document (Find Font), leaving the other fonts of mixed frames untouched. |
| [`ai_inspect_objects`](#ai_inspect_objects) | Read everything about objects in Illustrator, read only: visible bounds (with stroke and effects) and geometric bounds (path only: use these to size new geometry), opacity,… |
| [`ai_modify_matching`](#ai_modify_matching) | Change MANY objects in one call: every object that matches 'where' gets 'set'. |
| [`ai_cleanup_path`](#ai_cleanup_path) | Clean up messy or hand-drawn paths (traced, scanned, drawn with the pencil). |

## `ai_organize_objects`

Organise an Illustrator document (each layer) in groups by meaning: text on a shape becomes a label group, an icon with its text (and the lines under it) an item group, repeated items/labels in a column or row one list group holding them. Lone objects and the background stay as they are; a group that would change the stacking is skipped. apply: false (default) only reports the plan; apply: true creates the groups (work on a copy of the user's file).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `artboardIndex` | integer |  | Artboard whose top-left is the origin (default: active). |
| `apply` | boolean |  |  Default: `false`. |
| `language` | `pt` · `en` |  | Language of the group names. Default: `"pt"`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_get_document_info`

Retrieve active Adobe Illustrator document metadata, dimensions, color space, artboards, layers, and page item counts.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_manage_document`

Create, open, save, save-as, or close an Adobe Illustrator document (.ai, .svg, .eps, .pdf).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `create` · `open` · `save` · `close` |  |  Default: `"create"`. |
| `title` | string |  |  Default: `"Untitled-MCP"`. |
| `width` | number |  | Width in points/pixels. Default: `1920`. |
| `height` | number |  | Height in points/pixels. Default: `1080`. |
| `colorSpace` | `RGB` · `CMYK` |  |  Default: `"RGB"`. |
| `numArtboards` | integer |  |  Default: `1`. |
| `filePath` | string |  | File path for open or save. |
| `saveChanges` | boolean |  | Save changes when operation='close'. Default: `false`. |
| `discardChanges` | boolean |  | close: close without saving when the document has unsaved changes (otherwise UNSAVED_CHANGES). Only when the person asked. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_manage_artboards`

Artboards of an Illustrator document: list, add (rect, width/height or a named preset, placed right of the last one), setActive, rename, duplicate (with its artwork, next to it), move (several at once, artwork follows), resize (width/height, preset or scale; scaleContent scales the artwork with it), fitToArt (artwork of the artboard, all, selection or uuids), remove, presets (named sizes: Instagram post 3:4 1080x1440, story, A4, A5, Letter, business card...). For a new format of an existing design: duplicate, then resize with scaleContent. x/y = top-left on the canvas, y down, pt.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `list` · `add` · `setActive` · `rename` · `duplicate` · `move` · `resize` · `fitToArt` · `remove` · `presets` |  |  Default: `"add"`. |
| `name` | string |  | add: name of the new artboard. |
| `index` | integer |  | 0-based artboard index (default: active). |
| `artboardName` | string |  | Artboard by name instead of index. |
| `newName` | string |  | rename / duplicate: the new name. |
| `rect` | number[] |  | add: Illustrator artboard rectangle [left, top, right, bottom] where top > bottom (e.g. [0, 1080, 1920, 0]). |
| `preset` | string |  | add / resize: named size (operation presets lists them), e.g. 'instagram post 3:4', 'a4'. |
| `orientation` | `portrait` · `landscape` |  |  |
| `width` | number |  | add / resize: width in pt. |
| `height` | number |  | add / resize: height in pt. |
| `scale` | number |  | resize: factor (2 = double). |
| `anchor` | `topLeft` · `center` |  | resize: corner that stays put (default topLeft). |
| `scaleContent` | boolean |  | resize: scale the artwork with the artboard. |
| `keepAspect` | boolean |  | resize with scaleContent: objects keep their proportions (default true). |
| `x` | number |  | add / duplicate / move: new left on the canvas (pt). |
| `y` | number |  | add / duplicate / move: new top on the canvas, y down (pt). |
| `gap` | number |  | add / duplicate: space from the artboard on the left (default 40 pt). |
| `withContent` | boolean |  | duplicate: copy the artwork too (default true). |
| `moves` | object[] |  | move: several artboards in one call (their artwork follows unless moveContent false). |
| `moveContent` | boolean |  |  |
| `scope` | `artboard` · `all` · `selection` |  | fitToArt: which artwork (default the artboard's own). |
| `uuids` | string[] |  | fitToArt: fit to these objects. |
| `padding` | number |  | fitToArt: margin around the artwork (pt). |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_manage_layers`

Add, rename, toggle visibility/lock, or delete layers in the active Illustrator document.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `add` · `update` · `delete` |  |  Default: `"add"`. |
| `layerIndex` | integer |  |  |
| `layerName` | string |  |  |
| `name` | string |  | Name when adding a layer. |
| `newName` | string |  |  |
| `visible` | boolean |  |  |
| `locked` | boolean |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_create_shape`

Create vector primitive shapes (rectangle, rounded rectangle, ellipse, polygon, star) in Illustrator with fill and stroke styling.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `shapeType` | `rectangle` · `ellipse` · `polygon` · `star` |  |  Default: `"rectangle"`. |
| `name` | string |  |  |
| `top` | number |  | Top Y coordinate (Illustrator artboard coordinates). Default: `700`. |
| `left` | number |  | Left X coordinate. Default: `100`. |
| `width` | number |  |  Default: `300`. |
| `height` | number |  |  Default: `300`. |
| `cornerRadius` | number |  |  |
| `radius` | number |  | Polygon radius. |
| `sides` | integer |  |  Default: `6`. |
| `outerRadius` | number |  |  |
| `innerRadius` | number |  |  |
| `points` | integer |  |  Default: `5`. |
| `fillColor` | string or object |  | RGB color as hex string ('#RRGGBB') or { r, g, b } (0-255). |
| `filled` | boolean |  |  Default: `true`. |
| `strokeColor` | string or object |  | RGB color as hex string ('#RRGGBB') or { r, g, b } (0-255). |
| `strokeWidth` | number |  |  |
| `stroked` | boolean |  |  |
| `opacity` | number |  |  Default: `100`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_create_bezier_path`

Draw custom precision vector paths and Bezier curves in Illustrator by specifying anchor points and left/right control handles.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `name` | string |  |  |
| `closed` | boolean |  |  Default: `true`. |
| `points` | object[] | yes |  |
| `fillColor` | string or object |  | RGB color as hex string ('#RRGGBB') or { r, g, b } (0-255). |
| `strokeColor` | string or object |  | RGB color as hex string ('#RRGGBB') or { r, g, b } (0-255). |
| `strokeWidth` | number |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_create_text`

Create a typography TextFrame in Illustrator, configure font/size/color, and optionally convert text to vector outlines (`createOutlines`).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `contents` | string | yes | Text string to render. |
| `position` | number[] |  | [x, y] coordinate. Default: `[100,600]`. |
| `name` | string |  |  |
| `fontSize` | number |  |  Default: `48`. |
| `fontName` | string |  | PostScript font name (e.g. 'ArialMT'). |
| `fillColor` | string or object |  | RGB color as hex string ('#RRGGBB') or { r, g, b } (0-255). |
| `createOutlines` | boolean |  | Convert text frame into editable vector paths. Default: `false`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_text_on_path`

Text on a circular arc for seals, badges and stamps: 'text' runs over the top of the circle (outside), 'bottomText' under it, upright, in the same ring; both centred and editable on their paths. Default centre: the active artboard; coordinates as in ai_create_text. Optional outlines.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `text` | string |  |  |
| `bottomText` | string |  |  |
| `center` | number[] |  | [x, y]; default: centre of the active artboard. |
| `radius` | number |  | Baseline radius of the top text (default 35 % of the artboard). |
| `arcDegrees` | number |  | Arc span each text may use (default 160). |
| `fontSize` | number |  |  |
| `fontName` | string |  | PostScript name. |
| `fillColor` | string or object |  | RGB color as hex string ('#RRGGBB') or { r, g, b } (0-255). |
| `tracking` | number |  | Letter spacing in 1/1000 em (seals usually 50–200). |
| `name` | string |  | Prefix for the item names (default 'Selo'). |
| `createOutlines` | boolean |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_get_artboard_preview`

Multimodal Visual Feedback: Export the active Illustrator artboard as a PNG24 preview and return it as inline base64 ImageContent so the AI can visually inspect the vector artwork.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `outputPath` | string |  |  |
| `artboardIndex` | integer |  | 0-based artboard to preview (default: the active artboard). |
| `scale` | number |  | Export scale percentage (default 100%). Default: `100`. |
| `transparency` | boolean |  |  Default: `true`. |
| `includeImageContent` | boolean |  |  Default: `true`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_batch_variants`

Variations from a spreadsheet (Illustrator's answer to data-driven graphics): in an open template, page items are named after the data columns — text frames get the text, placed images are relinked to the file in the cell (fitted into the original frame), a '#RRGGBB' cell recolours a path, 'hide'/'show' toggles an item. Each record exports one artboard (png/jpg/svg) named by fileNamePattern ({{column}}, {{#}}); the document returns to its original state. Badges, price tags, name cards, icon sets, social tiles.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `csvPath` | string |  |  |
| `jsonPath` | string |  |  |
| `records` | object[] |  |  |
| `outputFolder` | string | yes |  |
| `fileNamePattern` | string |  |  Default: `"{{#}}"`. |
| `format` | `png` · `jpg` · `svg` |  |  Default: `"png"`. |
| `artboardIndex` | integer |  |  |
| `scale` | number |  | PNG/JPG scale in %. |
| `transparency` | boolean |  |  |
| `fileFolder` | string |  | Relative image paths in the data are resolved against this folder. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_export_assets`

Export one Illustrator artboard, or only some objects (uuids), to SVG, PNG24, JPEG, WebP, TIFF, PSD (layers), PDF (with a PDF preset such as '[High Quality Print]' or '[PDF/X-4:2008]'), EPS, DXF or DWG. Scale in % for PNG/JPEG/WebP (e.g. 400 for icons used in Photoshop); resolution in ppi for TIFF/PSD. The open document keeps its own path; PDF/EPS need the document saved as .ai first (ai_manage_document save with a .ai filePath). Objects by uuids are exported on their own, cropped to their bounds (padding adds a margin).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string | yes | Destination file path. |
| `format` | `svg` · `png` · `jpg` · `webp` · `tiff` · `psd` · `pdf` · `eps` · `dxf` · `dwg` |  |  Default: `"svg"`. |
| `transparency` | boolean |  |  Default: `true`. |
| `artboardIndex` | integer |  | 0-based artboard (default: active artboard). |
| `scale` | number |  | PNG/JPEG/WebP: export scale in % (default 100). |
| `resolution` | integer |  | TIFF/PSD: ppi (default 300). |
| `pdfPreset` | string |  | PDF: Adobe PDF preset name, e.g. '[High Quality Print]', '[PDF/X-4:2008]', '[Smallest File Size]'. |
| `layers` | boolean |  | PSD: keep layers and editable text (default true). |
| `uuids` | string[] |  | Export only these objects, cropped to their bounds. |
| `padding` | number |  | With uuids: margin around the objects (pt). |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_center_text_in_shape`

Centres a text frame inside a shape (button, pill, tag) by the CAP HEIGHT of the text, which is how the eye reads it: the bounding box of a line with descenders or accents sits off-centre. The text stays live (measured on temporary outlined copies). Returns the space left on each side in points; offsetY nudges it optically.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `textName` | string |  |  |
| `textUuid` | string |  |  |
| `shapeName` | string |  |  |
| `shapeUuid` | string |  |  |
| `mode` | `capHeight` · `ink` |  |  Default: `"capHeight"`. |
| `horizontal` | boolean |  |  Default: `true`. |
| `vertical` | boolean |  |  Default: `true`. |
| `offsetX` | number |  | Extra points to the right. |
| `offsetY` | number |  | Extra points downwards. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_export_artboards`

Export for Screens (File > Export > Export for Screens): every artboard, or a range, in ONE call — one file per artboard, named after the artboard. Use it for carousels, format sets and brand manuals instead of exporting artboard by artboard. PNG (default, with scale), JPG, SVG or PDF.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `outputFolder` | string | yes | Absolute destination folder (created if missing). |
| `format` | `png` · `jpg` · `svg` · `pdf` |  |  Default: `"png"`. |
| `artboards` | string |  | Range in Illustrator's notation, 1-based: '1-7', '2,4,6'. Default: all. |
| `scale` | number |  | PNG/JPG scale in % (100 = artboard size in px at 72 ppi; 200 for @2x). |
| `transparency` | boolean |  | PNG: keep transparency (false = white background). Default: `true`. |
| `prefix` | string |  | Text added before each file name. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_find_objects`

Find existing objects in an Illustrator document by name, type, layer or style (fill, stroke, font, text). Returns uuid (stable id for other ai_ tools), name, type, layer and position/size in artboard coordinates (x/y from the artboard's top-left, y down, points).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `name` | string |  | Exact object name. |
| `nameContains` | string |  |  |
| `typename` | `PathItem` · `CompoundPathItem` · `GroupItem` · `TextFrame` · `PlacedItem` · `RasterItem` · `SymbolItem` · `MeshItem` · `PluginItem` · `GraphItem` · `LegacyTextItem` · `NonNativeItem` |  |  |
| `layerName` | string |  |  |
| `topLevelOnly` | boolean |  | Skip objects nested inside groups. Default: `true`. |
| `artboardIndex` | integer |  |  |
| `limit` | integer |  |  Default: `200`. |
| `fillColor` | string |  | By style: fill '#RRGGBB' (CMYK/spot compared by their RGB look). Searches nested objects too. |
| `strokeColor` | string |  | By style: stroke '#RRGGBB'. |
| `fontFamily` | string |  | By style: text using this font family (fontStyle narrows it). |
| `fontStyle` | string |  |  |
| `textContains` | string |  | Text frames whose text contains this. |
| `maxStrokeWidth` | number |  | Paths with a stroke this thin or thinner (pt). |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_modify_objects`

Edit existing Illustrator objects (by uuid, name, layer or current selection): move to an artboard position, move by an offset, resize, scale, rotate, fill/stroke colour and width (paths, compound paths, text, groups), opacity, blend mode, hide/lock, rename, change stacking order, move to another layer, overprint (print), duplicate (with offset, several copies) or delete. Returns the objects afterwards (readback; for duplicate, the copies).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `position` | object |  | Top-left corner from the artboard's top-left (y down), points. |
| `moveBy` | object |  | Relative move; y positive = down. |
| `size` | object |  |  |
| `scale` | number or number[] |  | Percent, or [x%, y%]. |
| `rotate` | number |  | Degrees, counter-clockwise. |
| `fillColor` | string |  | Hex '#RRGGBB'. |
| `strokeColor` | string |  | Hex '#RRGGBB'. |
| `strokeWidth` | number |  | Points; 0 removes the stroke. |
| `opacity` | number |  |  |
| `blendMode` | string |  | normal, multiply, screen, overlay, softLight, hardLight, colorDodge, colorBurn, darken, lighten, difference, exclusion, hue, saturation, color, luminosity. |
| `hidden` | boolean |  |  |
| `locked` | boolean |  |  |
| `name` | string |  | New name (only when one object is targeted). |
| `zOrder` | `bringToFront` · `bringForward` · `sendBackward` · `sendToBack` |  |  |
| `moveToLayer` | string |  |  |
| `remove` | boolean |  | Delete the targeted objects. |
| `duplicate` | object |  | Duplicate the targeted objects, each copy right above its original. Returns the copies (their uuids). |
| `fillOverprint` | boolean |  | Print: fill set to overprint (e.g. black text over colour). Never white. |
| `strokeOverprint` | boolean |  | Print: stroke set to overprint. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_apply_live_effect`

Apply a non-destructive Illustrator Live Effect (Effect menu) to objects: dropShadow (offsetX=7, offsetY=7 (pt), blur=5, opacity=0.75 (0-1), color='#000000', blendMode='multiply'); outerGlow (blur=5, opacity=0.75, color='#FFFFFF', blendMode='screen'); innerGlow (blur=5, opacity=0.75, color='#FFFFFF', glowFrom='center'|'edge', blendMode='screen'); gaussianBlur (radius=10); feather (radius=10); offsetPath (offset=10 (pt, negative shrinks), joinType='round'|'bevel'|'miter', miterLimit=4); roundCorners (radius=10); roughen (amount=5, absolute=false, detail=10 (per inch), smooth=0 (0 corners … 1 smooth)); zigZag (amount=10, absolute=true, ridges=4, smooth=0); puckerBloat (value=50 (-200 pucker … 200 bloat)); twist (angle=10); transform (scaleX=100, scaleY=100, moveX=0, moveY=0, rotate=0, copies=0, pinPoint='center', reflectX, reflectY, scaleStrokes, randomize); warp (style=arc|arcLower|arcUpper|arch|bulge|shellLower|shellUpper|flag|wave|fish|rise|fishEye|inflate|squeeze|twist, amount=50 (%), vertical=false, distortH=0, distortV=0); scribble (angle=30, pathOverlap=0, pathOverlapVariation=5, strokeWidth=3, curviness=5 (%), curvinessVariation=1 (%), spacing=5, spacingVariation=0.5); rasterize (dpi=72, colorModel='rgb'|'cmyk'|'grayscale'|'bitmap', transparent=true, padding=0, antialias='none'|'art'|'type', clipMask=false); outlineStroke ((none)). Or pass rawXml for any other effect. expandAppearance=true bakes it into paths.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `effect` | `dropShadow` · `outerGlow` · `innerGlow` · `gaussianBlur` · `feather` · `offsetPath` · `roundCorners` · `roughen` · `zigZag` · `puckerBloat` · `twist` · `transform` · `warp` · `scribble` · `rasterize` · `outlineStroke` |  |  |
| `options` | object |  | Effect options listed above. Default: `{}`. |
| `rawXml` | string |  | Full <LiveEffect ...> XML (overrides effect/options). |
| `expandAppearance` | boolean |  |  Default: `false`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_graphic_style`

List the document's Graphic Styles, or apply / merge one onto objects. Graphic Styles carry complete appearances (multiple fills, strokes and effects) created in Illustrator's Graphic Styles panel.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `operation` | `list` · `apply` · `merge` |  |  Default: `"list"`. |
| `styleName` | string |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_swatches`

List the document's swatches (with RGB/CMYK values) or add a new RGB swatch.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `list` · `add` |  |  Default: `"list"`. |
| `name` | string |  |  |
| `color` | string |  | Hex '#RRGGBB' for add. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_apply_gradient`

Create a linear or radial gradient (2+ colour stops) and fill objects with it.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `type` | `linear` · `radial` |  |  Default: `"linear"`. |
| `stops` | object[] | yes |  |
| `angle` | number |  | Linear gradient angle in degrees. |
| `name` | string |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_align_distribute`

Align objects (left, centerH, right, top, centerV, bottom) to their combined bounds, the artboard or the first (key) object, and/or distribute them evenly — by centres, or with a fixed gap in points between edges.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `align` | `left` · `centerH` · `right` · `top` · `centerV` · `bottom` |  |  |
| `relativeTo` | `selection` · `artboard` · `keyObject` |  |  Default: `"selection"`. |
| `distribute` | `horizontal` · `vertical` |  |  |
| `gap` | number |  | Fixed spacing between objects when distributing, in points. |
| `useVisibleBounds` | boolean |  | Include stroke width in the bounds. Default: `false`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_mask`

Clipping masks: 'clip' turns the top object of the set into the mask shape and clips the objects below it (the result is a clipped group); 'releaseClip' undoes it. Opacity masks ('opacity', 'releaseOpacity') are not exposed to scripts in Illustrator and answer NOT_AVAILABLE.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `operation` | `clip` · `releaseClip` · `opacity` · `releaseOpacity` |  |  Default: `"clip"`. |
| `name` | string |  | Name for the resulting group. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_stroke`

Stroke settings of paths (groups and compound paths are entered): dashed line (dashes: [dash, gap, ...] in points), caps, joins, miter limit, width and colour. dashes: [] makes the stroke solid again. Arrowheads are not exposed to scripts.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `width` | number |  |  |
| `color` | string or object |  | RGB color as hex string ('#RRGGBB') or { r, g, b } (0-255). |
| `dashes` | number[] |  | Dash pattern in points, e.g. [12, 6]; [] = solid. |
| `dashOffset` | number |  |  |
| `cap` | `butt` · `round` · `projecting` |  |  |
| `join` | `miter` · `round` · `bevel` |  |  |
| `miterLimit` | number |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_image_trace`

Image Trace: turn a placed or embedded image (or an image file, placed for you) into vector paths. Pick one of the installed presets by name (listPresets: true returns them; the names follow the app's language), then the result is expanded into paths unless expand is false. A photo traced in high fidelity can produce thousands of paths.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `filePath` | string |  | Image file to place and trace (instead of naming an object). |
| `preset` | string |  | Tracing preset name, exactly as listed. |
| `ignoreWhite` | boolean |  |  |
| `maxColors` | integer |  |  |
| `threshold` | integer |  | Black-and-white threshold. |
| `expand` | boolean |  |  Default: `true`. |
| `listPresets` | boolean |  |  |
| `name` | string |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_text_styles`

Paragraph and character styles of the document: list, create, update (attributes and/or newName), apply to text objects, or remove. Attributes: font (PostScript name), size, leading, tracking, color, allCaps; paragraph styles also take justification (left, center, right, justify), spaceBefore, spaceAfter, firstLineIndent, hyphenation.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `kind` | `paragraph` · `character` |  |  Default: `"paragraph"`. |
| `operation` | `list` · `create` · `update` · `apply` · `remove` |  |  Default: `"list"`. |
| `name` | string |  | Style name (not needed for list). |
| `newName` | string |  | update: rename the style. |
| `attributes` | object |  |  |
| `clearOverrides` | boolean |  | apply: remove local formatting so the style shows as defined. Default: `true`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_pathfinder`

Combine shapes with Pathfinder: unite, minusFront, intersect, exclude, divide, trim, merge, crop, outline, minusBack. Expanded into real paths by default (expand=false keeps a live compound shape).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `operation` | `unite` · `minusFront` · `intersect` · `exclude` · `divide` · `trim` · `merge` · `crop` · `outline` · `minusBack` | yes |  |
| `expand` | boolean |  |  Default: `true`. |
| `name` | string |  | Name for the resulting object. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_execute_menu_or_action`

Execute any Illustrator menu command string (`app.executeMenuCommand`, e.g. 'Live Pathfinder Add', 'expandStyle', 'group', 'ungroup') or recorded Action (`app.doScript`).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `menuCommand` | string |  | Menu command string for app.executeMenuCommand(). |
| `actionName` | string |  | Action name for app.doScript(). |
| `actionSet` | string |  | Action set name for app.doScript(). |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_send_cpp_script_message`

Native C++ SDK Bridge (`AIScriptMessageSuite` from Adobe Illustrator 2026 SDK): Send a message selector and JSON/string payload via `app.sendScriptMessage(pluginName, selector, payload)` to an in-process C++ .aip plugin.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `pluginName` | string |  | Target C++ plugin name registered in Illustrator. Default: `"ScriptMessage"`. |
| `selector` | string |  | Message selector string. Default: `"Send Text"`. |
| `payload` | string or object | yes | Input string or JSON object (`inParam`) sent to C++ plugin. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_execute_extendscript`

Illustrator ExtendScript escape hatch: execute arbitrary .jsx ExtendScript code in Adobe Illustrator (works via CEP WebSocket or zero-plugin Windows COM DoJavaScript).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `code` | string | yes | ExtendScript (ES3) code to evaluate in Illustrator. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_extract_tokens`

Design tokens of the open Illustrator file: colours actually used (fills, strokes, text; merged when nearly equal, ranked by area/use, with swatch names), fonts and the type scale, with brand-kit roles guessed (fundo, superficie, texto, destaque; titulo, corpo, rotulo). Output as JSON, CSS custom properties, a Tailwind config or a kit-de-marca.json (the brand kit every recipe reads via kitPath). Check the roles: they are inferred from use.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `artboardIndex` | integer |  | Only this artboard (default the whole document). |
| `format` | `json` · `css` · `tailwind` · `kit` |  |  Default: `"json"`. |
| `outputPath` | string |  | Write the result to this file (e.g. tokens.css, kit-de-marca.json). |
| `maxColors` | integer |  |  Default: `12`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_style_guide`

Draws a style guide next to the artboard, on its own NON-PRINTING layer ('Guia de estilo (nao imprime)', redrawn on each call): colour chips with hex and swatch name, a sample line per font with its sizes, and the margin as a dashed guide. Colours and fonts come from the file (ai_extract_tokens) unless given.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `artboardIndex` | integer |  |  Default: `0`. |
| `colors` | object[] |  |  |
| `fonts` | object[] |  |  |
| `margins` | number |  | Margin in pt to show as a dashed rectangle inside the artboard. |
| `labelFont` | string |  | PostScript name for the labels (default the app's). |
| `layerName` | string |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_check_contrast`

WCAG contrast: for colour pairs you give, or for every text frame of the open file against the filled shape under its centre (else the white artboard). Ratio, AA/AAA (large text = 18 pt+), and the failures first with the nearest passing text colour (darker or lighter). Gradients and images under text are not measured.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `pairs` | object[] |  |  |
| `level` | `AA` · `AAA` |  |  Default: `"AA"`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_check_text`

Finds forgotten placeholder text (lorem ipsum, XXX, 'Título aqui', 'seu texto', [brackets], TBD) in every text frame, overset text, and words spelled more than one way (e-mail / email, café / cafe) — before sending a file to print or to the client.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `extraPatterns` | string[] |  | More regular expressions to flag (case-insensitive). |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_logo_stress_test`

Stress test of a logo before the logo package: copies the logo (artboard art or the selection) into a sheet at 16, 32 and 64 px high, in its colours, in one colour and inverted on black, and exports it at 1x (look at it at 100 %) and 4x. Details that close up or vanish at 16 px call for a simplified version (favicon, app icon). The source file is not changed.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `artboardIndex` | integer |  |  Default: `0`. |
| `useSelection` | boolean |  |  |
| `heights` | number[] |  |  Default: `[16,32,64]`. |
| `outputPath` | string | yes | PNG path for the 1x sheet ('_4x' is added for the enlarged one). |
| `closeAfter` | boolean |  |  Default: `true`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_prepress`

Prepress: cropMarks draws crop marks (Registration colour, 0.25 pt, offset from the trim) at every artboard corner on a 'Marcas de corte' layer; overprintBlack sets plain black fills, strokes and text to overprint (the classic trap against white gaps on misregistration; rich black is left alone). Check with View > Overprint Preview.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `cropMarks` · `overprintBlack` | yes |  |
| `artboardIndex` | integer |  |  |
| `length` | number |  | cropMarks: mark length in pt (default 18). |
| `offset` | number |  | cropMarks: gap from the trim in pt (default 9; at least the bleed). |
| `strokeWidth` | number |  |  |
| `fills` | boolean |  | overprintBlack: also black fills (default true). |
| `documentName` | string |  |  |

## `ai_symbols`

Symbols: list (with instance counts), place an instance (x, y, scale %), replace every instance (or those of one symbol) with another symbol, create a symbol from the selection, or expand instances back to art.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `list` · `place` · `replace` · `create` · `expand` | yes |  |
| `symbol` | string |  |  |
| `replacement` | string |  | replace: the symbol to put in. |
| `name` | string |  | create: the new symbol's name. |
| `x` | number |  | Left in pt from the active artboard's left edge. |
| `y` | number |  | Top in pt from the active artboard's top edge (Y down). |
| `scale` | number |  |  |
| `documentName` | string |  |  |

## `ai_links`

Placed images: list (file, missing), relink (all, those whose path contains 'from', or only missing ones) to a file ('to') or to the same file name in another folder ('folder'), or embed them.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `list` · `relink` · `embed` |  |  Default: `"list"`. |
| `from` | string |  |  |
| `to` | string |  |  |
| `folder` | string |  |  |
| `all` | boolean |  |  |
| `missingOnly` | boolean |  |  |
| `documentName` | string |  |  |

## `ai_import_svg`

Imports an SVG (or other vector file) into the open document as editable paths in a group — not a linked or embedded image — at x/y (top-left, pt) and optional width.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string | yes |  |
| `x` | number |  | Left in pt from the active artboard's left edge. |
| `y` | number |  | Top in pt from the active artboard's top edge (Y down). |
| `width` | number |  |  |
| `name` | string |  |  |
| `documentName` | string |  |  |

## `ai_color_ramp`

Tonal ramp (50–900) from a brand colour, added as swatches named '<name> 50' … '<name> 900' (same hue, lightness 96 % → 14 %), with each step's contrast on white and on black so you know which steps carry text.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `color` | string | yes |  |
| `name` | string |  |  Default: `"Marca"`. |
| `steps` | integer |  |  Default: `10`. |
| `addSwatches` | boolean |  |  Default: `true`. |
| `documentName` | string |  |  |

## `ai_recipe_isometric`

Recipe: puts the selected flat art onto an isometric face (top, left or right) with one exact matrix — the scale/shear/rotate (SSR) method in one step — so icons, labels and patterns sit on the faces of an isometric box. Strokes scale with the art.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `face` | `top` · `left` · `right` | yes |  |
| `documentName` | string |  |  |

## `ai_recipe_chart`

Recipe: chart from data as plain editable vector (not an Illustrator graph object): bar (vertical), barH (horizontal), line or donut, with value labels, category labels and a 'nice' axis maximum. Colours from the list (or the brand ramp). Placed at x/y (top-left, pt) in a box width × height.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `type` | `bar` · `barH` · `line` · `donut` | yes |  |
| `data` | object[] | yes |  |
| `x` | number |  |  Default: `40`. |
| `y` | number |  | Top in pt (default: 40 pt below the artboard top). |
| `width` | number |  |  Default: `480`. |
| `height` | number |  |  Default: `300`. |
| `colors` | string[] |  |  Default: `["#1D4ED8","#60A5FA","#93C5FD","#F59E0B","#10B981","#EF4444"]`. |
| `textColor` | string |  |  Default: `"#222222"`. |
| `font` | string |  | PostScript name. |
| `fontSize` | number |  |  Default: `10`. |
| `valueSuffix` | string |  |  Default: `""`. |
| `decimals` | integer |  |  Default: `0`. |
| `documentName` | string |  |  |

## `ai_recipe_icon_grid`

Recipe: icon family consistency. 'grid' draws a keyline template on a non-printing layer (default 24 px: 2 px padding, square 20, circle 20, portrait 16x20, landscape 20x16) on each chosen artboard; 'audit' reads the icons on the artboards (or the selection) and reports stroke widths, caps and joins that differ from the family's most common values (corner radii are not readable by script: check them by eye on the grid).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `grid` · `audit` | yes |  |
| `size` | number |  |  Default: `24`. |
| `padding` | number |  |  Default: `2`. |
| `artboards` | integer[] |  |  |
| `useSelection` | boolean |  |  |
| `documentName` | string |  |  |

## `ai_recipe_logo_package`

Recipe: logo delivery package from the OPEN Illustrator document (approved logo on one artboard; an artboard named 'simbolo'/'icone'/'symbol' is used for the square marks). Saves a COPY as <outDir>/fonte/<base>.ai (the original is not changed) and builds artboards: cor, negativa (white), mono-preto (black 100 %), avatar and favicon (mark on a solid brand colour) and a one-page usage sheet (versions on light/dark, clear space, minimum size, colours HEX/CMYK). Exports svg/ and png/ (512, 1024, 2048 px, transparent) per version, web/ (favicon 32, 180, 512 and avatar 1080) and pdf/ (all artboards, vector). Returns a contact sheet of every version on light and dark grounds. Raster images or special objects inside the logo are reported (they cannot be recoloured).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `outDir` | string | yes | Package folder, e.g. <job>/06_entrega/marca. |
| `name` | string |  | Base file name, e.g. 'levatio' (slugged; default: document name). |
| `artboardIndex` | integer |  | Artboard of the approved full-colour logo. Default: `0`. |
| `symbolArtboardIndex` | integer |  |  |
| `kitPath` | string |  | 00_briefing/kit-de-marca.json, or 'estilo:<id>' for a style family of skills/_shared/estilos.json. |
| `colors` | object |  |  |
| `fonts` | object |  |  |
| `squareBackground` | string |  | '#RRGGBB' behind avatar/favicon (default: kit destaque if dark enough, else fundo). |
| `squareArt` | `negativa` · `mono-preto` · `cor` |  | Mark version on the square background (default: by contrast). |
| `pngSizes` | integer[] |  |  Default: `[512,1024,2048]`. |
| `clearSpace` | number |  | Clear space as a share of the logo height. Default: `0.25`. |
| `minWidthMm` | number |  |  Default: `25`. |
| `minWidthPx` | integer |  |  Default: `120`. |
| `usageSheet` | boolean |  |  Default: `true`. |
| `pdf` | boolean |  |  Default: `true`. |
| `pdfPreset` | string |  | Adobe PDF preset for pdf/, e.g. '[High Quality Print]' or '[PDF/X-4:2008]' (default: Acrobat 7 compatible, editable off). |
| `webp` | boolean |  | Also write web/ WebP files of each version at the first pngSizes size (lighter for sites). Default: `false`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_recipe_carousel_artboards`

Seamless Instagram carousel in Illustrator: a new document with count artboards side by side and NO space between them (named 01..NN, default 1080x1440 pt = px, 3:4), a layer 'Arte' and a locked layer 'Guias' with the safe margin of each card as guides. Draw the background and photos across the artboard edges; keep text and logo inside one artboard's margins. Export each artboard with ai_export_assets (PNG, 72 ppi, 'use artboards'). For independent cards (not seamless) ask first: then the artboards can keep a gap. Past ~14 cards of 1080 (or largeCanvas: true) the document is created 20000 px wide so Illustrator opens it on the large canvas (up to 20 cards fit); there the script works in the document's scale (scaleFactor, returned) and the artboards are still 1080 px.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `count` | integer |  | Number of cards (2-20). Give this or contentBlocks. |
| `contentBlocks` | integer |  | When the AI decides: cards = cover + blocks + CTA card. |
| `ratio` | `3:4` · `4:5` · `1:1` · `1.91:1` |  |  Default: `"3:4"`. |
| `largeCanvas` | boolean |  | Force (true) or avoid (false) Illustrator's large canvas; default: only when the row does not fit the normal canvas. |
| `cardWidth` | integer |  |  |
| `cardHeight` | integer |  |  |
| `margin` | integer |  |  Default: `80`. |
| `filePath` | string |  | Save the new document as this .ai right away. |

## `ai_recipe_pop_out`

Recipe: 'out of bounds' / pop-out portrait built with clipping masks in the OPEN Illustrator document (also asked for as: person coming out of a circle, breaking the frame). Illustrator's own Remove Background has no script access, so Photoshop cuts the photo out first and saves a transparent PNG (trimmed to the subject, which is easier to edit afterwards); the PNG is then placed in Illustrator and the masks are made there. Result, in one group: 'Subject top' (clip group: a rectangle tight on the part above the cut line + the cut-out) and 'Subject' (clip group whose clipping path is the shape itself, with fill and optional stroke set after masking). keepBackground: the original photo with its background fills the shape; then the cut-out is not trimmed so both images line up. Pass a ready transparent PNG with cutout 'no', or imageName for an image already in the document (it must already have no background). Returns the geometry and a preview.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string |  | Photo (or ready cut-out) to place. Without it: imageName, the selected image, or the only image in the document. |
| `imageName` | string |  | Name of an image already in the document (already without background). |
| `cutout` | `auto` · `yes` · `no` |  | auto: Photoshop removes the background unless the file is a PNG/PSD/WebP/TIFF with transparency expected; yes: always; no: place the file as it is. |
| `method` | `removeBackground` · `selectSubject` |  |  |
| `cutoutPath` | string |  | Where Photoshop writes the cut-out: default <photo>_recorte.psd next to the photo (editable mask, linked by Illustrator); a .png path writes a PNG instead. |
| `keepBackground` | boolean |  | Show the original photo, background included, inside the shape. |
| `shape` | `circle` · `ellipse` · `rectangle` · `roundedRectangle` |  | Default circle. |
| `shapeColor` | string |  | '#RRGGBB' fill of the shape (default #C8783C). |
| `strokeColor` | string |  | '#RRGGBB' outline of the shape. |
| `strokeWidth` | number |  | Outline width in pt. |
| `shapeBounds` | object |  | Exact box of the shape in pt from the artboard's top-left. |
| `shapeScale` | number |  | Shape width as a multiple of the subject's width (default 1.5). |
| `shapeAspect` | number |  |  |
| `radius` | number |  |  |
| `overflow` | number |  | How far the subject sticks out above the shape, as a share of the shape's height (default 0.22). |
| `cutAt` | number |  | Cut line of the top copy: 0 = top of the shape, 1 = bottom (default 0.5). |
| `placeHeight` | number |  | Height of the placed image in pt (default 90 % of the artboard). |
| `centerX` | number |  | Horizontal centre of the placed image, pt from the artboard's left (default: centred). |
| `top` | number |  | Top of the placed image, pt from the artboard's top (default: centred). |
| `embed` | boolean |  | Default false: the image stays linked (a later edit of the PSD updates the layout). true embeds it, with a PSD's layers flattened. |
| `groupName` | string |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_preflight`

Production check of an Illustrator document before delivery, in one pass, read only. intent 'print' (default) or 'screen' sets the thresholds. Reports, each with a count and the affected objects (uuid): images below minPpi (effective resolution after scaling), missing links, embedded images, RGB colour or RGB images in a CMYK document, white set to overprint, registration colour on artwork, strokes thinner than minStroke, text smaller than minTextSize, text that does not fit its frame, empty text frames, stray points, hidden objects and objects outside every artboard; plus the document's colour mode, raster-effects resolution, spot colours and fonts used. Bleed cannot be read by script.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `intent` | `print` · `screen` |  |  Default: `"print"`. |
| `minPpi` | integer |  | Default 300 print / 72 screen. |
| `minTextSize` | number |  | pt. Default 6 print / 8 screen. |
| `minStroke` | number |  | pt. Default 0.25 print / 0.5 screen. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_replace_text`

Find and replace text inside Illustrator text frames, keeping the formatting: each replacement takes the style of the first character it replaces (font, size, colour, tracking). Use it for language versions, price or date updates and typo fixes instead of retyping a frame (which loses mixed styles). Scope: uuids / itemNames, one artboard (artboardIndex: duplicate the artboard with ai_manage_artboards, then translate only the copy), or every text frame of the document. Locked or hidden frames are skipped and listed. Reports frames that overflow after the change.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `search` | string | yes |  |
| `replace` | string | yes |  |
| `caseSensitive` | boolean |  |  Default: `false`. |
| `wholeWord` | boolean |  |  Default: `false`. |
| `occurrences` | `all` · `first` |  |  Default: `"all"`. |
| `uuids` | string[] |  |  |
| `itemNames` | string[] |  |  |
| `artboardIndex` | integer |  | Only the text frames on this artboard: a language version on a duplicated artboard. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_replace_font`

Replace one font with another everywhere in an Illustrator document (Find Font), leaving the other fonts of mixed frames untouched. findFontFamily (+ optional findFontStyle) matches what the text uses, installed or not; the new font by PostScript name (replaceFont) or family + style. Use it to apply a brand font or fix missing fonts.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `findFontFamily` | string | yes |  |
| `findFontStyle` | string |  | Only this style (e.g. 'Bold'); empty = every style of the family. |
| `replaceFont` | string |  | PostScript name, e.g. 'Montserrat-Bold'. |
| `replaceFontFamily` | string |  |  |
| `replaceFontStyle` | string |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_inspect_objects`

Read everything about objects in Illustrator, read only: visible bounds (with stroke and effects) and geometric bounds (path only: use these to size new geometry), opacity, blend mode; paths: fill and stroke (rgb/cmyk/spot/gradient stops/pattern), stroke width, dashes, caps, joins, overprint, points, area, clipping; groups: children and clipping; text: kind, contents, overflow, justification and font runs (family, style, PostScript name, size, leading, tracking, colour); images: effective ppi, linked file or missing link. Use before matching or rebuilding a design.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `maxRuns` | integer |  | Text: maximum font runs per frame (default 30). |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_modify_matching`

Change MANY objects in one call: every object that matches 'where' gets 'set'. where: typename, name, nameContains, layerName, artboardIndex, fillColor / strokeColor ('#RRGGBB'), fontFamily (+fontStyle), textContains, maxStrokeWidth (nested objects included). set: fillColor, strokeColor, strokeWidth, opacity (0-100), hidden, locked, and for text font (PostScript) or fontFamily + fontStyle, fontSize. Locked or hidden objects are skipped (unless set changes hidden/locked). dryRun counts the matches without changing anything. Examples: every '#E30613' fill to the new brand red; every text in Arial to the brand font; every hairline stroke to 0.5 pt.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `where` | object | yes |  |
| `set` | object | yes |  |
| `dryRun` | boolean |  |  Default: `false`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ai_cleanup_path`

Clean up messy or hand-drawn paths (traced, scanned, drawn with the pencil). mode 'simplify' rebuilds the path with fewer anchors that stay within tolerance (pt) of the original, then smooths the handles; 'smooth' keeps the anchors and only evens out the curves. Points sharper than cornerAngle (degrees, default 100) stay corners. This EDITS the geometry: duplicate the original first when it must be kept. Groups and compound paths are entered.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `uuids` | string[] |  | Object uuids from ai_find_objects (most reliable). |
| `itemNames` | string[] |  | Object names. |
| `layerName` | string |  | Every top-level object in this layer. |
| `useSelection` | boolean |  | Use the current selection when nothing else is given. Default: `true`. |
| `artboardIndex` | integer |  | Artboard for coordinates (default: active artboard). |
| `mode` | `simplify` · `smooth` |  |  Default: `"simplify"`. |
| `tolerance` | number |  | simplify: maximum distance from the original (pt). Default: `1`. |
| `smoothing` | number |  | Handle length: 0 = straight segments, 1 = smooth. Default: `1`. |
| `cornerAngle` | number |  |  Default: `100`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |
