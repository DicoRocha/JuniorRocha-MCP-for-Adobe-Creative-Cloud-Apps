# Photoshop

Documents, layers, masks, smart objects, adjustments, artboards, recipes and audits.

[← All tools](README.md)

| Tool | What it does |
|---|---|
| [`ps_list_documents`](#ps_list_documents) | List all open documents in Adobe Photoshop with dimensions, resolution, color mode, and active state. |
| [`ps_create_document`](#ps_create_document) | Create a new document in Adobe Photoshop. |
| [`ps_open_document`](#ps_open_document) | Open an existing image or PSD/PSB document in Adobe Photoshop. |
| [`ps_save_document`](#ps_save_document) | Save or export the active Adobe Photoshop document (.psd, .png, .jpg). |
| [`ps_close_document`](#ps_close_document) | Close a Photoshop document. |
| [`ps_install_font`](#ps_install_font) | Install font files (.ttf, .otf, .ttc) for the current user, without admin rights: Windows copies them to the per-user Fonts folder and registers them; macOS copies them to… |
| [`ps_modify_canvas`](#ps_modify_canvas) | Crop, resize image, resize canvas, rotate, trim transparent pixels, or flatten the active Photoshop document. |
| [`ps_get_canvas_snapshot`](#ps_get_canvas_snapshot) | Multimodal Visual Feedback: Render the active Photoshop document (downscaled to maxDimension) and return it as an inline image for visual inspection. |
| [`ps_get_layer_tree`](#ps_get_layer_tree) | Retrieve the complete hierarchy of layers and groups in the active Photoshop document (IDs, names, types, bounds, opacity, blend modes, visibility). |
| [`ps_luminosity_masks`](#ps_luminosity_masks) | Create luminosity masks as alpha channels, no brush: Luzes 1..N (brightness of the composite, each step narrower), Sombras 1..N (the inverse) and Medios (neither). |
| [`ps_recipe_zone_dodge_burn`](#ps_recipe_zone_dodge_burn) | Dodge & burn by zones without a brush: Curves layers masked by luminosity masks (lift the shadows on Sombras 2, hold the highlights on Luzes 2, optional midtone contrast on… |
| [`ps_recipe_frequency_separation`](#ps_recipe_frequency_separation) | Light frequency separation for skin, no brush: Baixa frequencia (blur) + Alta frequencia (Apply Image, Linear Light) rebuild the photo exactly; Suavizar pele (edge-preserving… |
| [`ps_recipe_look`](#ps_recipe_look) | Apply a reference look as editable adjustment layers in one group above everything (the photo is not touched): esportivo-dramatico, pb-papel-antigo, pb-vintage. |
| [`ps_recipe_carousel_setup`](#ps_recipe_carousel_setup) | Seamless Instagram carousel (one continuous panel, also called panoramic or infinite carousel), step 1: a new wide document = count x card width (default 1080x1440, 3:4,… |
| [`ps_recipe_carousel_split`](#ps_recipe_carousel_split) | Seamless Instagram carousel, step 2: cut the wide document into its cards and export them in posting order (<prefix>_01.png ... |
| [`ps_recipe_film_grain`](#ps_recipe_film_grain) | Film grain on top of the document: a 50 % grey layer in Overlay with monochrome Gaussian noise, slightly blurred. |
| [`ps_organize_layers`](#ps_organize_layers) | Organise a Photoshop document in groups by meaning: text on a shape becomes a label group, an icon with its text (and the lines under it) an item group, repeated items/labels… |
| [`ps_create_layer`](#ps_create_layer) | Create a new pixel layer, group (folder), solid color fill layer, or text layer in Photoshop. |
| [`ps_edit_text_layer`](#ps_edit_text_layer) | Modify text contents, font, size, color, tracking, leading, or alignment on an existing text layer in Photoshop. |
| [`ps_transform_and_manage_layer`](#ps_transform_and_manage_layer) | Transform (translate, scale, rotate, flip) or manage (rename, duplicate, delete, convert to Smart Object, rasterize, set opacity/blendMode/visibility) a layer in Photoshop. |
| [`ps_selection_and_masks`](#ps_selection_and_masks) | Create or modify pixel selections (rectangle, ellipse, polygon, selectAll, selectSubject, selectSky, invert, clear), remove the background, or add/delete a layer mask from the… |
| [`ps_effects_and_adjustments`](#ps_effects_and_adjustments) | Apply a built-in filter (gaussianBlur, motionBlur, highPass, addNoise, unsharpMask), layer style (dropShadow, innerShadow, stroke, outerGlow, innerGlow, bevelEmboss, satin,… |
| [`ps_apply_filter`](#ps_apply_filter) | Apply any of the Photoshop DOM filters to a layer (works on the UXP panel and on ExtendScript/COM). |
| [`ps_adjustment_layer`](#ps_adjustment_layer) | Create any non-destructive adjustment layer (colorLookup + lutPath loads a .cube/.3dl LUT file): brightnessContrast, levels, curves, exposure, vibrance, hueSaturation,… |
| [`ps_guides`](#ps_guides) | Guides of the active Photoshop document: list them, add single guides, lay out a column/row grid with margins and gutters (the usual layout grid), or clear them all. |
| [`ps_camera_raw_filter`](#ps_camera_raw_filter) | Apply the Camera Raw filter to a layer with the same controls as the Lightroom develop tools: temperature, tint, exposure, contrast, highlights, shadows, whites, blacks,… |
| [`ps_smart_object`](#ps_smart_object) | Smart Object operations on a layer: convert to Smart Object, open its contents, replace or relink its contents with a file (mockups), convert back to layers, or rasterize. |
| [`ps_menu_command`](#ps_menu_command) | Run any Photoshop menu command by its numeric command ID (record the ID with Alchemist or Record Action Commands, where it appears as 'select menuItemClass'). |
| [`ps_batch_variants`](#ps_batch_variants) | Ads and posts from a spreadsheet: in an open template PSD, layers are named after the data columns — text layers get the text, Smart Objects get the file in the cell (photo,… |
| [`ps_artboards`](#ps_artboards) | Artboards: list them (name, rect, background), duplicate one into another format (source → newName, width, height: the copy keeps every group and Smart Object, names without '… |
| [`ps_export_web`](#ps_export_web) | Export the document for web and social: JPG, PNG or WebP, converted to sRGB 8-bit, metadata stripped, resized to fit maxWidth/maxHeight or by scale, with a file-size budget… |
| [`ps_recipe_social_set`](#ps_recipe_social_set) | Recipe: key art → every social format in one call. |
| [`ps_audit_document`](#ps_audit_document) | Check a Photoshop piece before delivery: canvas vs format, RGB/sRGB/8-bit, text outside the format's safe zone (story bars, reels buttons, thumbnail duration badge), text… |
| [`ps_list_fonts`](#ps_list_fonts) | List installed fonts with the PostScript names Photoshop text tools expect (search by family, style or name, e.g. |
| [`ps_place_file`](#ps_place_file) | Place an image, PDF, AI or PSD file as a Smart Object layer (embedded, or linked), optionally fitted into a box (x/y = top-left in px; fit contain/cover/width/height) and… |
| [`ps_list_actions`](#ps_list_actions) | List every Action set and Action loaded in Photoshop's Actions panel (including the user's own .atn sets). |
| [`ps_play_action`](#ps_play_action) | Play an Action from the Actions panel by set and action name (as listed by ps_list_actions). |
| [`ps_batch_play`](#ps_batch_play) | Photoshop escape hatch: run raw actionJSON descriptors (batchPlay format). |
| [`ps_execute_uxp_script`](#ps_execute_uxp_script) | Photoshop UXP escape hatch: execute arbitrary async JavaScript inside Photoshop's UXP environment with `app`, `core`, `action`, `batchPlay`, `uxp`, `constants` and… |
| [`ps_execute_extendscript`](#ps_execute_extendscript) | Photoshop ExtendScript escape hatch: execute arbitrary .jsx (ES3) code in Photoshop. |
| [`ps_recolor_object`](#ps_recolor_object) | Recolour an object that already has colour (shirt, product, wall) the controllable way: one masked group with three separate adjustments — hue (solid fill in Hue blend mode),… |
| [`ps_blend_if`](#ps_blend_if) | Blend If (Layer Style > Blending Options) on a layer: split the underlying-layer black/white sliders so shadows and texture of what is below show through — e.g. |
| [`ps_center_text_in_shape`](#ps_center_text_in_shape) | Centres a text layer inside a shape layer (button, pill, tag, card) by the CAP HEIGHT of the text, which is how the eye reads it: the ink box of a line with descenders or… |
| [`ps_recipe_motion_trail`](#ps_recipe_motion_trail) | Speed on an object (icon, product, ball): turns the layer into a Smart Object, puts a motion-blurred copy behind it shifted back along the movement (the trail) and a light… |
| [`ps_recipe_price_tag`](#ps_recipe_price_tag) | A price set as one phrase ("PLANOS A PARTIR DE R$ 59,90/mês"): creates the text layers in the shape's artboard, puts the currency, cents and period at the same distance from… |
| [`ps_place_logo`](#ps_place_logo) | Places the brand logo (PNG/SVG/AI/PSD file from the kit) as a Smart Object in a corner of the document or of one artboard, sized as a fraction of the width and kept away from… |
| [`ps_create_shape`](#ps_create_shape) | Live shape layer: rounded rectangle (buttons, badges, cards), rectangle or ellipse, with an editable fill colour. |
| [`ps_recipe_remove_background`](#ps_recipe_remove_background) | Recipe: cut out the subject of a photo in one call. |
| [`ps_recipe_pop_out`](#ps_recipe_pop_out) | Recipe: 'out of bounds' / pop-out portrait in one call (also asked for as: person coming out of a circle, breaking the frame, 3D pop-out). |
| [`ps_recipe_product_shot`](#ps_recipe_product_shot) | Recipe: product photo → finished product shot in one call. |
| [`ps_create_path_shape`](#ps_create_path_shape) | One shape layer made of several components combined with Photoshop's shape modes (Combine Shapes = add, Subtract Front Shape = subtract, Intersect, Exclude), like drawing with… |
| [`ps_recipe_callout`](#ps_recipe_callout) | Callout line from a tag/label to a point on the subject, like the Pen tool in Shape mode: an angled run then a straight run (give the points), stroke only (2 px), and a double… |
| [`ps_group_layers`](#ps_group_layers) | Group the named layers into a new group where they are (inside their artboard or group), e.g. |
| [`ps_recipe_gradient_background`](#ps_recipe_gradient_background) | Background of an artboard as a rectangle of the artboard's size + Gradient Overlay (radial by default). |
| [`ps_recipe_vignette`](#ps_recipe_vignette) | Vignette that values the subject: selects what keeps its tone (an ellipse, or the subject expanded), inverts, adds an adjustment layer on the rest (Hue/Saturation lightness by… |
| [`ps_recipe_background_blur_clean`](#ps_recipe_background_blur_clean) | Blur a photo's background without a halo around the people: selects the subject on the scene layer, expands it (~10 px), removes the people from a copy with Content-Aware Fill… |
| [`ps_recipe_parallax_planes`](#ps_recipe_parallax_planes) | Splits one photo into planes for a 2.5D parallax (then ae_parallax_scene): split 'ceu' = sky and ground (Select Sky), 'sujeito' = person or object and the scene behind it… |
| [`ps_recipe_sticker`](#ps_recipe_sticker) | Recipe: die-cut sticker from a photo or PNG. |
| [`ps_recipe_poster`](#ps_recipe_poster) | Recipe: a finished poster in one of 8 styles, as an editable document: boldType (giant type, one word per line), popColor (bright flat colours, circles, cut-out subject, CTA… |
| [`ps_recipe_product_scene`](#ps_recipe_product_scene) | Recipe: product photo → product in a scene, editable: flatLay (top view on a solid surface, soft even shadow, light grain), floatingSplash (product floating and tilted, colour… |
| [`ps_recipe_marketplace_cards`](#ps_recipe_marketplace_cards) | Recipe: one product photo → the main image for each marketplace by its rules (Mercado Livre 1200 px, Shopee 1024 px, Amazon 2000 px; pure white background, product centred and… |
| [`ps_recipe_before_after`](#ps_recipe_before_after) | Recipe: before/after image from two photos: sideBySide (halves), split (same framing, the after photo shown on the right of a divider with a handle — for retouch, colour… |
| [`ps_recipe_batch_watermark`](#ps_recipe_batch_watermark) | Recipe: watermark every image of a folder (or a file list) with a logo file or a text — corner, centre or tiled diagonally — and write copies to ANOTHER folder (refused when it… |
| [`ps_recipe_batch_mockup`](#ps_recipe_batch_mockup) | Recipe: one mockup PSD → one image per design. |
| [`ps_recipe_id_photo`](#ps_recipe_id_photo) | Recipe: ID photo from a portrait: cuts the person out, finds the top of the head and the chin from the outline (the neck is the narrowest run below the head), scales so the… |
| [`ps_image_stack`](#ps_image_stack) | Image stack from several shots of the same scene (tripod or hand-held; aligned automatically): median removes people and cars that move between shots (5+ shots work best) and… |
| [`ps_recipe_app_screens`](#ps_recipe_app_screens) | Recipe: App Store / Google Play screenshots: one page per app screenshot with a headline (and subline) on a brand background and the screenshot in a drawn phone (or tablet)… |
| [`ps_content_aware_fill`](#ps_content_aware_fill) | AI, free (no generative credits; runs on this computer): Content-Aware Fill on a pixel layer — removes an object or fills a hole from the surrounding pixels. |
| [`ps_sky_replacement`](#ps_sky_replacement) | AI, free (no generative credits; runs on this computer): Edit > Sky Replacement on a photo layer. |
| [`ps_generative`](#ps_generative) | AI with CREDITS (Adobe Firefly; spends the person's generative credits; needs an Adobe account with a plan that has them). |

## `ps_list_documents`

List all open documents in Adobe Photoshop with dimensions, resolution, color mode, and active state.

No parameters.

## `ps_create_document`

Create a new document in Adobe Photoshop.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `name` | string |  | Document title. Default: `"Untitled-MCP"`. |
| `width` | number |  | Width in pixels. Default: `1920`. |
| `height` | number |  | Height in pixels. Default: `1080`. |
| `resolution` | number |  | Resolution in PPI (default 72). Default: `72`. |
| `mode` | `RGBColorMode` · `CMYKColorMode` · `grayscaleMode` · `labColorMode` |  |  Default: `"RGBColorMode"`. |
| `fill` | `white` · `transparent` · `backgroundColor` |  |  Default: `"white"`. |

## `ps_open_document`

Open an existing image or PSD/PSB document in Adobe Photoshop.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string | yes | Absolute path to the file (.psd, .psb, .png, .jpg, .webp, .tiff, .pdf). |

## `ps_save_document`

Save or export the active Adobe Photoshop document (.psd, .png, .jpg).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string |  | Destination file path. Omit to save in-place. |
| `format` | `psd` · `png` · `jpg` |  |  Default: `"psd"`. |
| `quality` | number |  | JPEG quality (1-12). Default: `10`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_close_document`

Close a Photoshop document. A document with unsaved changes is refused (UNSAVED_CHANGES) unless save: true (saves in place; a never-saved document needs ps_save_document with filePath first) or discardChanges: true, which the person must have asked for: never throw their work away on your own.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `save` | boolean |  | Save in place before closing. |
| `discardChanges` | boolean |  | Close without saving; only when the person asked for it. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_install_font`

Install font files (.ttf, .otf, .ttc) for the current user, without admin rights: Windows copies them to the per-user Fonts folder and registers them; macOS copies them to ~/Library/Fonts. Returns the family, style and PostScript name read from each file and whether Photoshop already lists it (a running app may need a restart).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `fontPaths` | string[] | yes | Absolute paths of the font files. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_modify_canvas`

Crop, resize image, resize canvas, rotate, trim transparent pixels, or flatten the active Photoshop document.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `crop` · `resizeImage` · `resizeCanvas` · `rotate` · `trim` · `flatten` | yes | Canvas operation. |
| `width` | number |  | Target width in pixels (for resizeImage / resizeCanvas). |
| `height` | number |  | Target height in pixels (for resizeImage / resizeCanvas). |
| `bounds` | object |  | Crop rectangle in pixels. |
| `angle` | number |  | Rotation angle in degrees. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_get_canvas_snapshot`

Multimodal Visual Feedback: Render the active Photoshop document (downscaled to maxDimension) and return it as an inline image for visual inspection. Pass outputPath to also save a full PNG copy on disk.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `outputPath` | string |  | Optional file path to save the PNG snapshot. |
| `maxDimension` | integer |  | Max width/height for preview scaling. Default: `1024`. |
| `includeImageContent` | boolean |  | Return inline base64 image in MCP response. Default: `true`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_get_layer_tree`

Retrieve the complete hierarchy of layers and groups in the active Photoshop document (IDs, names, types, bounds, opacity, blend modes, visibility).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `maxDepth` | integer |  |  Default: `5`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_luminosity_masks`

Create luminosity masks as alpha channels, no brush: Luzes 1..N (brightness of the composite, each step narrower), Sombras 1..N (the inverse) and Medios (neither). Load one as a selection before an adjustment layer to touch only that tonal range. Replaces channels with the same names.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `steps` | integer |  |  Default: `3`. |
| `midtones` | boolean |  |  Default: `true`. |

## `ps_recipe_zone_dodge_burn`

Dodge & burn by zones without a brush: Curves layers masked by luminosity masks (lift the shadows on Sombras 2, hold the highlights on Luzes 2, optional midtone contrast on Medios) in one group. strength 0-100 sets the curve; lower the group opacity to taste. Creates the masks when missing.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `strength` | number |  |  Default: `50`. |
| `liftShadows` | boolean |  |  Default: `true`. |
| `holdHighlights` | boolean |  |  Default: `true`. |
| `midContrast` | boolean |  |  Default: `false`. |
| `shadowsMask` | string |  | Channel for the shadow lift (default Sombras 2). |
| `highlightsMask` | string |  | Channel for the highlight hold (default Luzes 2). |
| `groupName` | string |  |  |

## `ps_recipe_frequency_separation`

Light frequency separation for skin, no brush: Baixa frequencia (blur) + Alta frequencia (Apply Image, Linear Light) rebuild the photo exactly; Suavizar pele (edge-preserving surface blur, masked to skin tones, 25-40 % opacity) evens colour and tone and keeps the texture. All in one group above the base layer. Radius defaults to the long side / 600.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `layerId` | integer |  |  |
| `layerName` | string |  |  |
| `radius` | number |  |  |
| `smoothOpacity` | number |  |  Default: `30`. |
| `skinMask` | boolean |  | Mask Suavizar pele with Select > Color Range > Skin Tones. Default: `true`. |
| `groupName` | string |  |  |

## `ps_recipe_look`

Apply a reference look as editable adjustment layers in one group above everything (the photo is not touched): esportivo-dramatico, pb-papel-antigo, pb-vintage. The group opacity is the intensity (default 70 %). Same looks as lr_apply_look and pr_color.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `look` | `esportivo-dramatico` · `pb-papel-antigo` · `pb-vintage` | yes |  |
| `intensity` | number |  |  Default: `0.7`. |

## `ps_recipe_carousel_setup`

Seamless Instagram carousel (one continuous panel, also called panoramic or infinite carousel), step 1: a new wide document = count x card width (default 1080x1440, 3:4, Instagram's current size) with guides at every seam, at the safe margin inside each card and at the 3:4 profile-grid crop of card 1, a 'Fundo continuo' layer and one empty 'Card NN - textos' group per card. Background shapes and photos may cross the seams; text and logo stay inside one card's margins. For a carousel of independent cards use ps_artboards instead (ask the person which kind first, and how many cards or whether you decide from the content: then pass contentBlocks). Then build the art and export with ps_recipe_carousel_split.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `count` | integer |  | Number of cards (Instagram: 2-20). Give this or contentBlocks. |
| `contentBlocks` | integer |  | When the AI decides: content blocks of the script (ideas/steps); cards = cover + blocks + CTA card, max 20. |
| `ratio` | `3:4` · `4:5` · `1:1` · `1.91:1` |  | 3:4 = 1080x1440 (Instagram default); 4:5 = 1080x1350 (for scheduling tools / Meta API). Default: `"3:4"`. |
| `cardWidth` | integer |  | Overrides the ratio's width (keep 1080 for Instagram). |
| `cardHeight` | integer |  |  |
| `margin` | integer |  | Safe margin in px from every card edge (and so from every seam). Default: `80`. |
| `name` | string |  | Document name. |
| `psdPath` | string |  | Save the new document as this PSD right away. |

## `ps_recipe_carousel_split`

Seamless Instagram carousel, step 2: cut the wide document into its cards and export them in posting order (<prefix>_01.png ... _NN) at exact whole pixels, without touching the working document (a flattened duplicate is cut, card by card, so the 8192 px Save for Web limit does not apply; never use the Slice tool or Save for Web slices for this). Checks first that the width is an exact multiple of the card width and that no text or logo layer (names with logo/marca/brand) crosses a seam or sits inside the margin next to one: a crossing stops the export (nothing written) unless allowTextOnSeams; a margin touch is reported in seamIssues. PNG is the default: JPEG blocks show at the seams.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `outputFolder` | string | yes | Folder for the cards. |
| `prefix` | string |  | File name prefix (default: the document name). |
| `count` | integer |  | Number of cards (default: width / cardWidth). |
| `cardWidth` | integer |  |  Default: `1080`. |
| `margin` | integer |  | Margin used for the seam check. Default: `80`. |
| `format` | `png` · `jpg` · `webp` |  |  Default: `"png"`. |
| `quality` | integer |  | jpg/webp quality. Default: `92`. |
| `allowTextOnSeams` | boolean |  | Export even when text crosses a seam (normally a mistake). Default: `false`. |

## `ps_recipe_film_grain`

Film grain on top of the document: a 50 % grey layer in Overlay with monochrome Gaussian noise, slightly blurred. amount 2-20 (8 = subtle), size = blur radius (0.4-1.5), opacity 30-80. Works on any Photoshop version (the 27.4 grain adjustment is ps_adjustment_layer type grain).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `amount` | number |  |  Default: `8`. |
| `size` | number |  |  Default: `0.6`. |
| `opacity` | number |  |  Default: `60`. |
| `name` | string |  |  |

## `ps_organize_layers`

Organise a Photoshop document in groups by meaning: text on a shape becomes a label group, an icon with its text (and the lines under it) an item group, repeated items/labels in a column or row one list group holding them. Lone objects, the background and adjustment layers stay as they are; a group that would change the stacking is skipped. apply: false (default) only reports the plan; apply: true creates the groups (one history step each; work on a copy of the user's file).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `apply` | boolean |  |  Default: `false`. |
| `language` | `pt` · `en` |  | Language of the group names. Default: `"pt"`. |

## `ps_create_layer`

Create a new pixel layer, group (folder), solid color fill layer, or text layer in Photoshop. 'position' places the text insertion point in document pixels.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `layerType` | `pixel` · `group` · `text` · `solidColor` |  |  Default: `"pixel"`. |
| `name` | string |  | Layer name. |
| `text` | string |  | Text content when layerType='text'. |
| `fontSize` | number |  | Font size in pt. Default: `48`. |
| `font` | string |  | Font: PostScript name ('ArialMT') or display name ('Arial Bold', 'Georgia'). |
| `position` | number[] |  | [x, y] coordinates in pixels. |
| `artboard` | string |  | Text layers in a document with artboards: name of the artboard that receives the layer (default: the artboard that contains 'position', else the first). |
| `color` | string or object |  | RGB color as hex string ('#RRGGBB') or { r, g, b } object (0-255). |
| `opacity` | number |  |  Default: `100`. |
| `blendMode` | string |  |  Default: `"normal"`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_edit_text_layer`

Modify text contents, font, size, color, tracking, leading, or alignment on an existing text layer in Photoshop. `ranges` styles parts of the same layer (one word in the accent colour, a bolder name, a smaller unit): each part is `text` (+ `occurrence`) or `start`/`end` character offsets, with color, font, size (pt), bold, italic, tracking or underline.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `layerId` | integer |  | Target layer ID. |
| `layerName` | string |  | Target layer name. |
| `text` | string |  | New text string. |
| `fontSize` | number |  |  |
| `font` | string |  | PostScript font name. |
| `color` | string or object |  | RGB color as hex string ('#RRGGBB') or { r, g, b } object (0-255). |
| `tracking` | number |  |  |
| `leading` | number |  |  |
| `alignment` | `left` · `center` · `right` · `justify` |  |  |
| `ranges` | object[] |  | Style parts of the text; parts must not overlap. Applied after the other changes. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_transform_and_manage_layer`

Transform (translate, scale, rotate, flip) or manage (rename, duplicate, delete, convert to Smart Object, rasterize, set opacity/blendMode/visibility) a layer in Photoshop. Also: arrange (bringToFront, bringForward, sendBackward, sendToBack, or index 0 = top of its group), mergeDown, mergeVisible, clip / unclip (clipping mask onto the layer below), lock (all, position, pixels, transparency, none), fitToCanvas (contain, cover, stretch; centred), fadeMask (layer mask fading to transparent toward fadeTo, from start % of the layer), applyMask (bake the mask into a pixel layer), autoTone, autoContrast, autoColor (pixel layers). Targets layerId/layerName, or the active layer when neither is given; a named layer that does not exist is an error.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `updateProperties` · `translate` · `scale` · `rotate` · `flipHorizontal` · `flipVertical` · `duplicate` · `delete` · `convertToSmartObject` · `rasterize` · `arrange` · `mergeDown` · `mergeVisible` · `clip` · `unclip` · `lock` · `fitToCanvas` · `fadeMask` · `applyMask` · `autoTone` · `autoContrast` · `autoColor` |  |  Default: `"updateProperties"`. |
| `layerId` | integer |  |  |
| `layerName` | string |  |  |
| `newName` | string |  |  |
| `visible` | boolean |  |  |
| `opacity` | number |  |  |
| `blendMode` | string |  |  |
| `deltaX` | number |  |  |
| `deltaY` | number |  |  |
| `scaleX` | number |  | Horizontal scale percentage (e.g. 150 for 150%). |
| `scaleY` | number |  | Vertical scale percentage. |
| `angle` | number |  | Rotation angle in degrees. |
| `arrange` | `bringToFront` · `bringForward` · `sendBackward` · `sendToBack` |  |  |
| `index` | integer |  | arrange: exact position in its group, 0 = top. |
| `lock` | `all` · `position` · `pixels` · `transparency` · `none` |  |  |
| `fit` | `contain` · `cover` · `stretch` |  | fitToCanvas (default contain). |
| `fadeTo` | `bottom` · `top` · `left` · `right` |  | fadeMask: side that becomes transparent (default bottom). |
| `start` | number |  | fadeMask: where the fade starts, % of the layer from the opposite side (default 50). |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_selection_and_masks`

Create or modify pixel selections (rectangle, ellipse, polygon, selectAll, selectSubject, selectSky, invert, clear), remove the background, or add/delete a layer mask from the current selection. getBounds reads the current selection's box (hasSelection false when there is none). maskFromBackground: subject + ground that runs off the edges (robot on a rock, person on a sofa) on a plain generated background, where Select Subject keeps only the person: magic wand on the background at `points` (tolerance, default 42), invert, layer mask. 'feather' applies to rectangle, ellipse and polygon. Refine the current selection with expand, contract, smooth, feather, border (amount in px), grow, similar (tolerance) or colorRange (highlights, midtones, shadows, a colour family, skin tones); keep it with saveSelection and bring it back with loadSelection.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `rectangle` · `ellipse` · `polygon` · `selectAll` · `clear` · `invert` · `selectSubject` · `selectSky` · `removeBackground` · `addMaskFromSelection` · `deleteMask` · `expand` · `contract` · `smooth` · `feather` · `border` · `grow` · `similar` · `colorRange` · `saveSelection` · `loadSelection` · `maskFromBackground` · `getBounds` | yes |  |
| `amount` | number |  | expand / contract / smooth / feather / border: pixels. |
| `tolerance` | number |  | grow / similar: tolerance (default 32). |
| `range` | `highlights` · `midtones` · `shadows` · `reds` · `yellows` · `greens` · `cyans` · `blues` · `magentas` · `skinTones` |  | colorRange: what to select. |
| `name` | string |  | saveSelection / loadSelection: name of the saved selection (an alpha channel). |
| `invert` | boolean |  | loadSelection: load it inverted. |
| `bounds` | object |  |  |
| `points` | number[][] |  | Polygon vertices [[x,y], ...]. maskFromBackground: points ON the plain background (document px), several around the subject. |
| `layerName` | string |  | maskFromBackground: layer that gets the mask (default the active one). |
| `layerId` | integer |  |  |
| `artboard` | string |  | Look for layerName only inside this artboard. |
| `feather` | number |  |  Default: `0`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_effects_and_adjustments`

Apply a built-in filter (gaussianBlur, motionBlur, highPass, addNoise, unsharpMask), layer style (dropShadow, innerShadow, stroke, outerGlow, innerGlow, bevelEmboss, satin, colorOverlay, gradientOverlay) or adjustment layer (brightnessContrast, hueSaturation, vibrance, levels, curves, colorBalance, blackAndWhite). Layer styles work on both panels (CEP and UXP); adjustment layers here need the UXP panel (ps_adjustment_layer works everywhere). Applying a layer style replaces the styles already on the layer; levels and curves are created with neutral defaults. Anything else (Smart Sharpen, LUT, ...) goes through ps_batch_play.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `category` | `filter` · `layerStyle` · `adjustmentLayer` | yes |  |
| `type` | string | yes | filter: gaussianBlur \| motionBlur \| highPass \| addNoise \| unsharpMask. layerStyle: dropShadow \| innerShadow \| stroke \| outerGlow \| innerGlow \| bevelEmboss \| satin \| colorOverlay \| gradientOverlay \| clear (Clear Layer Style, keeps the blend mode and fill opacity). adjustmentLayer: brightnessContrast \| hueSaturation \| vibrance \| levels \| curves \| colorBalance \| blackAndWhite. |
| `layerId` | integer |  |  |
| `layerName` | string |  | Target layer or group (folder) name. A layer style on a group affects everything inside it. |
| `artboard` | string |  | Look for layerName only inside this artboard (a PSD with one artboard per format repeats the names; without it the first match wins). |
| `replaceExisting` | boolean |  | layerStyle: by default the style is added to the ones already on the layer (call once per style to stack several). true removes the other styles first. |
| `settings` | object |  | Parameters. gaussianBlur/highPass {radius}; motionBlur {angle,distance}; addNoise {amount,distribution:'gaussian'\|'uniform',monochromatic}; unsharpMask {amount,radius,threshold}; dropShadow {color,opacity,angle,distance,spread,size,blendMode}; stroke {color,size,position:'outside'\|'inside'\|'center',opacity}; outerGlow {color,opacity,spread,size}; colorOverlay {color,opacity,blendMode}; gradientOverlay {from,to,fromOpacity,toOpacity,angle,style:'linear'\|'radial',scale,reverse,opacity,blendMode}; brightnessContrast {brightness,contrast}; hueSaturation {hue,saturation,lightness,colorize}; vibrance {vibrance,saturation}; colorBalance {shadows,midtones,highlights: [cyanRed,magentaGreen,yellowBlue]}; blackAndWhite {red,yellow,green,cyan,blue,magenta}. Default: `{}`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_apply_filter`

Apply any of the Photoshop DOM filters to a layer (works on the UXP panel and on ExtendScript/COM). `args` follow the method's parameter order, in pixels / percent / degrees; enum arguments are strings like 'NoiseDistribution.GAUSSIAN'. Common signatures: applyGaussianBlur(radius) · applyMotionBlur(angle, distance) · applyAddNoise(amount, distribution, monochromatic) · applyUnSharpMask(amount, radius, threshold) · applyHighPass(radius) · applySmartBlur(radius, threshold, quality, mode) · applyLensBlur(...) · applyTwirl(angle) · applyWave(...) · applyClouds() · applyDustAndScratches(radius, threshold) · applyMedianNoise(radius). For a non-destructive Smart Filter, convert the layer with ps_smart_object first.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `layerId` | integer |  |  |
| `layerName` | string |  |  |
| `filter` | `applyAddNoise` · `applyAverage` · `applyBlur` · `applyBlurMore` · `applyClouds` · `applyCustomFilter` · `applyDeInterlace` · `applyDespeckle` · `applyDifferenceClouds` · `applyDiffuseGlow` · `applyDisplace` · `applyDustAndScratches` · `applyGaussianBlur` · `applyGlassEffect` · `applyHighPass` · `applyLensBlur` · `applyLensFlare` · `applyMaximum` · `applyMedianNoise` · `applyMinimum` · `applyMotionBlur` · `applyNTSC` · `applyOceanRipple` · `applyOffset` · `applyPinch` · `applyPolarCoordinates` · `applyRipple` · `applySharpen` · `applySharpenEdges` · `applySharpenMore` · `applyShear` · `applySmartBlur` · `applySpherize` · `applyTwirl` · `applyUnSharpMask` · `applyWave` · `applyZigZag` | yes | Layer method name. |
| `args` | any[] |  | Arguments in method order. Default: `[]`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_adjustment_layer`

Create any non-destructive adjustment layer (colorLookup + lutPath loads a .cube/.3dl LUT file): brightnessContrast, levels, curves, exposure, vibrance, hueSaturation, colorBalance, blackAndWhite, photoFilter, channelMixer, colorLookup, invert, posterize, threshold, gradientMap, selectiveColor, clarity, grain. Optional `settings` are actionJSON fields merged into the adjustment (record the exact fields with Alchemist or Plugins > Development > Record Action Commands). Can clip to the layer below. Returns the new layer's id and name.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `type` | `brightnessContrast` · `levels` · `curves` · `exposure` · `vibrance` · `hueSaturation` · `colorBalance` · `blackAndWhite` · `photoFilter` · `channelMixer` · `colorLookup` · `invert` · `posterize` · `threshold` · `gradientMap` · `selectiveColor` · `clarity` · `grain` | yes |  |
| `settings` | object |  | actionJSON fields, e.g. { brightness: 20, center: 10 } for brightnessContrast; { clarity: 30 } for clarity; { grainAmount: 40, grainSize: 30, grainRoughness: 60 } for grain (clarity and grain need Photoshop 27.4+). |
| `layerId` | integer |  | Create it above this layer (default: above the active layer). |
| `layerName` | string |  |  |
| `name` | string |  |  |
| `clipToBelow` | boolean |  | Clip to the layer below (affects only that layer). Default: `false`. |
| `opacity` | number |  |  |
| `blendMode` | string |  | actionJSON blend mode, e.g. normal, multiply, screen, overlay, softLight, luminosity. |
| `lutPath` | string |  | colorLookup: a LUT file (.cube, .3dl, .look, .csp) to load into the Color Lookup layer. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_guides`

Guides of the active Photoshop document: list them, add single guides, lay out a column/row grid with margins and gutters (the usual layout grid), or clear them all. Positions are pixels from the top-left.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `list` · `add` · `layout` · `clear` |  |  Default: `"list"`. |
| `guides` | object[] |  | add: the guides to create. |
| `margin` | number |  | layout: margin on the four sides (px). |
| `columns` | integer |  | layout: number of columns. |
| `rows` | integer |  | layout: number of rows. |
| `gutter` | number |  | layout: space between columns and between rows (px). |
| `replace` | boolean |  | layout: remove the existing guides first. |
| `documentName` | string |  |  |

## `ps_camera_raw_filter`

Apply the Camera Raw filter to a layer with the same controls as the Lightroom develop tools: temperature, tint, exposure, contrast, highlights, shadows, whites, blacks, texture, clarity, dehaze, vibrance, saturation, sharpening, luminanceNoise, colorNoise, vignette, grain. Convert the layer to a Smart Object first (ps_smart_object) to keep it as an editable Smart Filter; on a pixel layer the change is permanent. No dialog is shown.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `settings` | object | yes | e.g. { exposure: 0.4, contrast: 15, highlights: -30, shadows: 25, clarity: 10, vibrance: 12 }. Exposure is in stops (-5..5); most others -100..100. |
| `layerId` | integer |  |  |
| `layerName` | string |  |  |
| `documentName` | string |  |  |

## `ps_smart_object`

Smart Object operations on a layer: convert to Smart Object, open its contents, replace or relink its contents with a file (mockups), convert back to layers, or rasterize. Returns the resulting active layer.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `convert` · `editContents` · `replaceContents` · `relink` · `convertToLayers` · `rasterize` | yes |  |
| `layerId` | integer |  |  |
| `layerName` | string |  |  |
| `filePath` | string |  | Absolute path for replaceContents / relink. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_menu_command`

Run any Photoshop menu command by its numeric command ID (record the ID with Alchemist or Record Action Commands, where it appears as 'select menuItemClass'). On the UXP panel it first checks that the command is available and returns its title.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `commandId` | integer | yes |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_batch_variants`

Ads and posts from a spreadsheet: in an open template PSD, layers are named after the data columns — text layers get the text, Smart Objects get the file in the cell (photo, logo), a cell 'hide'/'show' toggles a layer. Each record is exported (PNG/JPG/PSD copy) to outputFolder as fileNamePattern ({{column}}, {{#}} = row number), and the document returns to its original state. For several formats, keep one template per format.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  | Open template document (default: the active one). |
| `csvPath` | string |  |  |
| `jsonPath` | string |  |  |
| `records` | object[] |  |  |
| `outputFolder` | string | yes |  |
| `fileNamePattern` | string |  |  Default: `"{{#}}"`. |
| `format` | `png` · `jpg` · `psd` |  |  Default: `"png"`. |
| `quality` | integer |  |  |
| `fileFolder` | string |  | Relative file paths in the data are resolved against this folder. |

## `ps_artboards`

Artboards: list them (name, rect, background), duplicate one into another format (source → newName, width, height: the copy keeps every group and Smart Object, names without ' copy'; reframe the layers after), create several at once (name, width, height, optional x/y — placed side by side by default — and backgroundColor), or export each one to its own file named after the artboard (png/jpg/webp, scale for @2x, sRGB, maxKB) — one PSD with feed 4:5, story 9:16 and square delivered in one call. Exports work on duplicates; the document is not changed.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `operation` | `list` · `create` · `duplicate` · `export` · `quickExport` |  | quickExport = File > Export > Quick Export as PNG (one file per artboard, named after it) — preferred for a PSD with artboards; export = per-artboard crop with naming pattern, formats and size budget. Default: `"list"`. |
| `artboards` | object[] |  | create: artboards in pixels. |
| `gap` | number |  | create/duplicate: space between artboards placed automatically (default 100 px). |
| `source` | string |  | duplicate: artboard to copy (another format of the same art: groups and Smart Objects come along). |
| `newName` | string |  | duplicate: name of the copy, e.g. 'Story 9x16 1080x1920'. |
| `width` | number |  | duplicate: new width (default the source's). |
| `height` | number |  | duplicate: new height. |
| `x` | number |  | duplicate: left of the copy (default: right of the last artboard + gap). |
| `y` | number |  | duplicate: top of the copy (default: the source's). |
| `names` | string[] |  | export: only these artboards (default all). |
| `outputFolder` | string |  |  |
| `fileNamePattern` | string |  | export: {{name}} artboard, {{#}} order, {{document}}. Default '{{name}}'. |
| `format` | `png` · `jpg` · `webp` |  |  |
| `quality` | integer |  | JPG/WebP quality 1–100 (default 82). |
| `maxKB` | number |  | JPG/WebP: lower the quality step by step until the file fits (down to minQuality). |
| `minQuality` | integer |  | Floor for maxKB (default 45). |
| `lossless` | boolean |  | WebP lossless. |
| `transparent` | boolean |  | PNG: keep transparency (default true). |
| `srgb` | boolean |  | Convert to sRGB and 8 bits first (default true). |
| `scale` | number |  | Resize to this % (e.g. 200 for @2x, 50 for half). |
| `maxWidth` | integer |  |  |
| `maxHeight` | integer |  |  |

## `ps_export_web`

Export the document for web and social: JPG, PNG or WebP, converted to sRGB 8-bit, metadata stripped, resized to fit maxWidth/maxHeight or by scale, with a file-size budget (maxKB lowers the quality step by step). sizes exports several widths at once (e.g. 1920, 1280, 640 with suffixes). Works on a duplicate; the document is not changed.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `filePath` | string | yes | Output path; the extension may be left out. |
| `format` | `jpg` · `png` · `webp` |  |  Default: `"jpg"`. |
| `sizes` | object[] |  |  |
| `quality` | integer |  | JPG/WebP quality 1–100 (default 82). |
| `maxKB` | number |  | JPG/WebP: lower the quality step by step until the file fits (down to minQuality). |
| `minQuality` | integer |  | Floor for maxKB (default 45). |
| `lossless` | boolean |  | WebP lossless. |
| `transparent` | boolean |  | PNG: keep transparency (default true). |
| `srgb` | boolean |  | Convert to sRGB and 8 bits first (default true). |
| `scale` | number |  | Resize to this % (e.g. 200 for @2x, 50 for half). |
| `maxWidth` | integer |  |  |
| `maxHeight` | integer |  |  |

## `ps_recipe_social_set`

Recipe: key art → every social format in one call. Creates a new document (the key art is untouched) with one artboard per format (default feed 4:5, story 9:16, square 1:1, link 1.91:1). Layers that fill the canvas or are named Fundo/Background/Foto/Photo cover each artboard; titles, logo and CTA keep their edge or centre, scale with the format and are pulled inside its safe zone. Each artboard is audited (safe zone, contrast, size); with outputFolder, exported one file per artboard. Recompose by hand where the audit or the look asks for it.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  | Key art document (default: active). |
| `formats` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9`[] |  |  |
| `overlayScale` | number |  | Extra scale for titles/logo (default 1). |
| `focus` | object |  | Focal point in the key art (0–1). Default: upper third of a layer named Motiv/sujeito/produto, else centre. |
| `outputFolder` | string |  |  |
| `exportFormat` | `png` · `jpg` · `webp` |  | Social exports are PNG by default (user rule). Default: `"png"`. |
| `quality` | integer |  |  |
| `organize` | boolean |  | Group related layers by meaning in each artboard (ps_organize_layers) before exporting. Default: `true`. |

## `ps_audit_document`

Check a Photoshop piece before delivery: canvas vs format, RGB/sRGB/8-bit, text outside the format's safe zone (story bars, reels buttons, thumbnail duration badge), text contrast measured against the real background under each text layer (WCAG 4.5:1, 3:1 for large text), text too small on a phone, layers with default names, empty and hidden layers. Returns findings by severity. The format is guessed from the aspect unless given.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  |  |
| `minContrast` | number |  |  |
| `sampleBackground` | boolean |  |  Default: `true`. |
| `maxTextLayers` | integer |  |  Default: `12`. |

## `ps_list_fonts`

List installed fonts with the PostScript names Photoshop text tools expect (search by family, style or name, e.g. 'cormorant', 'dm sans medium').

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `search` | string |  |  |
| `limit` | integer |  |  Default: `200`. |

## `ps_place_file`

Place an image, PDF, AI or PSD file as a Smart Object layer (embedded, or linked), optionally fitted into a box (x/y = top-left in px; fit contain/cover/width/height) and renamed, inside a group or artboard (into), optionally cut out (cutout: Select Subject as a mask). Bounds are those of the visible pixels. Swap its contents later with ps_smart_object replaceContents.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string | yes | Absolute path. |
| `name` | string |  |  |
| `x` | number |  |  |
| `y` | number |  |  |
| `width` | number |  |  |
| `height` | number |  |  |
| `fit` | `contain` · `cover` · `width` · `height` · `none` |  |  |
| `linked` | boolean |  |  Default: `false`. |
| `into` | string |  | Group or artboard that receives the layer (on top of it). |
| `cutout` | boolean or `selectSubject` · `removeBackground` |  | Cut the subject out as a layer mask right after placing (true = Select Subject, no generative credits). Best with an asset generated on a plain background in the scene's main colour. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_list_actions`

List every Action set and Action loaded in Photoshop's Actions panel (including the user's own .atn sets).

No parameters.

## `ps_play_action`

Play an Action from the Actions panel by set and action name (as listed by ps_list_actions).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `setName` | string | yes |  |
| `actionName` | string | yes |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_batch_play`

Photoshop escape hatch: run raw actionJSON descriptors (batchPlay format). Reaches anything Photoshop can record as an action (filters, adjustments, styles, smart objects, menu commands). Runs on the UXP panel, and on ExtendScript (CEP / COM) through a built-in actionJSON → ActionDescriptor converter. File paths may be plain absolute paths in {_path}. Check 'errorCount': failures come back as { _obj: 'error' } entries.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `descriptors` | object[] | yes | Array of batchPlay ActionDescriptor objects (each having _obj, _target, etc.). |
| `options` | object |  |  Default: `{"synchronousExecution":false}`. |
| `commandName` | string |  |  Default: `"MCP BatchPlay"`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_execute_uxp_script`

Photoshop UXP escape hatch: execute arbitrary async JavaScript inside Photoshop's UXP environment with `app`, `core`, `action`, `batchPlay`, `uxp`, `constants` and `executionContext` in scope, inside an executeAsModal block. Requires the Photoshop UXP panel.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `code` | string | yes | JavaScript async body to execute. You can use `app`, `core`, `action`, `uxp`, and `return` any JSON-serializable value. |
| `commandName` | string |  |  Default: `"MCP UXP Script"`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_execute_extendscript`

Photoshop ExtendScript escape hatch: execute arbitrary .jsx (ES3) code in Photoshop. Runs through the CEP panel or, with no panel at all, through Windows COM DoJavaScript (the UXP panel cannot run ExtendScript, so the command is routed past it automatically).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `code` | string | yes | ExtendScript (ES3) code to evaluate in Photoshop. The last evaluated expression is returned. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_recolor_object`

Recolour an object that already has colour (shirt, product, wall) the controllable way: one masked group with three separate adjustments — hue (solid fill in Hue blend mode), saturation (Hue/Saturation) and luminosity (Curves on RGB). Avoids the Color blend mode, which over-saturates. Give a mask PNG (white = object) or select the object first.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `color` | string | yes | Target colour '#RRGGBB' (only its hue is used). |
| `saturation` | integer |  | Hue/Saturation saturation, e.g. -33 for red fabric to brand purple. |
| `curve` | number[][] |  | RGB curve points [[in,out],…], e.g. [[0,0],[125,105],[255,231]] to darken. |
| `maskPath` | string |  | PNG with the object in white (same size as the document). |
| `feather` | number |  | Mask feather in px (2 is a good start; dilate the mask 2–3 px first to avoid a fringe). |
| `groupName` | string |  |  |

## `ps_blend_if`

Blend If (Layer Style > Blending Options) on a layer: split the underlying-layer black/white sliders so shadows and texture of what is below show through — e.g. a white logo on fabric: opacity 90, underlyingBlack [15, 75]. Not readable through layer 'get'; set it here.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `layerName` | string | yes |  |
| `underlyingBlack` | integer[] |  |  |
| `underlyingWhite` | integer[] |  |  |
| `thisBlack` | integer[] |  |  |
| `thisWhite` | integer[] |  |  |
| `opacity` | number |  |  |

## `ps_center_text_in_shape`

Centres a text layer inside a shape layer (button, pill, tag, card) by the CAP HEIGHT of the text, which is how the eye reads it: the ink box of a line with descenders or accents sits off-centre. Multi-line point text is centred from the first cap top to the last baseline; paragraph text falls back to the ink box. Returns the space left on each side; offsetY nudges it optically. With layerNames it centres a set of layers on both axes (block of lines, price phrase).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `textLayerName` | string |  |  |
| `textLayerId` | integer |  |  |
| `shapeLayerName` | string |  |  |
| `shapeLayerId` | integer |  |  |
| `mode` | `capHeight` · `ink` |  |  Default: `"capHeight"`. |
| `horizontal` | boolean |  |  Default: `true`. |
| `vertical` | boolean |  |  Default: `true`. |
| `offsetX` | number |  | Extra px to the right (optical adjustment). |
| `offsetY` | number |  | Extra px downwards (optical adjustment). |
| `layerNames` | string[] |  | Centre a SET as one (a text block of several layers, a price, icon + text): the box around their ink goes to the centre of the shape, measured without effects; the layers keep their positions relative to each other. |

## `ps_recipe_motion_trail`

Speed on an object (icon, product, ball): turns the layer into a Smart Object, puts a motion-blurred copy behind it shifted back along the movement (the trail) and a light motion blur on the object itself. The source asset should be sharp (no blur baked in by the image generator): the blur is done here, editable as Smart Filters.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `layerName` | string | yes |  |
| `angle` | number |  | Direction of the movement in degrees (0 = horizontal). Default: `0`. |
| `distance` | number |  | Trail blur distance, px. Default: `90`. |
| `offset` | number |  | Trail shift in px along the angle (negative = the other side). Default: `30`. |
| `trailOpacity` | number |  |  Default: `85`. |
| `selfBlur` | number |  | Light blur on the object itself (0 = sharp). Default: `12`. |

## `ps_recipe_price_tag`

A price set as one phrase ("PLANOS A PARTIR DE R$ 59,90/mês"): creates the text layers in the shape's artboard, puts the currency, cents and period at the same distance from the value as the gap between its own digits (cents on top, period on the baseline), the label a line gap above, and centres the set in the shape (measured without its shadow).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `shapeLayerName` | string | yes | Card/shape that holds the price. |
| `value` | string | yes | Main number, e.g. '59'. |
| `currency` | string |  |  Default: `"R$"`. |
| `cents` | string |  | e.g. ',90'. |
| `period` | string |  | e.g. '/mês'. |
| `label` | string |  | e.g. 'PLANOS A PARTIR DE'. |
| `valueSize` | number |  | px. Default: `120`. |
| `fonts` | object |  | PostScript names (default Poppins ExtraBold/SemiBold/Bold/Medium). |
| `accentColor` | string |  |  Default: `"#F26A1B"`. |
| `mutedColor` | string |  |  Default: `"#6B6B6B"`. |
| `namePrefix` | string |  |  Default: `"Preco"`. |

## `ps_place_logo`

Places the brand logo (PNG/SVG/AI/PSD file from the kit) as a Smart Object in a corner of the document or of one artboard, sized as a fraction of the width and kept away from the edges by the house margin (default 18 % wide, margin 6 % of the short side).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `filePath` | string | yes | Logo file (use the version for the background: light logo on dark art and the reverse). |
| `artboard` | string |  | Artboard name (default: the whole document). |
| `corner` | `top-left` · `top-center` · `top-right` · `middle-left` · `middle-center` · `middle-right` · `bottom-left` · `bottom-center` · `bottom-right` |  |  Default: `"bottom-right"`. |
| `widthFraction` | number |  | Logo width as a fraction of the area width (default 0.18). |
| `width` | number |  | Logo width in px (wins over widthFraction). |
| `maxHeightFraction` | number |  |  |
| `marginFraction` | number |  | Margin as a fraction of the short side (default 0.06). |
| `margin` | number |  | Margin in px (wins over marginFraction). |
| `opacity` | number |  |  |
| `name` | string |  |  |

## `ps_create_shape`

Live shape layer: rounded rectangle (buttons, badges, cards), rectangle or ellipse, with an editable fill colour. Position and size in pixels (top-left x, y). The corner radius stays editable in Properties; radius = height / 2 makes a pill button.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `shape` | `rounded` · `rectangle` · `ellipse` |  | Default rounded. |
| `x` | number | yes |  |
| `y` | number | yes |  |
| `width` | number | yes |  |
| `height` | number | yes |  |
| `radius` | number |  | Corner radius in px (rounded); capped at half the smaller side. |
| `color` | string |  | '#RRGGBB' (default black). |
| `opacity` | number |  |  |
| `name` | string |  |  |

## `ps_recipe_remove_background`

Recipe: cut out the subject of a photo in one call. Works on a duplicate of the whole document: one layer turned into a Smart Object, Photoshop's Remove Background (or Select Subject) applied as an editable layer mask, optional solid background colour and crop to the subject with padding, PNG with transparency by default. Returns the subject box and coverage with warnings (nothing removed, tiny subject) and a preview. Hair and glass edges still need Select and Mask by hand.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string |  | Image file to open (closed again unchanged). Default: documentName or the active document. |
| `documentName` | string |  |  |
| `method` | `removeBackground` · `selectSubject` |  | Default removeBackground (falls back to selectSubject). |
| `smartObject` | boolean |  | Convert to Smart Object first (default true). |
| `background` | string |  | '#RRGGBB' fill layer under the subject; default none (transparent). |
| `cropToSubject` | boolean |  | Trim to the subject (less empty transparent area: easier to edit after placing in Illustrator or InDesign). Leave off when the full frame must line up with the original photo. |
| `closeAfter` | boolean |  | With outputPath: close the working copy after writing the file. |
| `padding` | number |  | Pixels around the subject when cropping (default 0). |
| `outputPath` | string |  | Image file to write (extension optional). PNG by default. |
| `format` | `png` · `jpg` · `webp` |  |  Default: `"png"`. |
| `quality` | integer |  |  |
| `psdPath` | string |  | Also save the layered result as a PSD copy. |

## `ps_recipe_pop_out`

Recipe: 'out of bounds' / pop-out portrait in one call (also asked for as: person coming out of a circle, breaking the frame, 3D pop-out). Works on a duplicate of the document, or in the document itself on a named layer (inPlace / layerName) when the photo is part of a layout in progress. Cuts the subject out, puts a shape behind it (circle by default), clips the subject to the shape so the shape crops the body, then adds an unclipped copy of the subject whose mask hides everything below a cut line: the head and shoulders stick out of the shape. Layers, in one group: Subject top, Subject (clipped), Shape — all editable; move the Shape or repaint the masks to adjust. By default the shape is 1.5× the subject's width, centred on it, with its top 22 % of its height below the top of the subject, and the cut line at the middle of the shape. If an arm or object leaves the shape below the cut line it is cropped by the shape: lower cutAt or widen the shape. Returns the geometry and a preview.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string |  | Image file to open (closed again unchanged). Default: documentName or the active document. |
| `documentName` | string |  |  |
| `inPlace` | boolean |  | Build it in the open document itself, on the active layer or the one named, keeping its place in the stack (the photo inside a layout in progress). Default: work on a duplicate. |
| `layerName` | string |  | Photo layer to use (implies inPlace). |
| `layerId` | integer |  |  |
| `cutout` | `auto` · `yes` · `no` |  | auto: keep a layer mask that is already there, else remove the background; no: take the layer as it is (already transparent). |
| `keepBackground` | boolean |  | Show the original photo, background included, inside the shape (the top copy stays cut out). |
| `method` | `removeBackground` · `selectSubject` |  | Cut-out method. Default removeBackground (falls back to selectSubject). |
| `shape` | `circle` · `ellipse` · `rectangle` · `roundedRectangle` |  | Default circle. |
| `shapeColor` | string |  | '#RRGGBB' fill of the shape. |
| `shapeBounds` | object |  | Exact box of the shape in px. Default: derived from the subject (shapeScale, overflow). |
| `shapeScale` | number |  | Shape width as a multiple of the subject's width (default 1.5). |
| `shapeAspect` | number |  | Height / width for ellipse and rectangles (default 1). Ignored for circle. |
| `radius` | number |  | Corner radius in px for roundedRectangle. |
| `overflow` | number |  | How far the subject sticks out above the shape, as a share of the shape's height (default 0.22). |
| `cutAt` | number |  | Cut line of the top copy, 0 = top of the shape, 1 = bottom (default 0.5). Above it the subject may leave the shape; below it the shape crops it. |
| `background` | string |  | '#RRGGBB' fill layer under everything; default none (transparent). |
| `groupName` | string |  |  |
| `outputPath` | string |  | Image file to write (extension optional). PNG by default. |
| `format` | `png` · `jpg` · `webp` |  |  Default: `"png"`. |
| `quality` | integer |  |  |
| `psdPath` | string |  | Also save the layered result as a PSD copy. |

## `ps_recipe_product_shot`

Recipe: product photo → finished product shot in one call. Cuts the product out (skipped when the file already has transparency), opens a new document in the format (default square 1:1) with a radial-gradient or solid background from the brand kit, fits the product as a Smart Object inside the safe area (resting on the lower part by default) and adds a soft contact shadow. Layers: Produto, Sombra, Fundo — all editable. PNG by default.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string |  | Image file to open (closed again unchanged). Default: documentName or the active document. |
| `documentName` | string |  |  |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Canvas format (default square1x1). |
| `width` | integer |  | Custom canvas width in px (with height). |
| `height` | integer |  |  |
| `kitPath` | string |  | kit-de-marca.json: the surface colour becomes the background. Or 'estilo:<id>' for a style family of skills/_shared/estilos.json (e.g. estilo:suico). |
| `background` | string |  | '#RRGGBB' background (overrides the kit). |
| `backgroundStyle` | `solid` · `gradient` |  | Default gradient (lighter centre). |
| `cutout` | `auto` · `yes` · `no` |  | auto: cut out unless the image already has transparency. |
| `method` | `removeBackground` · `selectSubject` |  |  |
| `fill` | number |  | Share of the safe area the product may take (default 0.72). |
| `anchor` | `floor` · `center` |  | floor: product rests on the lower part (default); center. |
| `shadow` | `contact` · `none` |  |  |
| `shadowOpacity` | number |  |  |
| `documentTitle` | string |  |  |
| `outputPath` | string |  | Image file to write (extension optional). PNG by default. |
| `exportFormat` | `png` · `jpg` · `webp` |  |  Default: `"png"`. |
| `quality` | integer |  |  |
| `psdPath` | string |  | Also save the layered result as a PSD copy. |

## `ps_create_path_shape`

One shape layer made of several components combined with Photoshop's shape modes (Combine Shapes = add, Subtract Front Shape = subtract, Intersect, Exclude), like drawing with the shape tools in those modes: an abstract 'window' of rounded rectangles joined and cut, a speech bubble (rounded rect + tail), a frame with a hole. Also open paths (polyline) for lines with a stroke and no fill. polygon: the outline as points with a radius per vertex, so EVERY corner is rounded (adding/subtracting rounded rectangles leaves pointed corners where the shapes meet). The components stay live. Clip a photo to it for a window.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `items` | object[] | yes | Components in order (document px, top-left origin). |
| `fill` | string or null |  | null = no fill (outline or line only). Default: `"#FFFFFF"`. |
| `stroke` | object |  |  |
| `name` | string |  |  |
| `aboveLayer` | string |  | Create right above this layer (puts it in that layer's group/artboard). |
| `artboard` | string |  | Look for aboveLayer only inside this artboard. |
| `opacity` | number |  |  |
| `fillOpacity` | number |  |  |
| `blendMode` | string |  |  |

## `ps_recipe_callout`

Callout line from a tag/label to a point on the subject, like the Pen tool in Shape mode: an angled run then a straight run (give the points), stroke only (2 px), and a double dot at one end (ring 18 px with a 1 px stroke at 90 % + filled dot 10 px). groupWith puts the line, the dots and the tag layers in one group (one group per tag inside the tags group).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `points` | number[][] | yes | [[x,y], ...] in document px, e.g. tag edge → elbow → point on the subject. |
| `dotAt` | `start` · `end` |  |  Default: `"end"`. |
| `name` | string | yes | Base name: 'Linha <name>', 'Ponto <name>', 'Ponto <name> anel'. |
| `color` | string |  |  Default: `"#FFFFFF"`. |
| `lineWidth` | number |  |  Default: `2`. |
| `ringDiameter` | number |  |  Default: `18`. |
| `dotDiameter` | number |  |  Default: `10`. |
| `aboveLayer` | string |  |  |
| `artboard` | string |  |  |
| `groupWith` | string[] |  | Tag layers (glass, circle, icon, text) to group with the line and the dots. |
| `groupName` | string |  |  |

## `ps_group_layers`

Group the named layers into a new group where they are (inside their artboard or group), e.g. one group per tag with its line and dots inside the 'Tags' group. Same names in several artboards: pass artboard.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `layerNames` | string[] |  |  |
| `layerIds` | integer[] |  |  |
| `groupName` | string | yes |  |
| `artboard` | string |  |  |

## `ps_recipe_gradient_background`

Background of an artboard as a rectangle of the artboard's size + Gradient Overlay (radial by default). Unlike a gradient fill layer it does not shift when the artboard is duplicated to another format. Optional sun: a sharp disc (blur 0-1 px) in the centre colour, visible because the gradient is darker outside it. Measure inside the sun, just outside and in the corners.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `artboard` | string | yes |  |
| `stops` | object[] |  | Default red: #D8060A 0 · #B00206 39 · #8A0106 73 · #6A0105 100. |
| `type` | `radial` · `linear` |  |  Default: `"radial"`. |
| `angle` | number |  |  Default: `90`. |
| `scale` | number |  |  Default: `105`. |
| `offsetX` | number |  | % of the layer. Default: `0`. |
| `offsetY` | number |  | % of the layer (negative = up). Default: `-12`. |
| `name` | string |  |  |
| `sun` | object |  |  |

## `ps_recipe_vignette`

Vignette that values the subject: selects what keeps its tone (an ellipse, or the subject expanded), inverts, adds an adjustment layer on the rest (Hue/Saturation lightness by default, or Curves / Levels) and softens the edge with the mask's Feather (non-destructive; default ~5.5 % of the short side, at least 60 px — 80 px on 1080x1440). It should rarely be noticed; it can be strong as long as the shape cannot be seen. Put it above the background/photo layers and below texts and cards. It darkens the background only: by default a cutout copy of the subject goes right above it.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `artboard` | string |  |  |
| `aboveLayer` | string |  | Create right above this layer (e.g. the background photo). |
| `shape` | `ellipse` · `subject` |  |  Default: `"ellipse"`. |
| `bounds` | object |  | ellipse: box in document px (default: 76 % x 70 % of the artboard, a bit above the centre). |
| `subjectLayer` | string |  | shape subject: the photo layer to select the subject from (default aboveLayer). |
| `expand` | number |  | shape subject: grow the selection so the subject sits inside the light area (default 60). |
| `adjustment` | `hueSaturation` · `curves` · `levels` |  |  Default: `"hueSaturation"`. |
| `amount` | number |  | hueSaturation: lightness −amount; curves/levels: how much darker. Default: `42`. |
| `saturation` | number |  | hueSaturation: also change saturation outside the subject. |
| `feather` | number |  | Mask feather in px (60+; bigger files need more). |
| `name` | string |  |  |
| `protectSubject` | boolean |  | Cutout copy of the subject (from subjectLayer/aboveLayer) right above the vignette, so only the background darkens. false only when a cutout already sits above. Default: `true`. |
| `subjectName` | string |  | Name of the subject copy (default 'Assunto sobre a vinheta'). |

## `ps_recipe_background_blur_clean`

Blur a photo's background without a halo around the people: selects the subject on the scene layer, expands it (~10 px), removes the people from a copy with Content-Aware Fill (local, no generative credits), turns it into a Smart Object with a Gaussian Blur, and puts the subject cutout from the original on top. The original scene stays hidden below. Never blur a scene that still has the subject in it when a cutout of that subject sits on top: that is what makes the halo. method remove uses Photoshop's Remove tool instead (better fill, may spend generative credits: only with the person's consent; two steps, the person clicks Remove between them).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `documentName` | string |  |  |
| `layerName` | string | yes | The scene/photo layer. |
| `artboard` | string |  |  |
| `expand` | number |  |  Default: `10`. |
| `radius` | number |  | Gaussian blur radius, px. Default: `12`. |
| `subjectName` | string |  |  |
| `addSubject` | boolean |  | false when the document already has the subject cutout on top (a pop-out copy). Default: `true`. |
| `method` | `contentAware` · `remove` |  | contentAware: Content-Aware Fill, local and free (default). remove: Photoshop's Remove tool (AI, better fill) — may spend the person's generative credits: ASK FIRST. Default: `"contentAware"`. |
| `allowGenerativeCredits` | boolean |  | method remove: true only after the person agreed to spend credits. |
| `step` | `prepare` · `finish` |  | method remove: 'prepare' hides the layers above and selects the subject; the person clicks Remove; 'finish' stamps, blurs and restores. |
| `hiddenLayerIds` | integer[] |  | method remove, finish: the ids 'prepare' returned. |
| `editsLayerName` | string |  | method remove, finish: the layer Remove created (default 'Remove tool edits'). |

## `ps_recipe_parallax_planes`

Splits one photo into planes for a 2.5D parallax (then ae_parallax_scene): split 'ceu' = sky and ground (Select Sky), 'sujeito' = person or object and the scene behind it (Select Subject), 'ceu-e-sujeito' = three planes. The plane behind each cut gets the hole filled with Content-Aware Fill (local, no generative credits), so the camera move never shows an empty area. Saves each plane as a PNG with transparency in a folder next to the photo and returns them with suggested depths, ready for ae_parallax_scene. Works on a copy: the photo file is not changed. For real photos and AI photos (landscape, street, portrait in a place), not drawings.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `path` | string | yes | The photo (JPEG, PNG, TIFF, PSD). |
| `split` | `ceu` · `sujeito` · `ceu-e-sujeito` |  |  Default: `"ceu"`. |
| `outDir` | string |  | Folder for the PNGs (default: <photo>_planos next to the photo). |
| `keepOpen` | boolean |  | Leave the working document open to look at the layers. Default: `false`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_recipe_sticker`

Recipe: die-cut sticker from a photo or PNG. Cuts the subject out (skipped when the file already has transparency), adds a smooth white border that follows the outline with rounded corners (expanded and smoothed selection on its own layer, not a bumpy stroke), a soft shadow and an optional tilt. Transparent PNG by default. Layers: Adesivo (Smart Object), Borda.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string |  | Image to open (closed again unchanged). Default: documentName or the active document. |
| `documentName` | string |  |  |
| `cutout` | `auto` · `yes` · `no` |  |  |
| `method` | `removeBackground` · `selectSubject` |  |  |
| `border` | number |  | Border width in px (default 3.5 % of the subject's long side). |
| `borderColor` | string |  | '#RRGGBB' (default white). |
| `roundness` | number |  | Corner smoothing as a multiple of the border (default 0.8). |
| `shadow` | boolean |  | Soft drop shadow under the border (default true). |
| `shadowOpacity` | number |  |  |
| `rotate` | number |  | Tilt in degrees (e.g. -6) for a stuck-on look. |
| `documentTitle` | string |  |  |
| `closeAfter` | boolean |  | With outputPath: close the sticker document after writing the file. |
| `maxSide` | integer |  | Longest side of the photo before cutting, px (default 2000: a camera photo would make a huge sticker; 0 keeps the size). |
| `outputPath` | string |  | Image file to write (extension optional). PNG by default. |
| `format` | `png` · `jpg` · `webp` |  |  Default: `"png"`. |
| `quality` | integer |  |  |
| `psdPath` | string |  | Also save the layered result as a PSD copy. |

## `ps_recipe_poster`

Recipe: a finished poster in one of 8 styles, as an editable document: boldType (giant type, one word per line), popColor (bright flat colours, circles, cut-out subject, CTA pill), retroPrint (cream paper, frame, photo in a circle, grain), surreal3D (pastel gradient, shaded spheres, floating subject), splash (dark, colour burst or your splash PNG, heavy tilted title), darkPremium (black, gold halo, reflection, serif), editorial (big photo, serif headline, rule, details) and monoMagazine (full-bleed black-and-white photo, masthead, cover lines). Text is fitted into its box (wrapped and shrunk, warns when it cannot fit). Colours and fonts come from the style, or from a brand kit / style family (kitPath). Pass a photo for the image (cut out automatically where the style needs it). Returns the layers, warnings (missing font, text overflow) and a preview.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `style` | `boldType` · `popColor` · `retroPrint` · `surreal3D` · `splash` · `darkPremium` · `editorial` · `monoMagazine` | yes |  |
| `title` | string | yes |  |
| `subtitle` | string |  |  |
| `details` | string[] |  | Lines such as date, place, price. |
| `cta` | string |  |  |
| `imagePath` | string |  |  |
| `cutout` | boolean |  | false: place the photo whole, no cut-out. Use for landscapes and photos without a clear subject (Photoshop stops on a blocking alert otherwise). |
| `splashPath` | string |  | splash style: a splash/explosion PNG with transparency to put behind the subject (else coloured drops). |
| `format` | string |  | Canvas: feed3x4, feed4x5, square1x1, story9x16, reelsCover, link191, youtubeThumb, landscape16x9, a4, a3, a5 (default feed4x5). a3/a4/a5 at 300 ppi. |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `kitPath` | string |  | kit-de-marca.json or 'estilo:<id>' (skills/_shared/estilos.json): overrides the style's colours and fonts. |
| `colors` | object |  |  |
| `fonts` | object |  | PostScript or display names (e.g. 'Montserrat ExtraBold'). |
| `documentTitle` | string |  |  |
| `outputPath` | string |  | Image file to write (extension optional). PNG by default. |
| `exportFormat` | `png` · `jpg` · `webp` |  |  Default: `"png"`. |
| `quality` | integer |  |  |
| `psdPath` | string |  | Also save the layered result as a PSD copy. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_recipe_product_scene`

Recipe: product photo → product in a scene, editable: flatLay (top view on a solid surface, soft even shadow, light grain), floatingSplash (product floating and tilted, colour glow, drops or your splash PNG, shadow far below), windowShadow (warm wall, window-blind light falling over product and background) and premiumHalo (dark gradient, coloured halo, reflection). Builds on ps_recipe_product_shot (cut-out, Smart Object, safe area) and adds the scene layers. Real liquid splashes need a splash PNG (stock) — generative fill spends credits and is not used here.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string |  |  |
| `documentName` | string |  |  |
| `scene` | `flatLay` · `floatingSplash` · `windowShadow` · `premiumHalo` | yes |  |
| `format` | `feed3x4` · `feed4x5` · `square1x1` · `story9x16` · `reelsCover` · `link191` · `youtubeThumb` · `landscape16x9` |  | Default square1x1. |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `background` | string |  | '#RRGGBB' (default per scene). |
| `accent` | string |  | '#RRGGBB' glow / drops / halo colour (default the kit's accent, else per scene). |
| `kitPath` | string |  |  |
| `splashPath` | string |  |  |
| `cutout` | `auto` · `yes` · `no` |  |  |
| `documentTitle` | string |  |  |
| `outputPath` | string |  | Image file to write (extension optional). PNG by default. |
| `exportFormat` | `png` · `jpg` · `webp` |  |  Default: `"png"`. |
| `quality` | integer |  |  |
| `psdPath` | string |  | Also save the layered result as a PSD copy. |

## `ps_recipe_marketplace_cards`

Recipe: one product photo → the main image for each marketplace by its rules (Mercado Livre 1200 px, Shopee 1024 px, Amazon 2000 px; pure white background, product centred and sized to the required share of the frame, no text or logo) and checks each file (size, product share). Optional secondary info card with headline and benefits (allowed from the 2nd image on). Writes JPGs to outputFolder; the source is not changed. Rules checked 18/12/2026 — they change: re-check the help pages.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string |  |  |
| `documentName` | string |  |  |
| `marketplaces` | `mercadolivre` · `shopee` · `amazon`[] |  |  Default: `["mercadolivre","shopee","amazon"]`. |
| `outputFolder` | string | yes |  |
| `baseName` | string |  | File name prefix (default the source name). Amazon prefers the product id (ASIN/EAN) as the name. |
| `cutout` | `auto` · `yes` · `no` |  |  |
| `benefits` | string[] |  | Info card: up to 6 short benefits. |
| `headline` | string |  |  |
| `kitPath` | string |  |  |
| `keepOpen` | boolean |  | Leave the documents open (default: closed after writing). |
| `quality` | integer |  |  Default: `90`. |

## `ps_recipe_before_after`

Recipe: before/after image from two photos: sideBySide (halves), split (same framing, the after photo shown on the right of a divider with a handle — for retouch, colour grading, cleaning) or stacked (top/bottom, for stories). Both photos are Smart Objects clipped to frames (move or rescale them to line up), with optional ANTES/DEPOIS pills.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `beforePath` | string | yes |  |
| `afterPath` | string | yes |  |
| `layout` | `sideBySide` · `split` · `stacked` |  |  Default: `"split"`. |
| `format` | string |  | Default square1x1 (story9x16 suits stacked). |
| `width` | integer |  |  |
| `height` | integer |  |  |
| `labels` | string[] |  |  Default: `["Antes","Depois"]`. |
| `showLabels` | boolean |  |  Default: `true`. |
| `labelColor` | string |  |  Default: `"#111111"`. |
| `labelText` | string |  |  Default: `"#FFFFFF"`. |
| `divider` | string |  |  Default: `"#FFFFFF"`. |
| `font` | string |  |  Default: `"Arial-BoldMT"`. |
| `documentTitle` | string |  |  |
| `outputPath` | string |  | Image file to write (extension optional). PNG by default. |
| `exportFormat` | `png` · `jpg` · `webp` |  |  Default: `"png"`. |
| `quality` | integer |  |  |
| `psdPath` | string |  | Also save the layered result as a PSD copy. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_recipe_batch_watermark`

Recipe: watermark every image of a folder (or a file list) with a logo file or a text — corner, centre or tiled diagonally — and write copies to ANOTHER folder (refused when it is the originals' folder; existing outputs are skipped unless overwrite). The originals are opened and closed without saving. Runs in chunks of 8 files.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `inputFolder` | string |  |  |
| `files` | string[] |  |  |
| `outputFolder` | string | yes |  |
| `logoPath` | string |  | PNG/SVG/AI logo (the light version, for dark or busy photos). |
| `logoPathDark` | string |  | Dark version of the logo: used on photos whose corner is light (measured per photo). |
| `text` | string |  | Text watermark (when there is no logo), e.g. '© Studio 2026'. |
| `font` | string |  |  |
| `color` | string |  | '#RRGGBB', or 'auto' (default): white on dark corners, near-black on light ones, per photo. Default: `"auto"`. |
| `position` | `top-left` · `top-right` · `bottom-left` · `bottom-right` · `center` · `tile` |  |  Default: `"bottom-right"`. |
| `size` | number |  | Logo width as a share of the image width (default 0.18); text height as a share of the short side (default 0.045). |
| `opacity` | number |  |  Default: `60`. |
| `margin` | number |  | Share of the short side (default 0.04). |
| `angle` | number |  | tile: rotation (default -30). |
| `format` | `same` · `jpg` · `png` |  |  Default: `"same"`. |
| `quality` | integer |  |  Default: `90`. |
| `suffix` | string |  |  Default: `""`. |
| `overwrite` | boolean |  |  Default: `false`. |
| `maxFiles` | integer |  |  Default: `500`. |
| `maxSide` | integer |  | Also shrink the copies to this longest side, px (e.g. 2048 for the web; default keeps the size). |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_recipe_batch_mockup`

Recipe: one mockup PSD → one image per design. Replaces the contents of the mockup's Smart Object (by name, else the first one) with each file of a folder and exports a JPG/PNG per design to outputFolder. The mockup is opened and closed without saving (or, when it is an open document, put back to its state). Designs should have the Smart Object's proportions.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `mockupPath` | string |  | Mockup PSD/PSB. Or documentName of an open mockup. |
| `documentName` | string |  |  |
| `layerName` | string |  | Smart Object that receives the design. |
| `inputFolder` | string |  |  |
| `files` | string[] |  |  |
| `outputFolder` | string | yes |  |
| `format` | `jpg` · `png` |  |  Default: `"jpg"`. |
| `quality` | integer |  |  Default: `90`. |
| `suffix` | string |  |  Default: `"_mockup"`. |
| `overwrite` | boolean |  |  Default: `false`. |
| `maxFiles` | integer |  |  Default: `300`. |

## `ps_recipe_id_photo`

Recipe: ID photo from a portrait: cuts the person out, finds the top of the head and the chin from the outline (the neck is the narrowest run below the head), scales so the head has the preset's height, centres it, puts a plain background and writes a 300 ppi JPG, plus a print sheet (10x15 cm) with as many copies as fit and light cut lines. Presets: 3x4 (Brazilian documents), 35x45 (ICAO passport/visa), 5x7, 2x2in (USA). Two calls: the first only measures and returns a picture of the head with the estimated top (red) and chin (blue) lines and grey ticks labelled in source px; look at it (the outline cannot see a chin behind a beard or a neck as wide as the jaw), then call again with chinY/crownY read from the ticks, or confirmHead: true if the lines are right. Official rules (expression, glasses, lighting) are the person's to check; Brazilian passports are photographed at the PF.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `filePath` | string |  |  |
| `documentName` | string |  |  |
| `preset` | `3x4` · `5x7` · `35x45` · `2x2in` |  |  Default: `"3x4"`. |
| `custom` | object |  |  |
| `dpi` | integer |  |  Default: `300`. |
| `background` | string |  |  Default: `"#FFFFFF"`. |
| `crownY` | number |  | Top of the head in the source photo, px (overrides the estimate). |
| `chinY` | number |  | Chin in the source photo, px. |
| `outputPath` | string |  |  |
| `sheet` | `none` · `10x15` · `13x18` |  |  Default: `"10x15"`. |
| `sheetPath` | string |  | Default: outputPath with '_folha'. |
| `method` | `removeBackground` · `selectSubject` |  |  |
| `confirmHead` | boolean |  | true: build with the estimated lines without the check picture (batch, or after you checked them). |

## `ps_image_stack`

Image stack from several shots of the same scene (tripod or hand-held; aligned automatically): median removes people and cars that move between shots (5+ shots work best) and cleans noise, mean smooths noise and water, focus blends a focus series (Auto-Blend, seamless tones) and exposure blends brackets (darkest shot only in the highlights, brightest only in the shadows, editable masks). Opens the files, builds a new document; the files are not changed.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `files` | string[] |  |  |
| `inputFolder` | string |  |  |
| `mode` | `median` · `mean` · `focus` · `exposure` · `layers` |  |  Default: `"median"`. |
| `align` | boolean |  |  Default: `true`. |
| `cropEdges` | boolean |  | After auto-align, crop to the area every shot covers (no transparent or ghosted edges). Default: `true`. |
| `documentTitle` | string |  |  |
| `outputPath` | string |  | Image file to write (extension optional). PNG by default. |
| `format` | `png` · `jpg` · `webp` |  |  Default: `"png"`. |
| `quality` | integer |  |  |
| `psdPath` | string |  | Also save the layered result as a PSD copy. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_recipe_app_screens`

Recipe: App Store / Google Play screenshots: one page per app screenshot with a headline (and subline) on a brand background and the screenshot in a drawn phone (or tablet) frame with rounded screen and shadow. Sizes: ios69 1320x2868, ios65 1284x2778, ipad13 2064x2752, android 1080x1920. Writes numbered files to outputFolder without transparency (the stores refuse alpha).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `screenshots` | string[] | yes |  |
| `headlines` | string[] |  | One per screenshot (short benefit, 2–5 words). |
| `sublines` | string[] |  |  |
| `platform` | `ios69` · `ios65` · `ipad13` · `android` |  |  Default: `"ios69"`. |
| `outputFolder` | string |  |  |
| `kitPath` | string |  |  |
| `background` | string |  |  |
| `background2` | string |  | Second colour for a vertical gradient. |
| `textColor` | string |  |  |
| `deviceColor` | string |  |  Default: `"#111111"`. |
| `fonts` | object |  |  |
| `format` | `png` · `jpg` |  |  Default: `"png"`. |
| `keepOpen` | boolean |  |  Default: `false`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_content_aware_fill`

AI, free (no generative credits; runs on this computer): Content-Aware Fill on a pixel layer — removes an object or fills a hole from the surrounding pixels. Area: the current selection, or bounds { x, y, width, height }; expand grows it a few px so no edge is left. Works on a copy of the layer by default (onCopy), so the original stays below.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `layerId` | integer |  |  |
| `layerName` | string |  | Pixel layer to fill (default: the active layer). |
| `artboard` | string |  |  |
| `bounds` | object |  | Area in document px (x/y = top-left). |
| `expand` | number |  | Grow the area by this many px before filling. Default: `4`. |
| `colorAdaptation` | boolean |  |  Default: `true`. |
| `onCopy` | boolean |  | Fill a duplicate named '<layer> (preenchido)'; false fills the layer itself. Default: `true`. |
| `newLayerName` | string |  |  |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_sky_replacement`

AI, free (no generative credits; runs on this computer): Edit > Sky Replacement on a photo layer. Detects the sky and puts in Photoshop's built-in blue sky, or your own image (skyFile). Result: an editable 'Sky Replacement Group' (sky, foreground lighting and colour layers, masks) above the photo, or a duplicate of the photo (output duplicateLayer).

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `layerId` | integer |  |  |
| `layerName` | string |  | Photo layer (default: the active layer). |
| `artboard` | string |  |  |
| `skyFile` | string |  | Absolute path of a sky image (jpg/png/psd). Default: built-in preset BlueSky001. |
| `presetId` | string |  | Advanced: id of a built-in sky preset (with presetName). |
| `presetName` | string |  |  |
| `shiftEdge` | number |  |  Default: `0`. |
| `fadeEdge` | number |  |  Default: `50`. |
| `brightness` | number |  |  Default: `0`. |
| `temperature` | number |  |  Default: `0`. |
| `lightingMode` | `multiply` · `screen` |  |  Default: `"multiply"`. |
| `lightingAdjustment` | number |  | Foreground lighting, %. Default: `50`. |
| `edgeLighting` | number |  |  Default: `0`. |
| `colorAdjustment` | number |  | Harmonize the foreground with the sky colour, %. Default: `50`. |
| `output` | `newLayers` · `duplicateLayer` |  |  Default: `"newLayers"`. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |

## `ps_generative`

AI with CREDITS (Adobe Firefly; spends the person's generative credits; needs an Adobe account with a plan that has them). ASK THE PERSON FIRST and send confirmCredits: true only after a yes. operation fill = Generative Fill with a prompt in the selection or bounds; remove = Generative Remove of what is selected; expand = Generative Expand (adds expandBy px on each side and fills them, optional prompt); generate = Generate Image in the selection/bounds or the whole canvas. The result is a Generative layer with variations in the Properties panel. For removing objects without credits use ps_content_aware_fill.

| Parameter | Type | Required | Description |
|---|---|:---:|---|
| `operation` | `fill` · `remove` · `expand` · `generate` | yes |  |
| `prompt` | string |  | Required for fill and generate; optional for expand; ignored for remove. |
| `bounds` | object |  | Area in document px (x/y = top-left). |
| `expand` | number |  | fill/remove: grow the selection by this many px. |
| `expandBy` | object |  | expand: px to add on each side. |
| `layerId` | integer |  |  |
| `layerName` | string |  |  |
| `waitMs` | integer |  | How long to wait for Firefly to finish. Default: `90000`. |
| `confirmCredits` | boolean |  | true only after the person agreed to spend generative credits on this. |
| `documentName` | string |  | Target document: the open file's name (e.g. 'Post.psd'), or its full path when two open files share a name. Required when more than one document is open in the app: commands never go to whatever document is in front. |
