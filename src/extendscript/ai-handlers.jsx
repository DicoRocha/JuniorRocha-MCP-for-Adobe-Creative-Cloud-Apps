/*
 * ai-handlers.jsx
 * Pure ECMAScript 3 ExtendScript handlers for Adobe Illustrator (CEP + Windows COM DoJavaScript + C++ ScriptMessage).
 */

function __aiMakeRgbColor(spec) {
  if (!spec) return null;
  var col = new RGBColor();
  if (typeof spec === "string") {
    var hex = spec.replace("#", "");
    col.red = parseInt(hex.substring(0, 2), 16) || 0;
    col.green = parseInt(hex.substring(2, 4), 16) || 0;
    col.blue = parseInt(hex.substring(4, 6), 16) || 0;
  } else {
    col.red = typeof spec.r === "number" ? spec.r : (spec[0] || 0);
    col.green = typeof spec.g === "number" ? spec.g : (spec[1] || 0);
    col.blue = typeof spec.b === "number" ? spec.b : (spec[2] || 0);
  }
  return col;
}

/** First file matching re inside folder (recursive). */
function __aiFindFirstFile(folder, re) {
  var items = folder.getFiles();
  for (var i = 0; i < items.length; i++) {
    if (items[i] instanceof Folder) {
      var deep = __aiFindFirstFile(items[i], re);
      if (deep) return deep;
    } else if (re.test(items[i].name)) {
      return items[i];
    }
  }
  return null;
}

/** Every file under a folder (recursive) whose name matches. */
function __aiFindAllFiles(folder, re, out) {
  out = out || [];
  var items = folder.getFiles();
  for (var i = 0; i < items.length; i++) {
    if (items[i] instanceof Folder) __aiFindAllFiles(items[i], re, out);
    else if (re.test(items[i].name)) out.push(items[i]);
  }
  return out;
}

/**
 * After a legacy export that re-targeted the document to the exported file, reopen the original
 * file so the next save does not overwrite the export or lose the .ai.
 */
function __aiRestoreDocPath(doc, original) {
  if (!original) return;
  var now = null;
  try {
    now = doc.fullName ? doc.fullName.fsName : null;
  } catch (_eNow) {}
  if (now && !__mcpSamePath(now, original.fsName)) {
    app.open(original);
    doc.close(SaveOptions.DONOTSAVECHANGES);
  }
}

/**
 * A PSD goes into Illustrator linked (author's rule 24/11/2026). When it must be embedded, its layers are flattened:
 * Photoshop import options are set to "flatten" for the embed and put back after (embedding a layered PSD with
 * "convert layers to objects" breaks the link to the master and can open the import dialog).
 */
function __aiEmbedFlat(placed) {
  var isPsd = false;
  try { isPsd = /\.(psd|psb)$/i.test(String(placed.file.name)); } catch (_eF) {}
  var opts = null, oldPreserve = null;
  if (isPsd) {
    try {
      opts = app.preferences.photoshopFileOptions;
      oldPreserve = opts.preserveLayers;
      opts.preserveLayers = false;
    } catch (_eO) { opts = null; }
  }
  try {
    placed.embed();
  } finally {
    if (opts) { try { opts.preserveLayers = oldPreserve; } catch (_eR) {} }
  }
}

function __aiRequireDoc() {
  if (!app.documents || app.documents.length === 0 || !app.activeDocument) {
    throw new Error("No active document in Adobe Illustrator.");
  }
  return app.activeDocument;
}

function __aiEncodeFileToBase64(fileObj) {
  if (!fileObj || !fileObj.exists) return null;
  // ExtendScript builds this string one character at a time: a photo-sized file blocks the app for minutes.
  // Past 300 KB return nothing; the server reads the file from disk (outputPath) instead.
  if (fileObj.length > 300000) return null;
  fileObj.encoding = "BINARY";
  if (!fileObj.open("r")) return null;
  var bin = fileObj.read();
  fileObj.close();

  var chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var out = "";
  var i = 0;
  var len = bin.length;
  while (i < len) {
    var c1 = bin.charCodeAt(i++) & 0xff;
    if (i === len) {
      out += chars.charAt(c1 >> 2);
      out += chars.charAt((c1 & 0x3) << 4);
      out += "==";
      break;
    }
    var c2 = bin.charCodeAt(i++) & 0xff;
    if (i === len) {
      out += chars.charAt(c1 >> 2);
      out += chars.charAt(((c1 & 0x3) << 4) | ((c2 & 0xf0) >> 4));
      out += chars.charAt((c2 & 0xf) << 2);
      out += "=";
      break;
    }
    var c3 = bin.charCodeAt(i++) & 0xff;
    out += chars.charAt(c1 >> 2);
    out += chars.charAt(((c1 & 0x3) << 4) | ((c2 & 0xf0) >> 4));
    out += chars.charAt(((c2 & 0xf) << 2) | ((c3 & 0xc0) >> 6));
    out += chars.charAt(c3 & 0x3f);
  }
  return out;
}

function __aiArtboardRect(doc, index) {
  var i = typeof index === "number" ? index : doc.artboards.getActiveArtboardIndex();
  return doc.artboards[i].artboardRect;
}

function __aiUuid(item) {
  try {
    return item.uuid ? String(item.uuid) : null;
  } catch (_e) {
    return null;
  }
}

/** Item summary in artboard coordinates: x/y = top-left corner measured from the artboard's top-left, y down. */
function __aiDescribeItem(item, rect) {
  var gb = item.geometricBounds;
  return {
    uuid: __aiUuid(item),
    name: String(item.name || ""),
    typename: String(item.typename),
    layer: item.layer ? String(item.layer.name) : null,
    x: gb[0] - rect[0],
    y: rect[1] - gb[1],
    width: gb[2] - gb[0],
    height: gb[1] - gb[3],
    hidden: Boolean(item.hidden),
    locked: Boolean(item.locked),
    opacity: item.opacity
  };
}

/**
 * Target items: uuids, itemNames, layerName, or the current selection. When the caller named items
 * that do not exist this throws instead of silently editing the selection.
 */
function __aiCollectItems(doc, params) {
  var out = [];
  var named = false;
  var i, j;
  if (params.uuids instanceof Array && params.uuids.length) {
    named = true;
    for (i = 0; i < params.uuids.length; i++) {
      var hit = null;
      try {
        hit = doc.getPageItemFromUuid(params.uuids[i]);
      } catch (_eU) {
        hit = null;
      }
      if (!hit) {
        for (j = 0; j < doc.pageItems.length; j++) {
          if (__aiUuid(doc.pageItems[j]) === String(params.uuids[i])) {
            hit = doc.pageItems[j];
            break;
          }
        }
      }
      if (hit) out.push(hit);
    }
  }
  if (params.itemNames instanceof Array && params.itemNames.length) {
    named = true;
    for (i = 0; i < params.itemNames.length; i++) {
      for (j = 0; j < doc.pageItems.length; j++) {
        if (doc.pageItems[j].name === params.itemNames[i]) out.push(doc.pageItems[j]);
      }
    }
  }
  if (params.layerName) {
    named = true;
    var lyr = doc.layers.getByName(params.layerName);
    for (i = 0; i < lyr.pageItems.length; i++) out.push(lyr.pageItems[i]);
  }
  if (!named && params.useSelection !== false && doc.selection && doc.selection.length) {
    for (i = 0; i < doc.selection.length; i++) out.push(doc.selection[i]);
  }
  if (out.length === 0) {
    throw new Error(named
      ? "No item matches the given uuids / itemNames / layerName. Use ai_find_objects."
      : "No target items: give uuids, itemNames or layerName, or select objects in Illustrator.");
  }
  return out;
}

function __aiSelectOnly(doc, items) {
  doc.selection = null;
  for (var i = 0; i < items.length; i++) items[i].selected = true;
}

function __aiParseColor(spec) {
  if (spec && typeof spec === "object" && spec.typename) return spec;
  return __aiMakeRgbColor(spec);
}

/** Fill / stroke for paths, compound paths, text and groups (recursively). */
function __aiPaint(item, fill, stroke, strokeWidth) {
  var t = item.typename;
  if (t === "GroupItem") {
    for (var g = 0; g < item.pageItems.length; g++) __aiPaint(item.pageItems[g], fill, stroke, strokeWidth);
    return;
  }
  if (t === "CompoundPathItem") {
    for (var c = 0; c < item.pathItems.length; c++) __aiPaint(item.pathItems[c], fill, stroke, strokeWidth);
    return;
  }
  if (t === "TextFrame") {
    var attrs = item.textRange.characterAttributes;
    if (fill) attrs.fillColor = fill;
    if (stroke) attrs.strokeColor = stroke;
    if (typeof strokeWidth === "number") attrs.strokeWeight = strokeWidth;
    return;
  }
  if (t === "PathItem") {
    if (fill) {
      item.filled = true;
      item.fillColor = fill;
    }
    if (stroke) {
      item.stroked = true;
      item.strokeColor = stroke;
    }
    if (typeof strokeWidth === "number") {
      item.stroked = strokeWidth > 0;
      item.strokeWidth = strokeWidth;
    }
  }
}

function __aiBounds(items, visible) {
  var b = null;
  for (var i = 0; i < items.length; i++) {
    var r = visible ? items[i].visibleBounds : items[i].geometricBounds;
    if (!b) b = [r[0], r[1], r[2], r[3]];
    else {
      b[0] = Math.min(b[0], r[0]);
      b[1] = Math.max(b[1], r[1]);
      b[2] = Math.max(b[2], r[2]);
      b[3] = Math.min(b[3], r[3]);
    }
  }
  return b;
}

/* ---------- Recipe (phase 3): logo package ---------- */

function __aiPkgColor(doc, spec) {
  // spec: {hex, cmyk?}; document colour mode decides the colour model
  if (doc.documentColorSpace === DocumentColorSpace.CMYK) {
    var c = new CMYKColor();
    var v = spec.cmyk;
    if (!v) {
      var h = String(spec.hex).replace("#", "");
      var r = parseInt(h.substring(0, 2), 16) / 255, g = parseInt(h.substring(2, 4), 16) / 255, b = parseInt(h.substring(4, 6), 16) / 255;
      var k = 1 - Math.max(r, g, b);
      v = k >= 0.999 ? [0, 0, 0, 100] : [Math.round((1 - r - k) / (1 - k) * 100), Math.round((1 - g - k) / (1 - k) * 100), Math.round((1 - b - k) / (1 - k) * 100), Math.round(k * 100)];
    }
    c.cyan = v[0]; c.magenta = v[1]; c.yellow = v[2]; c.black = v[3];
    return c;
  }
  return __aiMakeRgbColor(spec.hex);
}

function __aiPkgWhite(doc) { return __aiPkgColor(doc, { hex: "#FFFFFF", cmyk: [0, 0, 0, 0] }); }
function __aiPkgBlack(doc) { return __aiPkgColor(doc, { hex: "#000000", cmyk: [0, 0, 0, 100] }); }

/** Recolours everything inside an item to one colour; counts what cannot be recoloured. */
function __aiPkgRecolor(item, color, rep) {
  var t = item.typename;
  if (t === "GroupItem") {
    for (var i = 0; i < item.pageItems.length; i++) __aiPkgRecolor(item.pageItems[i], color, rep);
  } else if (t === "CompoundPathItem") {
    for (var j = 0; j < item.pathItems.length; j++) __aiPkgRecolor(item.pathItems[j], color, rep);
  } else if (t === "PathItem") {
    if (item.clipping) return;
    if (item.filled) { item.fillColor = color; rep.paths++; }
    if (item.stroked) { item.strokeColor = color; rep.paths++; }
  } else if (t === "TextFrame") {
    item.textRange.characterAttributes.fillColor = color;
    rep.texts++;
  } else if (t === "RasterItem" || t === "PlacedItem") {
    rep.images++;
  } else {
    rep.other++;
  }
}

function __aiPkgItemsIn(doc, rect) {
  // top-level items (parent is a layer) of visible layers, touching the artboard
  var out = [];
  var all = doc.pageItems;
  for (var i = 0; i < all.length; i++) {
    var it = all[i];
    if (it.parent.typename !== "Layer") continue;
    if (it.layer.name === "MCP Pacote de marca") continue;
    var hidden = false;
    try { hidden = it.hidden || !it.layer.visible; } catch (_eH) {}
    if (hidden) continue;
    var b = it.visibleBounds;
    if (b[2] > rect[0] && b[0] < rect[2] && b[1] > rect[3] && b[3] < rect[1]) out.push(it);
  }
  return out;
}

/** Duplicates the art of an artboard into a new group on `layer`. */
function __aiPkgCopyArt(doc, abIndex, layer) {
  var rect = doc.artboards[abIndex].artboardRect;
  var items = __aiPkgItemsIn(doc, rect);
  if (!items.length) __mcpFail("INVALID_PARAMS", "Artboard " + abIndex + " has no visible art.");
  var g = layer.groupItems.add();
  for (var i = items.length - 1; i >= 0; i--) items[i].duplicate(g, ElementPlacement.PLACEATBEGINNING);
  return g;
}

/** Scales a group to fit `frac` of rect [l, t, r, b] and centres it there. */
function __aiPkgFit(g, rect, frac) {
  var gb = g.visibleBounds;
  var w = gb[2] - gb[0], h = gb[1] - gb[3];
  var rw = rect[2] - rect[0], rh = rect[1] - rect[3];
  var s = Math.min(rw * frac / w, rh * frac / h) * 100;
  g.resize(s, s, true, true, true, true, s, Transformation.CENTER);
  gb = g.visibleBounds;
  g.translate((rect[0] + rect[2]) / 2 - (gb[0] + gb[2]) / 2, (rect[1] + rect[3]) / 2 - (gb[1] + gb[3]) / 2);
  return g;
}

function __aiPkgNewArtboard(doc, w, h, name, gap) {
  var maxR = -1e9, top = 0;
  for (var i = 0; i < doc.artboards.length; i++) {
    var r = doc.artboards[i].artboardRect;
    if (r[2] > maxR) { maxR = r[2]; top = r[1]; }
  }
  var rect = [maxR + gap, top, maxR + gap + w, top - h];
  var ab = doc.artboards.add(rect);
  ab.name = name;
  return { index: doc.artboards.length - 1, rect: rect };
}

function __aiPkgRect(layer, rect, color) {
  var p = layer.pathItems.rectangle(rect[1], rect[0], rect[2] - rect[0], rect[1] - rect[3]);
  p.stroked = false;
  p.filled = true;
  p.fillColor = color;
  return p;
}

function __aiPkgText(layer, x, yTop, text, size, color, font) {
  var t = layer.textFrames.add();
  t.contents = text;
  t.textRange.characterAttributes.size = size;
  t.textRange.characterAttributes.fillColor = color;
  if (font) { try { t.textRange.characterAttributes.textFont = app.textFonts.getByName(font); } catch (_eF) {} }
  t.left = x;
  t.top = yTop;
  return t;
}

/** Make / release an opacity mask on the selection (Transparency panel). Filled in after the live probe. */
function __aiRunTransparencyMask(make) {
  __mcpFail("NOT_AVAILABLE", "Opacity masks are not exposed to scripts in this Illustrator version.");
}

/** Arrowheads on the selected paths. Filled in after the live probe. */
function __aiApplyArrowheads(items, startName, endName, scale) {
  __mcpFail("NOT_AVAILABLE", "Arrowheads are not exposed to scripts in this Illustrator version.");
}

function __aiRecipeLogoPackage(params) {
  var doc = __aiRequireDoc();
  var prevUil = app.userInteractionLevel;
  app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;
  try {
    if (params.op === "pdf") {
      var aiFile = new File(params.aiPath);
      var pdfFile = __mcpPrepareOutputFile(params.pdfPath);
      var po = new PDFSaveOptions();
      po.preserveEditability = false;
      po.generateThumbnails = true;
      if (params.pdfPreset) po.pDFPreset = params.pdfPreset;
      else {
        try { po.compatibility = PDFCompatibility.ACROBAT7; } catch (_eC) {}
      }
      doc.saveAs(pdfFile, po);
      doc.close(SaveOptions.DONOTSAVECHANGES);
      app.open(aiFile);
      return { pdf: pdfFile.fsName, exists: new File(pdfFile.fsName).exists, reopened: aiFile.fsName };
    }
    // 1. Work on a copy: the client's original file is never changed
    var srcPath = null;
    try { srcPath = doc.fullName && doc.fullName.exists ? doc.fullName.fsName : null; } catch (_eS) {}
    var copy = __mcpPrepareOutputFile(params.aiPath);
    doc.saveAs(copy, new IllustratorSaveOptions());

    var srcIdx = typeof params.artboardIndex === "number" ? params.artboardIndex : 0;
    var symIdx = typeof params.symbolArtboardIndex === "number" ? params.symbolArtboardIndex : -1;
    if (symIdx < 0) {
      for (var a = 0; a < doc.artboards.length; a++) {
        if (a !== srcIdx && /s[i\u00ED]mbolo|symbol|icone|\u00EDcone|icon|monogram/i.test(doc.artboards[a].name)) { symIdx = a; break; }
      }
    }
    var srcRect = doc.artboards[srcIdx].artboardRect;
    var W = srcRect[2] - srcRect[0], H = srcRect[1] - srcRect[3];
    var gap = Math.max(40, W * 0.15);
    var layer = doc.layers.add();
    layer.name = "MCP Pacote de marca";
    var out = { aiPath: copy.fsName, original: srcPath, colorSpace: String(doc.documentColorSpace), source: { index: srcIdx, name: doc.artboards[srcIdx].name, width: W, height: H }, artboards: [], recolor: {}, warnings: [] };
    try { doc.artboards[srcIdx].name = "cor"; } catch (_eN) {}
    out.artboards.push({ version: "cor", index: srcIdx, width: W, height: H });

    var white = __aiPkgWhite(doc), black = __aiPkgBlack(doc);
    var versions = [["negativa", white], ["mono-preto", black]];
    for (var v = 0; v < versions.length; v++) {
      var nab = __aiPkgNewArtboard(doc, W, H, versions[v][0], gap);
      var g = __aiPkgCopyArt(doc, srcIdx, layer);
      g.translate(nab.rect[0] - srcRect[0], nab.rect[1] - srcRect[1]);
      var rep = { paths: 0, texts: 0, images: 0, other: 0 };
      __aiPkgRecolor(g, versions[v][1], rep);
      g.name = versions[v][0];
      out.recolor[versions[v][0]] = rep;
      if (rep.images) out.warnings.push(versions[v][0] + ": " + rep.images + " imagem(ns) dentro do logo n\u00E3o foram recoloridas \u2014 vetorize-as");
      if (rep.other) out.warnings.push(versions[v][0] + ": " + rep.other + " objeto(s) especiais (s\u00EDmbolo, malha, efeito) n\u00E3o recoloridos \u2014 expanda-os e rode de novo");
      out.artboards.push({ version: versions[v][0], index: nab.index, width: W, height: H });
    }
    if (symIdx >= 0) {
      var sr = doc.artboards[symIdx].artboardRect;
      try { doc.artboards[symIdx].name = "simbolo-cor"; } catch (_eN2) {}
      out.artboards.push({ version: "simbolo-cor", index: symIdx, width: sr[2] - sr[0], height: sr[1] - sr[3] });
    }

    // 2. Square marks: avatar (social) and favicon, on a solid brand colour
    var markIdx = symIdx >= 0 ? symIdx : srcIdx;
    var bg = __aiPkgColor(doc, params.squareBackground || { hex: "#101418" });
    var onBg = params.squareArt === "mono-preto" ? black : (params.squareArt === "cor" ? null : white);
    var sq = [["avatar", 512, params.avatarFill || 0.7], ["favicon", 512, params.faviconFill || 0.86]];
    for (var q = 0; q < sq.length; q++) {
      var ab2 = __aiPkgNewArtboard(doc, sq[q][1], sq[q][1], sq[q][0], gap);
      __aiPkgRect(layer, ab2.rect, bg).name = sq[q][0] + " fundo";
      var g2 = __aiPkgCopyArt(doc, markIdx, layer);
      if (onBg) __aiPkgRecolor(g2, onBg, { paths: 0, texts: 0, images: 0, other: 0 });
      __aiPkgFit(g2, ab2.rect, sq[q][2]);
      g2.name = sq[q][0];
      out.artboards.push({ version: sq[q][0], index: ab2.index, width: sq[q][1], height: sq[q][1] });
    }

    // 3. Usage sheet (A4 landscape): versions on light/dark, clear space, minimum size, colours
    if (params.usageSheet !== false) {
      var SW = 842, SH = 595, M = 36;
      var sh = __aiPkgNewArtboard(doc, SW, SH, "folha-de-uso", gap);
      var R = sh.rect;
      var ink = __aiPkgColor(doc, { hex: "#1A1A1A", cmyk: [0, 0, 0, 90] });
      var grey = __aiPkgColor(doc, { hex: "#5A5F66", cmyk: [0, 0, 0, 65] });
      var light = __aiPkgColor(doc, { hex: "#F2F2F2", cmyk: [0, 0, 0, 5] });
      __aiPkgRect(layer, R, __aiPkgWhite(doc)).name = "folha fundo";
      var F = params.fonts || {};
      __aiPkgText(layer, R[0] + M, R[1] - M, params.title || "Marca \u2014 guia r\u00E1pido de uso", 20, ink, F.titulo);
      var panelW = (SW - 2 * M - 3 * 14) / 4, panelH = 170, py = R[1] - M - 44;
      var panels = [["Cor \u2014 fundos claros", light, null], ["Negativa \u2014 fundos escuros", bg, white], ["Mono \u2014 1 cor / carimbo", light, black], ["\u00C1rea de prote\u00E7\u00E3o", __aiPkgWhite(doc), null]];
      for (var p = 0; p < panels.length; p++) {
        var px = R[0] + M + p * (panelW + 14);
        var pr = [px, py, px + panelW, py - panelH];
        var pane = __aiPkgRect(layer, pr, panels[p][1]);
        if (p === 3) { pane.stroked = true; pane.strokeWidth = 0.5; pane.strokeColor = light; }
        var gp = __aiPkgCopyArt(doc, srcIdx, layer);
        if (panels[p][2]) __aiPkgRecolor(gp, panels[p][2], { paths: 0, texts: 0, images: 0, other: 0 });
        __aiPkgFit(gp, pr, p === 3 ? 0.55 : 0.7);
        if (p === 3) {
          var lb = gp.visibleBounds;
          var cs = (lb[1] - lb[3]) * (params.clearSpace || 0.25);
          var dash = layer.pathItems.rectangle(lb[1] + cs, lb[0] - cs, (lb[2] - lb[0]) + 2 * cs, (lb[1] - lb[3]) + 2 * cs);
          dash.filled = false;
          dash.stroked = true;
          dash.strokeWidth = 0.75;
          dash.strokeDashes = [4, 3];
          dash.strokeColor = __aiPkgColor(doc, params.accent || { hex: "#E63946" });
        }
        __aiPkgText(layer, px, py - panelH - 8, panels[p][0], 8, grey, F.corpo);
      }
      var ty = py - panelH - 40;
      var minTxt = "Tamanho m\u00EDnimo: " + (params.minWidthMm || 25) + " mm de largura no impresso \u00B7 " + (params.minWidthPx || 120) + " px na tela.";
      var csTxt = "\u00C1rea de prote\u00E7\u00E3o: " + Math.round((params.clearSpace || 0.25) * 100) + " % da altura do logo em volta, sem texto ou imagem.";
      __aiPkgText(layer, R[0] + M, ty, minTxt, 9, ink, F.corpo);
      __aiPkgText(layer, R[0] + M, ty - 14, csTxt, 9, ink, F.corpo);
      __aiPkgText(layer, R[0] + M, ty - 28, "N\u00E3o: esticar, girar, trocar as cores, aplicar sombra ou contorno, usar sobre foto polu\u00EDda.", 9, ink, F.corpo);
      var cols = params.colors || [];
      var cy = ty - 70, cx = R[0] + M, chip = 46;
      for (var ci = 0; ci < cols.length && ci < 8; ci++) {
        var x0 = cx + ci * (chip + 52);
        var ch = __aiPkgRect(layer, [x0, cy, x0 + chip, cy - chip], __aiPkgColor(doc, cols[ci]));
        ch.stroked = true; ch.strokeWidth = 0.25; ch.strokeColor = light;
        var lab = (cols[ci].name || "") + "\r" + cols[ci].hex + (cols[ci].cmyk ? "\rCMYK " + cols[ci].cmyk.join(" ") : "");
        __aiPkgText(layer, x0, cy - chip - 6, lab, 6.5, grey, F.corpo);
      }
      out.artboards.push({ version: "folha-de-uso", index: sh.index, width: SW, height: SH });
    }
    doc.save();
    return out;
  } finally {
    app.userInteractionLevel = prevUil;
  }
}

/* ------------------------------------------------------------------ production tools (1.16, 29/11/2026)
 * Preflight, style-preserving text and font replacement, full artboard management, detailed inspection,
 * find-and-modify in one pass, more export formats and path cleanup.
 * Coordinates handed back: artboard-relative x/y (top-left of the artboard, y down, points), plus the
 * Illustrator rectangle [left, top, right, bottom] (y up) where it matters.
 */
function __aiHex2(n) {
  var h = Math.round(Math.max(0, Math.min(255, n))).toString(16);
  return h.length < 2 ? "0" + h : h;
}

/** Approximate sRGB hex of any Illustrator colour (for matching and reports). */
function __aiColorHex(c) {
  if (!c) return null;
  var t = c.typename;
  if (t === "RGBColor") return ("#" + __aiHex2(c.red) + __aiHex2(c.green) + __aiHex2(c.blue)).toUpperCase();
  if (t === "CMYKColor") {
    var k = c.black / 100;
    return ("#" + __aiHex2(255 * (1 - c.cyan / 100) * (1 - k)) + __aiHex2(255 * (1 - c.magenta / 100) * (1 - k)) + __aiHex2(255 * (1 - c.yellow / 100) * (1 - k))).toUpperCase();
  }
  if (t === "GrayColor") {
    var g = 255 * (1 - c.gray / 100);
    return ("#" + __aiHex2(g) + __aiHex2(g) + __aiHex2(g)).toUpperCase();
  }
  if (t === "SpotColor") {
    try {
      return __aiColorHex(c.spot.color);
    } catch (_eS) {
      return null;
    }
  }
  return null;
}

function __aiDescribeColor(c) {
  if (!c) return null;
  var t = c.typename;
  if (t === "NoColor") return { type: "none" };
  if (t === "RGBColor") return { type: "rgb", hex: __aiColorHex(c), rgb: [Math.round(c.red), Math.round(c.green), Math.round(c.blue)] };
  if (t === "CMYKColor") return { type: "cmyk", cmyk: [Math.round(c.cyan), Math.round(c.magenta), Math.round(c.yellow), Math.round(c.black)], hexApprox: __aiColorHex(c) };
  if (t === "GrayColor") return { type: "gray", gray: Math.round(c.gray), hexApprox: __aiColorHex(c) };
  if (t === "SpotColor") {
    var sp = { type: "spot", tint: c.tint };
    try {
      sp.name = String(c.spot.name);
      sp.base = __aiDescribeColor(c.spot.color);
    } catch (_eSp) {}
    return sp;
  }
  if (t === "GradientColor") {
    var gr = { type: "gradient" };
    try {
      gr.name = String(c.gradient.name);
      gr.gradientType = String(c.gradient.type).replace("GradientType.", "").toLowerCase();
      gr.angle = c.angle;
      gr.stops = [];
      for (var i = 0; i < c.gradient.gradientStops.length; i++) {
        var st = c.gradient.gradientStops[i];
        gr.stops.push({ at: st.rampPoint, color: __aiDescribeColor(st.color), opacity: st.opacity });
      }
    } catch (_eG) {}
    return gr;
  }
  if (t === "PatternColor") {
    try {
      return { type: "pattern", name: String(c.pattern.name) };
    } catch (_eP) {
      return { type: "pattern" };
    }
  }
  return { type: String(t) };
}

function __aiEnumName(v) {
  return String(v).replace(/^[A-Za-z]+\./, "");
}

/** Union rect [l, t, r, b] (y up) of rects. */
function __aiUnion(rects) {
  var b = null;
  for (var i = 0; i < rects.length; i++) {
    var r = rects[i];
    if (!b) b = [r[0], r[1], r[2], r[3]];
    else {
      b[0] = Math.min(b[0], r[0]);
      b[1] = Math.max(b[1], r[1]);
      b[2] = Math.max(b[2], r[2]);
      b[3] = Math.min(b[3], r[3]);
    }
  }
  return b;
}

function __aiIntersects(a, b) {
  return a[0] < b[2] && a[2] > b[0] && a[3] < b[1] && a[1] > b[3];
}

/** Box in artboard coordinates (x/y from the artboard's top-left, y down). */
function __aiBox(r, ab) {
  return { x: r[0] - ab[0], y: ab[1] - r[1], width: r[2] - r[0], height: r[1] - r[3] };
}

function __aiIsInHiddenOrLocked(item) {
  var p = item;
  var guard = 0;
  while (p && guard++ < 50) {
    try {
      if (p.hidden === true || p.locked === true) return true;
    } catch (_eH) {}
    try {
      if (p.typename === "Layer" && (p.visible === false || p.locked === true)) return true;
    } catch (_eL) {}
    if (p.typename === "Document") break;
    p = p.parent;
  }
  return false;
}

/** Top-level items (direct children of layers) whose visible bounds touch the rect. */
function __aiTopLevelIn(doc, rect) {
  var out = [];
  for (var i = 0; i < doc.pageItems.length; i++) {
    var it = doc.pageItems[i];
    if (!it.parent || it.parent.typename !== "Layer") continue;
    if (__aiIntersects(it.visibleBounds, rect)) out.push(it);
  }
  return out;
}

/** Effective resolution of a raster or placed image: Illustrator maps 1 image pixel to 1 pt at scale 1. */
function __aiEffectivePpi(item) {
  try {
    var m = item.matrix;
    var sx = Math.sqrt(m.mValueA * m.mValueA + m.mValueB * m.mValueB);
    var sy = Math.sqrt(m.mValueC * m.mValueC + m.mValueD * m.mValueD);
    if (!sx || !sy) return null;
    return Math.round(72 / Math.max(sx, sy));
  } catch (_eM) {
    return null;
  }
}

/** Area text whose story does not fit: the last visible line ends before the text does. */
function __aiTextOverflows(tf) {
  try {
    if (tf.kind !== TextType.AREATEXT && tf.kind !== TextType.PATHTEXT) return false;
    var total = tf.textRange.characters.length;
    if (total === 0) return false;
    if (tf.lines.length === 0) return true;
    var last = tf.lines[tf.lines.length - 1];
    var end = last.characterOffset + last.characters.length;
    return end < total - 1;
  } catch (_eO) {
    return false;
  }
}

/** Font runs of a text frame: consecutive characters with the same font, size and fill. */
function __aiFontRuns(tf, maxRuns) {
  var runs = [];
  var chars = tf.textRange.characters;
  var n = Math.min(chars.length, 4000);
  var cur = null;
  for (var i = 0; i < n; i++) {
    var a = chars[i].characterAttributes;
    var fam = "",
      sty = "",
      ps = "";
    try {
      fam = String(a.textFont.family);
      sty = String(a.textFont.style);
      ps = String(a.textFont.name);
    } catch (_eF) {}
    var size = a.size;
    var fill = null;
    try {
      fill = __aiColorHex(a.fillColor);
    } catch (_eC) {}
    var key = ps + "|" + size + "|" + fill;
    if (cur && cur.key === key) {
      cur.length++;
      continue;
    }
    if (runs.length >= (maxRuns || 40)) break;
    cur = { key: key, start: i, length: 1, fontFamily: fam, fontStyle: sty, postScriptName: ps, size: size, leading: a.autoLeading ? "auto" : a.leading, tracking: a.tracking, fill: fill };
    runs.push(cur);
  }
  for (var r = 0; r < runs.length; r++) delete runs[r].key;
  return runs;
}

/** Does the item match the search criteria? (typename, names, layer, colours, fonts, text). */
function __aiMatches(it, c, abRect) {
  if (c.typename && it.typename !== c.typename) return false;
  if (c.name && it.name !== c.name) return false;
  if (c.nameContains && String(it.name).toLowerCase().indexOf(String(c.nameContains).toLowerCase()) === -1) return false;
  if (c.layerName && (!it.layer || it.layer.name !== c.layerName)) return false;
  if (abRect && !__aiIntersects(it.visibleBounds, abRect)) return false;
  var t = it.typename;
  if (c.fillColor) {
    var fh = null;
    if (t === "PathItem" && it.filled) fh = __aiColorHex(it.fillColor);
    else if (t === "TextFrame") fh = __aiColorHex(it.textRange.characterAttributes.fillColor);
    if (!fh || fh !== String(c.fillColor).toUpperCase()) return false;
  }
  if (c.strokeColor) {
    var sh = null;
    if (t === "PathItem" && it.stroked) sh = __aiColorHex(it.strokeColor);
    if (!sh || sh !== String(c.strokeColor).toUpperCase()) return false;
  }
  if (c.fontFamily || c.textContains) {
    if (t !== "TextFrame") return false;
    if (c.textContains && String(it.contents).toLowerCase().indexOf(String(c.textContains).toLowerCase()) === -1) return false;
    if (c.fontFamily) {
      var runs = __aiFontRuns(it, 40);
      var hit = false;
      for (var r = 0; r < runs.length; r++) {
        if (runs[r].fontFamily.toLowerCase() === String(c.fontFamily).toLowerCase() && (!c.fontStyle || runs[r].fontStyle.toLowerCase() === String(c.fontStyle).toLowerCase())) hit = true;
      }
      if (!hit) return false;
    }
  }
  if (typeof c.maxStrokeWidth === "number" && !(t === "PathItem" && it.stroked && it.strokeWidth <= c.maxStrokeWidth)) return false;
  return true;
}

/** Installed font by PostScript name, or by family + style. */
function __aiResolveFont(spec) {
  if (!spec) return null;
  if (spec.font) {
    try {
      return app.textFonts.getByName(spec.font);
    } catch (_eN) {}
  }
  var fam = spec.fontFamily ? String(spec.fontFamily).toLowerCase() : null;
  var sty = spec.fontStyle ? String(spec.fontStyle).toLowerCase() : null;
  if (!fam) {
    if (spec.font) __mcpFail("FONT_NOT_FOUND", "Font '" + spec.font + "' is not installed (PostScript name). Use ps_list_fonts / fontFamily + fontStyle.");
    return null;
  }
  var firstOfFamily = null;
  for (var i = 0; i < app.textFonts.length; i++) {
    var f = app.textFonts[i];
    if (String(f.family).toLowerCase() !== fam) continue;
    if (!firstOfFamily) firstOfFamily = f;
    if (!sty || String(f.style).toLowerCase() === sty) return f;
  }
  if (firstOfFamily && !sty) return firstOfFamily;
  __mcpFail("FONT_NOT_FOUND", "Font family '" + spec.fontFamily + "'" + (sty ? " style '" + spec.fontStyle + "'" : "") + " is not installed.");
  return null;
}

/** A text range of `len` characters starting at `start` (TextRange.length is writable in Illustrator). */
function __aiCharRange(tf, start, len) {
  var r = tf.textRange.characters[start];
  if (len > 1) r.length = len;
  return r;
}

function __aiEscapeRe(s) {
  return String(s).replace(/[\\^$.*+?()[\]{}|\/]/g, "\\$&");
}

/* ---------- path cleanup ---------- */
function __aiBezPoint(p0, c0, c1, p1, t) {
  var u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * c0[0] + 3 * u * t * t * c1[0] + t * t * t * p1[0],
    u * u * u * p0[1] + 3 * u * u * t * c0[1] + 3 * u * t * t * c1[1] + t * t * t * p1[1]
  ];
}

function __aiRdp(pts, eps) {
  if (pts.length < 3) return pts.slice(0);
  var keep = [];
  for (var k = 0; k < pts.length; k++) keep.push(false);
  keep[0] = keep[pts.length - 1] = true;
  var stack = [[0, pts.length - 1]];
  while (stack.length) {
    var seg = stack.pop();
    var a = pts[seg[0]],
      b = pts[seg[1]];
    var dx = b[0] - a[0],
      dy = b[1] - a[1];
    var len = Math.sqrt(dx * dx + dy * dy) || 1e-9;
    var best = -1,
      bestD = 0;
    for (var i = seg[0] + 1; i < seg[1]; i++) {
      var d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len;
      if (d > bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best > 0 && bestD > eps) {
      keep[best] = true;
      stack.push([seg[0], best]);
      stack.push([best, seg[1]]);
    }
  }
  var out = [];
  for (var j = 0; j < pts.length; j++) if (keep[j]) out.push(pts[j]);
  return out;
}

function __aiAngleAt(prev, p, next) {
  var ax = prev[0] - p[0],
    ay = prev[1] - p[1],
    bx = next[0] - p[0],
    by = next[1] - p[1];
  var la = Math.sqrt(ax * ax + ay * ay),
    lb = Math.sqrt(bx * bx + by * by);
  if (!la || !lb) return 180;
  var cos = (ax * bx + ay * by) / (la * lb);
  return (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
}

/** Rewrites one PathItem: simplify (fewer anchors within `tolerance` pt, then smooth handles) or smooth (same anchors). */
function __aiCleanupOne(path, mode, tolerance, smoothing, cornerAngle) {
  var pp = path.pathPoints;
  var n = pp.length;
  if (n < 3) return null;
  var closed = path.closed;
  var before = n;
  var anchors;
  if (mode === "simplify") {
    var samples = [];
    var segs = closed ? n : n - 1;
    for (var s = 0; s < segs; s++) {
      var a = pp[s],
        b = pp[(s + 1) % n];
      for (var k = 0; k < 8; k++) samples.push(__aiBezPoint(a.anchor, a.rightDirection, b.leftDirection, b.anchor, k / 8));
    }
    if (!closed) samples.push(pp[n - 1].anchor);
    else samples.push(pp[0].anchor);
    if (closed) {
      // a closed loop starts and ends on the same point: split it at the sample farthest from the start
      var far = 0,
        farD = -1;
      for (var fi = 1; fi < samples.length - 1; fi++) {
        var ddx = samples[fi][0] - samples[0][0],
          ddy = samples[fi][1] - samples[0][1];
        if (ddx * ddx + ddy * ddy > farD) {
          farD = ddx * ddx + ddy * ddy;
          far = fi;
        }
      }
      var firstHalf = __aiRdp(samples.slice(0, far + 1), tolerance);
      var secondHalf = __aiRdp(samples.slice(far), tolerance);
      anchors = firstHalf.concat(secondHalf.slice(1));
      anchors.pop(); // the last sample repeats the first anchor
    } else {
      anchors = __aiRdp(samples, tolerance);
    }
    if (anchors.length < (closed ? 3 : 2)) return null;
  } else {
    anchors = [];
    for (var q = 0; q < n; q++) anchors.push(pp[q].anchor);
  }
  var m = anchors.length;
  var handles = [];
  for (var i = 0; i < m; i++) {
    var prev = anchors[i > 0 ? i - 1 : (closed ? m - 1 : 0)];
    var next = anchors[i < m - 1 ? i + 1 : (closed ? 0 : m - 1)];
    var p = anchors[i];
    var isEnd = !closed && (i === 0 || i === m - 1);
    var corner = isEnd || __aiAngleAt(prev, p, next) < cornerAngle;
    if (corner) {
      handles.push({ l: p, r: p, corner: true });
      continue;
    }
    var tx = ((next[0] - prev[0]) / 6) * smoothing,
      ty = ((next[1] - prev[1]) / 6) * smoothing;
    handles.push({ l: [p[0] - tx, p[1] - ty], r: [p[0] + tx, p[1] + ty], corner: false });
  }
  if (mode === "smooth") {
    // blend with the existing handles: smoothing 0 keeps them, 1 replaces them
    for (var h = 0; h < m; h++) {
      if (handles[h].corner) {
        handles[h].l = pp[h].leftDirection;
        handles[h].r = pp[h].rightDirection;
      }
    }
  }
  path.setEntirePath(anchors);
  for (var w = 0; w < m; w++) {
    var pt = path.pathPoints[w];
    pt.leftDirection = handles[w].l; // Illustrator: leftDirection = incoming handle
    pt.rightDirection = handles[w].r; // rightDirection = outgoing handle
    pt.pointType = handles[w].corner ? PointType.CORNER : PointType.SMOOTH;
  }
  return { before: before, after: m };
}

function __aiPathsOf(item, out) {
  var t = item.typename;
  if (t === "PathItem") out.push(item);
  else if (t === "CompoundPathItem") for (var i = 0; i < item.pathItems.length; i++) out.push(item.pathItems[i]);
  else if (t === "GroupItem") for (var j = 0; j < item.pageItems.length; j++) __aiPathsOf(item.pageItems[j], out);
  return out;
}

/* ---------- artboard presets (points; px = pt at 72 ppi) ---------- */
var __AI_ARTBOARD_PRESETS = {
  "instagram post 3:4": [1080, 1440],
  "instagram post 4:5": [1080, 1350],
  "instagram square": [1080, 1080],
  "instagram story": [1080, 1920],
  "reels": [1080, 1920],
  "tiktok": [1080, 1920],
  "facebook post": [1080, 1350],
  "facebook cover": [820, 312],
  "linkedin post": [1200, 627],
  "linkedin banner": [1584, 396],
  "x post": [1600, 900],
  "youtube thumbnail": [1280, 720],
  "youtube banner": [2560, 1440],
  "pinterest pin": [1000, 1500],
  "hd 1080p": [1920, 1080],
  "4k uhd": [3840, 2160],
  "a3": [841.89, 1190.55],
  "a4": [595.28, 841.89],
  "a5": [419.53, 595.28],
  "a6": [297.64, 419.53],
  "letter": [612, 792],
  "legal": [612, 1008],
  "tabloid": [792, 1224],
  "business card 90x50 mm": [255.12, 141.73],
  "business card 3.5x2 in": [252, 144],
  "flyer dl 99x210 mm": [280.63, 595.28]
};

function __aiPresetSize(name, orientation) {
  var key = String(name).toLowerCase();
  var sz = __AI_ARTBOARD_PRESETS[key];
  if (!sz) {
    for (var k in __AI_ARTBOARD_PRESETS) {
      if (k.indexOf(key) !== -1) {
        sz = __AI_ARTBOARD_PRESETS[k];
        break;
      }
    }
  }
  if (!sz) {
    var names = [];
    for (var n in __AI_ARTBOARD_PRESETS) names.push(n);
    __mcpFail("INVALID_PARAMS", "Unknown artboard preset '" + name + "'. Presets: " + names.join(", "));
  }
  var w = sz[0],
    h = sz[1];
  if (orientation === "landscape" && h > w) {
    var t = w;
    w = h;
    h = t;
  }
  if (orientation === "portrait" && w > h) {
    var t2 = w;
    w = h;
    h = t2;
  }
  return [w, h];
}

function __aiArtboardInfo(doc, i) {
  var r = doc.artboards[i].artboardRect;
  return { index: i, name: String(doc.artboards[i].name), rect: r, x: r[0], y: -r[1], width: r[2] - r[0], height: r[1] - r[3], active: doc.artboards.getActiveArtboardIndex() === i };
}

function __aiArtboardIndex(doc, params) {
  if (typeof params.index === "number") {
    if (params.index < 0 || params.index >= doc.artboards.length) __mcpFail("INVALID_PARAMS", "Artboard index " + params.index + " is out of range (0-" + (doc.artboards.length - 1) + ").");
    return params.index;
  }
  if (params.artboardName) {
    for (var i = 0; i < doc.artboards.length; i++) if (String(doc.artboards[i].name) === params.artboardName) return i;
    __mcpFail("INVALID_PARAMS", "No artboard called '" + params.artboardName + "'.");
  }
  return doc.artboards.getActiveArtboardIndex();
}

/** Scales the art of an artboard from rect `from` to rect `to` (positions follow each axis, size uniform when keepAspect). */
function __aiScaleContent(items, from, to, keepAspect) {
  var sx = (to[2] - to[0]) / (from[2] - from[0]);
  var sy = (to[1] - to[3]) / (from[1] - from[3]);
  var su = keepAspect ? Math.min(sx, sy) : null;
  var moved = 0;
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    if (__aiIsInHiddenOrLocked(it)) continue;
    var b = it.visibleBounds;
    var cx = (b[0] + b[2]) / 2,
      cy = (b[1] + b[3]) / 2;
    var ncx = to[0] + (cx - from[0]) * sx;
    var ncy = to[1] - (from[1] - cy) * sy;
    var fx = su !== null ? su : sx,
      fy = su !== null ? su : sy;
    it.resize(fx * 100, fy * 100, true, true, true, true, Math.sqrt(fx * fy) * 100, Transformation.CENTER);
    var nb = it.visibleBounds;
    it.translate(ncx - (nb[0] + nb[2]) / 2, ncy - (nb[1] + nb[3]) / 2);
    moved++;
  }
  return moved;
}

function __aiProduction(action, params) {
  /* ----- artboards: the operations beyond add / setActive / remove ----- */
  if (action === "ai.artboard.manage" && params.operation && !/^(add|setActive|remove)$/.test(params.operation)) {
    var docA = __aiRequireDoc();
    var op = params.operation;
    if (op === "list") {
      var all = [];
      for (var a = 0; a < docA.artboards.length; a++) all.push(__aiArtboardInfo(docA, a));
      return { artboards: all, note: "x/y = top-left on the canvas, y down; rect = Illustrator [left, top, right, bottom], y up." };
    }
    if (op === "presets") {
      var list = [];
      for (var pn in __AI_ARTBOARD_PRESETS) list.push({ name: pn, width: __AI_ARTBOARD_PRESETS[pn][0], height: __AI_ARTBOARD_PRESETS[pn][1] });
      return { presets: list, units: "pt (= px at 72 ppi)" };
    }
    var idx = __aiArtboardIndex(docA, params);
    var ab = docA.artboards[idx];
    var r = ab.artboardRect;
    var w = r[2] - r[0],
      h = r[1] - r[3];
    if (op === "rename") {
      if (!params.newName) __mcpFail("INVALID_PARAMS", "rename needs newName.");
      ab.name = params.newName;
      return { operation: op, artboard: __aiArtboardInfo(docA, idx) };
    }
    if (op === "duplicate") {
      var gap = typeof params.gap === "number" ? params.gap : 40;
      var dx = w + gap;
      var nr = [r[0] + dx, r[1], r[2] + dx, r[3]];
      if (typeof params.x === "number" && typeof params.y === "number") {
        nr = [params.x, -params.y, params.x + w, -params.y - h];
        dx = nr[0] - r[0];
      }
      var dy = nr[1] - r[1];
      var content = params.withContent !== false ? __aiTopLevelIn(docA, r) : [];
      var nab = docA.artboards.add(nr);
      nab.name = params.newName || String(ab.name) + " copy";
      var copied = 0,
        skipped = 0;
      for (var c = 0; c < content.length; c++) {
        if (__aiIsInHiddenOrLocked(content[c])) {
          skipped++;
          continue;
        }
        var dup = content[c].duplicate(content[c], ElementPlacement.PLACEBEFORE);
        dup.translate(dx, dy);
        copied++;
      }
      return { operation: op, artboard: __aiArtboardInfo(docA, docA.artboards.length - 1), copiedObjects: copied, skippedLockedOrHidden: skipped };
    }
    if (op === "move") {
      var moves = params.moves instanceof Array ? params.moves : [{ index: idx, x: params.x, y: params.y }];
      var snap = [];
      for (var mv = 0; mv < moves.length; mv++) {
        var mi = moves[mv].index;
        var mr = docA.artboards[mi].artboardRect;
        snap.push({ index: mi, rect: mr, items: params.moveContent !== false ? __aiTopLevelIn(docA, mr) : [] });
      }
      var out = [];
      for (var s2 = 0; s2 < snap.length; s2++) {
        var m0 = moves[s2];
        var r0 = snap[s2].rect;
        var nx = typeof m0.x === "number" ? m0.x : r0[0];
        var ny = typeof m0.y === "number" ? -m0.y : r0[1];
        var ddx = nx - r0[0],
          ddy = ny - r0[1];
        docA.artboards[snap[s2].index].artboardRect = [r0[0] + ddx, r0[1] + ddy, r0[2] + ddx, r0[3] + ddy];
        for (var it2 = 0; it2 < snap[s2].items.length; it2++) if (!__aiIsInHiddenOrLocked(snap[s2].items[it2])) snap[s2].items[it2].translate(ddx, ddy);
        out.push(__aiArtboardInfo(docA, snap[s2].index));
      }
      return { operation: op, artboards: out };
    }
    if (op === "resize") {
      var nw = w,
        nh = h;
      if (params.preset) {
        var ps = __aiPresetSize(params.preset, params.orientation);
        nw = ps[0];
        nh = ps[1];
      } else if (typeof params.scale === "number") {
        nw = w * params.scale;
        nh = h * params.scale;
      } else {
        if (typeof params.width === "number") nw = params.width;
        if (typeof params.height === "number") nh = params.height;
      }
      var nr2 = params.anchor === "center" ? [r[0] + (w - nw) / 2, r[1] - (h - nh) / 2, r[0] + (w - nw) / 2 + nw, r[1] - (h - nh) / 2 - nh] : [r[0], r[1], r[0] + nw, r[1] - nh];
      var items = params.scaleContent ? __aiTopLevelIn(docA, r) : [];
      ab.artboardRect = nr2;
      var scaled = params.scaleContent ? __aiScaleContent(items, r, nr2, params.keepAspect !== false) : 0;
      return { operation: op, artboard: __aiArtboardInfo(docA, idx), scaledObjects: scaled };
    }
    if (op === "fitToArt") {
      var pool = [];
      if (params.uuids instanceof Array && params.uuids.length) pool = __aiCollectItems(docA, { uuids: params.uuids, useSelection: false });
      else if (params.scope === "all") {
        for (var pa = 0; pa < docA.pageItems.length; pa++) if (docA.pageItems[pa].parent.typename === "Layer") pool.push(docA.pageItems[pa]);
      } else if (params.scope === "selection") pool = __aiCollectItems(docA, { useSelection: true });
      else pool = __aiTopLevelIn(docA, r);
      if (!pool.length) __mcpFail("INVALID_PARAMS", "No artwork to fit the artboard to.");
      var bs = [];
      for (var pb = 0; pb < pool.length; pb++) bs.push(pool[pb].visibleBounds);
      var u = __aiUnion(bs);
      var pad = typeof params.padding === "number" ? params.padding : 0;
      ab.artboardRect = [u[0] - pad, u[1] + pad, u[2] + pad, u[3] - pad];
      return { operation: op, artboard: __aiArtboardInfo(docA, idx), objects: pool.length };
    }
    __mcpFail("INVALID_PARAMS", "Unsupported artboard operation: " + op);
  }

  if (action === "ai.artboard.manage" && params.operation === "add" && (params.preset || typeof params.width === "number")) {
    var docN = __aiRequireDoc();
    var sz = params.preset ? __aiPresetSize(params.preset, params.orientation) : [params.width, params.height || params.width];
    var last = docN.artboards[docN.artboards.length - 1].artboardRect;
    var gapN = typeof params.gap === "number" ? params.gap : 40;
    var left = typeof params.x === "number" ? params.x : last[2] + gapN;
    var top = typeof params.y === "number" ? -params.y : last[1];
    var added = docN.artboards.add([left, top, left + sz[0], top - sz[1]]);
    if (params.name) added.name = params.name;
    return { operation: "add", artboard: __aiArtboardInfo(docN, docN.artboards.length - 1), count: docN.artboards.length };
  }

  /* ----- find by style (colour, font, text): searches nested objects too ----- */
  if (action === "ai.item.find" && (params.fillColor || params.strokeColor || params.fontFamily || params.textContains || typeof params.maxStrokeWidth === "number")) {
    var docFS = __aiRequireDoc();
    var abFS = __aiArtboardRect(docFS, params.artboardIndex);
    var limFS = params.limit || 200;
    var outFS = [];
    var nFS = 0;
    for (var fs = 0; fs < docFS.pageItems.length; fs++) {
      var cand = docFS.pageItems[fs];
      if (!__aiMatches(cand, params, null)) continue;
      nFS++;
      if (outFS.length < limFS) outFS.push(__aiDescribeItem(cand, abFS));
    }
    return { total: docFS.pageItems.length, matched: nFS, count: outFS.length, items: outFS, coordinateNote: "x/y = top-left from the artboard's top-left, y grows downward, in points." };
  }

  /* ----- inspection ----- */
  if (action === "ai.item.inspect") {
    var docI = __aiRequireDoc();
    var abI = __aiArtboardRect(docI, params.artboardIndex);
    var targets = __aiCollectItems(docI, params);
    var res = [];
    for (var i = 0; i < targets.length && i < 100; i++) {
      var it = targets[i];
      var t = it.typename;
      var e = { uuid: __aiUuid(it), name: String(it.name || ""), typename: String(t), layer: it.layer ? String(it.layer.name) : null };
      e.visible = __aiBox(it.visibleBounds, abI);
      e.geometric = __aiBox(it.geometricBounds, abI);
      e.note = "visible includes stroke and effects; geometric is the path only (use it to size new geometry)";
      try {
        e.opacity = it.opacity;
        e.blendMode = __aiEnumName(it.blendingMode);
      } catch (_eO) {}
      e.hidden = Boolean(it.hidden);
      e.locked = Boolean(it.locked);
      if (t === "PathItem") {
        e.appearance = {
          fill: it.filled ? __aiDescribeColor(it.fillColor) : { type: "none" },
          stroke: it.stroked ? __aiDescribeColor(it.strokeColor) : { type: "none" },
          strokeWidth: it.stroked ? it.strokeWidth : 0,
          strokeDashes: it.stroked ? it.strokeDashes : [],
          strokeCap: __aiEnumName(it.strokeCap),
          strokeJoin: __aiEnumName(it.strokeJoin),
          fillOverprint: it.fillOverprint,
          strokeOverprint: it.strokeOverprint
        };
        e.geometry = { closed: it.closed, points: it.pathPoints.length, area: Math.abs(Math.round(it.area * 100) / 100), clipping: it.clipping, guides: it.guides };
      } else if (t === "CompoundPathItem") {
        e.geometry = { paths: it.pathItems.length };
        if (it.pathItems.length) {
          var p0 = it.pathItems[0];
          e.appearance = { fill: p0.filled ? __aiDescribeColor(p0.fillColor) : { type: "none" }, stroke: p0.stroked ? __aiDescribeColor(p0.strokeColor) : { type: "none" }, strokeWidth: p0.stroked ? p0.strokeWidth : 0 };
        }
      } else if (t === "GroupItem") {
        var kinds = {};
        for (var g = 0; g < it.pageItems.length; g++) kinds[it.pageItems[g].typename] = (kinds[it.pageItems[g].typename] || 0) + 1;
        e.group = { children: it.pageItems.length, childTypes: kinds, clipped: it.clipped };
      } else if (t === "TextFrame") {
        var para = null;
        try {
          para = __aiEnumName(it.textRange.paragraphAttributes.justification);
        } catch (_eJ) {}
        e.text = {
          kind: __aiEnumName(it.kind),
          contents: String(it.contents).substring(0, 500),
          characters: it.textRange.characters.length,
          overflow: __aiTextOverflows(it),
          justification: para,
          runs: __aiFontRuns(it, params.maxRuns || 30)
        };
      } else if (t === "PlacedItem" || t === "RasterItem") {
        var img = { effectivePpi: __aiEffectivePpi(it), embedded: t === "RasterItem" };
        try {
          img.file = it.file ? String(it.file.fsName) : null;
        } catch (_eFile) {
          img.missingLink = true;
        }
        try {
          if (t === "RasterItem") img.colorSpace = __aiEnumName(it.imageColorSpace);
        } catch (_eCs) {}
        e.image = img;
      } else if (t === "SymbolItem") {
        try {
          e.symbol = String(it.symbol.name);
        } catch (_eSy) {}
      }
      res.push(e);
    }
    return { count: res.length, items: res, coordinateNote: "x/y from the artboard's top-left, y down, points." };
  }

  /* ----- find + modify in one pass ----- */
  if (action === "ai.item.modifyMatching") {
    var docM = __aiRequireDoc();
    var crit = params.where || {};
    var abM = typeof crit.artboardIndex === "number" ? docM.artboards[crit.artboardIndex].artboardRect : null;
    var set = params.set || {};
    var font = set.font || set.fontFamily ? __aiResolveFont(set) : null;
    var fillC = set.fillColor ? __aiParseColor(set.fillColor) : null;
    var strokeC = set.strokeColor ? __aiParseColor(set.strokeColor) : null;
    var matched = 0,
      updated = 0,
      skipped = 0,
      uu = [];
    for (var k = 0; k < docM.pageItems.length; k++) {
      var itm = docM.pageItems[k];
      if (!__aiMatches(itm, crit, abM)) continue;
      matched++;
      if (__aiIsInHiddenOrLocked(itm) && set.hidden === undefined && set.locked === undefined) {
        skipped++;
        continue;
      }
      if (params.dryRun) {
        if (uu.length < 200) uu.push(__aiUuid(itm));
        continue;
      }
      if (fillC || strokeC || typeof set.strokeWidth === "number") __aiPaint(itm, fillC, strokeC, set.strokeWidth);
      if (typeof set.opacity === "number") itm.opacity = set.opacity;
      if (typeof set.hidden === "boolean") itm.hidden = set.hidden;
      if (typeof set.locked === "boolean") itm.locked = set.locked;
      if (itm.typename === "TextFrame") {
        if (font) itm.textRange.characterAttributes.textFont = font;
        if (typeof set.fontSize === "number") itm.textRange.characterAttributes.size = set.fontSize;
      }
      updated++;
      if (uu.length < 200) uu.push(__aiUuid(itm));
    }
    return { matched: matched, updated: params.dryRun ? 0 : updated, skippedLockedOrHidden: skipped, dryRun: Boolean(params.dryRun), uuids: uu };
  }

  /* ----- style-preserving text replace ----- */
  if (action === "ai.text.replace") {
    var docT = __aiRequireDoc();
    if (!params.search) __mcpFail("INVALID_PARAMS", "search is required.");
    var frames = [];
    if ((params.uuids instanceof Array && params.uuids.length) || (params.itemNames instanceof Array && params.itemNames.length)) {
      var picked = __aiCollectItems(docT, { uuids: params.uuids, itemNames: params.itemNames, useSelection: false });
      for (var pf = 0; pf < picked.length; pf++) if (picked[pf].typename === "TextFrame") frames.push(picked[pf]);
    } else {
      var abT = typeof params.artboardIndex === "number" ? docT.artboards[params.artboardIndex].artboardRect : null;
      for (var tf = 0; tf < docT.textFrames.length; tf++) {
        if (abT && !__aiIntersects(docT.textFrames[tf].visibleBounds, abT)) continue;
        frames.push(docT.textFrames[tf]);
      }
    }
    var src = __aiEscapeRe(params.search);
    if (params.wholeWord) src = "(^|[^A-Za-z0-9_\\u00C0-\\u024F])(" + src + ")(?=$|[^A-Za-z0-9_\\u00C0-\\u024F])";
    else src = "()(" + src + ")";
    var re = new RegExp(src, params.caseSensitive ? "g" : "gi");
    var total = 0,
      changedFrames = [],
      skippedFrames = [];
    for (var f2 = 0; f2 < frames.length; f2++) {
      var fr = frames[f2];
      if (__aiIsInHiddenOrLocked(fr)) {
        skippedFrames.push({ uuid: __aiUuid(fr), reason: "locked or hidden" });
        continue;
      }
      var text = String(fr.textRange.contents);
      var hits = [];
      var mm;
      re.lastIndex = 0;
      while ((mm = re.exec(text)) !== null) {
        hits.push(mm.index + mm[1].length);
        if (params.occurrences === "first") break;
        if (mm[0].length === 0) re.lastIndex++;
      }
      if (!hits.length) continue;
      for (var hi = hits.length - 1; hi >= 0; hi--) {
        var rng = __aiCharRange(fr, hits[hi], params.search.length);
        rng.contents = String(params.replace);
      }
      total += hits.length;
      changedFrames.push({ uuid: __aiUuid(fr), name: String(fr.name || ""), replacements: hits.length, overflowAfter: __aiTextOverflows(fr) });
      if (params.occurrences === "first") break;
    }
    return { replacements: total, frames: changedFrames, skipped: skippedFrames, note: "Each replacement keeps the style of the first character it replaces." };
  }

  /* ----- replace one font with another, document-wide ----- */
  if (action === "ai.text.replaceFont") {
    var docF2 = __aiRequireDoc();
    var findFam = String(params.findFontFamily || "").toLowerCase();
    var findSty = params.findFontStyle ? String(params.findFontStyle).toLowerCase() : null;
    if (!findFam) __mcpFail("INVALID_PARAMS", "findFontFamily is required.");
    var to = __aiResolveFont({ font: params.replaceFont, fontFamily: params.replaceFontFamily, fontStyle: params.replaceFontStyle });
    var chars = 0,
      framesF = 0;
    for (var x = 0; x < docF2.textFrames.length; x++) {
      var fx = docF2.textFrames[x];
      if (__aiIsInHiddenOrLocked(fx)) continue;
      var runs = __aiFontRuns(fx, 400);
      var hitF = false;
      for (var rr = 0; rr < runs.length; rr++) {
        var ru = runs[rr];
        if (ru.fontFamily.toLowerCase() !== findFam) continue;
        if (findSty && ru.fontStyle.toLowerCase() !== findSty) continue;
        __aiCharRange(fx, ru.start, ru.length).characterAttributes.textFont = to;
        chars += ru.length;
        hitF = true;
      }
      if (hitF) framesF++;
    }
    return { replacedCharacters: chars, frames: framesF, font: { family: String(to.family), style: String(to.style), postScriptName: String(to.name) } };
  }

  /* ----- path cleanup ----- */
  if (action === "ai.path.cleanup") {
    var docP = __aiRequireDoc();
    var tgt = __aiCollectItems(docP, params);
    var mode = params.mode === "smooth" ? "smooth" : "simplify";
    var tol = typeof params.tolerance === "number" ? params.tolerance : 1;
    var smooth = typeof params.smoothing === "number" ? params.smoothing : 1;
    var corner = typeof params.cornerAngle === "number" ? params.cornerAngle : 100;
    var paths = [];
    for (var tt = 0; tt < tgt.length; tt++) __aiPathsOf(tgt[tt], paths);
    var done = [],
      before = 0,
      after = 0;
    for (var pi = 0; pi < paths.length; pi++) {
      if (__aiIsInHiddenOrLocked(paths[pi])) continue;
      var rsl = __aiCleanupOne(paths[pi], mode, tol, smooth, corner);
      if (!rsl) continue;
      before += rsl.before;
      after += rsl.after;
      done.push({ uuid: __aiUuid(paths[pi]), before: rsl.before, after: rsl.after });
    }
    var hint = null;
    if (mode === "simplify" && done.length && after >= before) hint = "No anchor could go within " + tol + " pt: the wobble is bigger than the tolerance. Raise tolerance (about the size of the wobble) and run again.";
    return { mode: mode, paths: done.length, anchorsBefore: before, anchorsAfter: after, hint: hint, items: done.slice(0, 100) };
  }

  /* ----- preflight ----- */
  if (action === "ai.preflight") {
    var docQ = __aiRequireDoc();
    var intent = params.intent === "screen" ? "screen" : "print";
    var minPpi = typeof params.minPpi === "number" ? params.minPpi : (intent === "print" ? 300 : 72);
    var minText = typeof params.minTextSize === "number" ? params.minTextSize : (intent === "print" ? 6 : 8);
    var minStroke = typeof params.minStroke === "number" ? params.minStroke : (intent === "print" ? 0.25 : 0.5);
    var cmykDoc = docQ.documentColorSpace === DocumentColorSpace.CMYK;
    var F = {};
    var add = function (tag, display, item, facts) {
      if (!F[tag]) F[tag] = { tag: tag, display: display, count: 0, objects: [] };
      F[tag].count++;
      if (F[tag].objects.length < 50) {
        var o = { uuid: __aiUuid(item), name: String(item.name || ""), typename: String(item.typename) };
        for (var fk in facts) o[fk] = facts[fk];
        F[tag].objects.push(o);
      }
    };
    var abRects = [];
    for (var q = 0; q < docQ.artboards.length; q++) abRects.push(docQ.artboards[q].artboardRect);
    var fontsUsed = {};
    for (var z = 0; z < docQ.pageItems.length; z++) {
      var pi2 = docQ.pageItems[z];
      var ty = pi2.typename;
      var insideAny = false;
      for (var ar = 0; ar < abRects.length; ar++) if (__aiIntersects(pi2.visibleBounds, abRects[ar])) insideAny = true;
      var topLevel = pi2.parent && pi2.parent.typename === "Layer";
      if (topLevel && !insideAny) add("offArtboard", "Object outside every artboard", pi2, {});
      if (topLevel && pi2.hidden) add("hidden", "Hidden object", pi2, {});
      if (ty === "PathItem") {
        if (pi2.pathPoints.length <= 1) add("strayPoint", "Stray point (path with one anchor)", pi2, {});
        if (pi2.stroked && pi2.strokeWidth > 0 && pi2.strokeWidth < minStroke && !pi2.clipping) add("thinStroke", "Stroke thinner than " + minStroke + " pt", pi2, { strokeWidth: pi2.strokeWidth });
        if (intent === "print") {
          if (cmykDoc && ((pi2.filled && pi2.fillColor.typename === "RGBColor") || (pi2.stroked && pi2.strokeColor.typename === "RGBColor"))) add("rgbInCmyk", "RGB colour in a CMYK document", pi2, {});
          if (pi2.filled && pi2.fillOverprint && __aiColorHex(pi2.fillColor) === "#FFFFFF") add("whiteOverprint", "White set to overprint (disappears in print)", pi2, {});
          try {
            if ((pi2.filled && pi2.fillColor.typename === "SpotColor" && String(pi2.fillColor.spot.name) === "[Registration]") || (pi2.stroked && pi2.strokeColor.typename === "SpotColor" && String(pi2.strokeColor.spot.name) === "[Registration]")) add("registrationColor", "Registration colour on artwork", pi2, {});
          } catch (_eR) {}
        }
      } else if (ty === "TextFrame") {
        if (String(pi2.contents) === "") add("emptyText", "Empty text frame", pi2, {});
        if (__aiTextOverflows(pi2)) add("textOverflow", "Text does not fit its frame", pi2, { contents: String(pi2.contents).substring(0, 60) });
        var runsQ = __aiFontRuns(pi2, 60);
        var small = null;
        for (var rq = 0; rq < runsQ.length; rq++) {
          fontsUsed[runsQ[rq].postScriptName] = runsQ[rq].fontFamily + " " + runsQ[rq].fontStyle;
          if (runsQ[rq].size < minText) small = runsQ[rq].size;
        }
        if (small !== null) add("smallText", "Text smaller than " + minText + " pt", pi2, { size: small });
      } else if (ty === "PlacedItem" || ty === "RasterItem") {
        var ppi = __aiEffectivePpi(pi2);
        if (ppi !== null && ppi < minPpi) add("lowResolution", "Image below " + minPpi + " ppi", pi2, { effectivePpi: ppi });
        if (ty === "PlacedItem") {
          try {
            if (!pi2.file || !pi2.file.exists) add("missingLink", "Linked file missing", pi2, {});
          } catch (_eLk) {
            add("missingLink", "Linked file missing", pi2, {});
          }
        } else {
          add("embeddedImage", "Embedded image (not linked)", pi2, {});
          try {
            if (intent === "print" && cmykDoc && pi2.imageColorSpace === ImageColorSpace.RGB) add("rgbImage", "RGB image in a CMYK document", pi2, {});
          } catch (_eIc) {}
        }
      }
    }
    var findings = [];
    for (var tk in F) findings.push(F[tk]);
    var spots = [];
    for (var sp2 = 0; sp2 < docQ.spots.length; sp2++) {
      var nm = String(docQ.spots[sp2].name);
      if (nm !== "[Registration]") spots.push(nm);
    }
    var fl = [];
    for (var fu in fontsUsed) fl.push({ postScriptName: fu, name: fontsUsed[fu] });
    var docInfo = {
      name: String(docQ.name),
      colorMode: __aiEnumName(docQ.documentColorSpace),
      rasterEffectsPpi: docQ.rasterEffectSettings ? docQ.rasterEffectSettings.resolution : null,
      artboards: docQ.artboards.length,
      spotColors: spots,
      fonts: fl,
      bleed: "not readable by script: check File > Document Setup"
    };
    if (intent === "print" && !cmykDoc) findings.push({ tag: "rgbDocument", display: "Document is RGB (print usually needs CMYK)", count: 1, objects: [] });
    if (intent === "print" && docInfo.rasterEffectsPpi && docInfo.rasterEffectsPpi < 300) findings.push({ tag: "lowRasterEffects", display: "Raster effects at " + docInfo.rasterEffectsPpi + " ppi (print: 300)", count: 1, objects: [] });
    return { intent: intent, thresholds: { minPpi: minPpi, minTextSize: minText, minStroke: minStroke }, document: docInfo, findings: findings, issues: findings.length };
  }

  /* ----- export: more formats, and specific objects ----- */
  if (action === "ai.export.file" && params.uuids instanceof Array && params.uuids.length) {
    var docE = __aiRequireDoc();
    var picks = __aiCollectItems(docE, { uuids: params.uuids, useSelection: false });
    var bb = [];
    for (var pk = 0; pk < picks.length; pk++) bb.push(picks[pk].visibleBounds);
    var ub = __aiUnion(bb);
    var padE = typeof params.padding === "number" ? params.padding : 0;
    var tmp = app.documents.add(docE.documentColorSpace, ub[2] - ub[0] + 2 * padE, ub[1] - ub[3] + 2 * padE);
    try {
      for (var pk2 = 0; pk2 < picks.length; pk2++) picks[pk2].duplicate(tmp.layers[0], ElementPlacement.PLACEATEND);
      var tb = [];
      for (var tq = 0; tq < tmp.pageItems.length; tq++) if (tmp.pageItems[tq].parent.typename === "Layer") tb.push(tmp.pageItems[tq].visibleBounds);
      var tu = __aiUnion(tb);
      tmp.artboards[0].artboardRect = [tu[0] - padE, tu[1] + padE, tu[2] + padE, tu[3] - padE];
      var p2 = {};
      for (var key in params) p2[key] = params[key];
      p2.uuids = null;
      p2.artboardIndex = 0;
      p2.__tempDocument = true;
      var r2 = __aiDispatch("ai.export.file", p2);
      r2.objects = picks.length;
      return r2;
    } finally {
      try {
        tmp.close(SaveOptions.DONOTSAVECHANGES);
      } catch (_eClose) {}
      try {
        app.activeDocument = docE;
      } catch (_eAct) {}
    }
  }

  if (action === "ai.export.file" && /^(pdf|eps|tiff|tif|psd|dxf|dwg|webp)$/i.test(String(params.format || ""))) {
    var docX = __aiRequireDoc();
    var fmtX = String(params.format).toLowerCase();
    var out = __mcpPrepareOutputFile(params.filePath);
    var abX = typeof params.artboardIndex === "number" ? params.artboardIndex : null;
    var res2 = typeof params.resolution === "number" ? params.resolution : 300;
    if (fmtX === "pdf" || fmtX === "eps") {
      // saveAs re-targets the document to the new file: the original is reopened afterwards. An unsaved
      // document (except the temporary one of an object export) would become the PDF itself, so it is refused.
      var keep = null;
      try {
        keep = docX.fullName && docX.fullName.exists && !/\.(pdf|eps)$/i.test(docX.fullName.fsName) ? docX.fullName : null;
      } catch (_eK) {}
      if (!keep && !params.__tempDocument) __mcpFail("SAVE_REQUIRED", "Save the document as .ai first (ai_manage_document operation save with a .ai filePath): exporting an unsaved document to " + fmtX.toUpperCase() + " would turn it into that file.");
      var so;
      if (fmtX === "pdf") {
        so = new PDFSaveOptions();
        if (params.pdfPreset) so.pDFPreset = params.pdfPreset;
        so.preserveEditability = false;
        so.viewAfterSaving = false;
      } else {
        so = new EPSSaveOptions();
        so.embedAllFonts = true;
      }
      if (abX !== null) {
        so.saveMultipleArtboards = true;
        so.artboardRange = String(abX + 1);
      }
      if (keep) docX.save();
      docX.saveAs(out, so);
      if (keep) __aiRestoreDocPath(app.activeDocument, keep);
    } else if (fmtX === "webp") {
      if (typeof ExportForScreensType === "undefined" || typeof ExportForScreensType.SE_WEBP === "undefined") __mcpFail("ACTION_NOT_SUPPORTED", "This Illustrator has no WebP export (needs Illustrator 2023 or newer).");
      var stage = new Folder(Folder.temp.fsName + "/mcp_ai_webp_" + new Date().getTime());
      __mcpEnsureFolder(stage);
      var wo = new ExportForScreensOptionsWebP();
      try {
        wo.scaleType = ExportForScreensScaleType.SCALEBYFACTOR;
        wo.scaleTypeValue = (typeof params.scale === "number" ? params.scale : 100) / 100;
      } catch (_eW) {}
      var wi = new ExportForScreensItemToExport();
      wi.document = false;
      wi.artboards = String((abX !== null ? abX : docX.artboards.getActiveArtboardIndex()) + 1);
      docX.exportForScreens(stage, ExportForScreensType.SE_WEBP, wo, wi, "mcp_");
      var prod = __aiFindFirstFile(stage, /\.webp$/i);
      if (!prod) __mcpFail("SAVE_FAILED", "Illustrator produced no WebP file.");
      if (out.exists) out.remove();
      __mcpCopyFile(prod, out);
      prod.remove();
    } else if (fmtX === "dxf" || fmtX === "dwg") {
      var ao = new ExportOptionsAutoCAD();
      ao.exportFileFormat = fmtX === "dxf" ? AutoCADExportFileFormat.DXF : AutoCADExportFileFormat.DWG;
      ao.exportSelectedArtOnly = false;
      ao.alterPathsForAppearance = true;
      ao.convertTextToOutlines = true;
      docX.exportFile(out, ExportType.AUTOCAD, ao);
    } else {
      var prevA = docX.artboards.getActiveArtboardIndex();
      if (abX !== null) docX.artboards.setActiveArtboardIndex(abX);
      try {
        if (fmtX === "psd") {
          var po = new ExportOptionsPhotoshop();
          po.resolution = res2;
          po.antiAliasing = true;
          po.writeLayers = params.layers !== false;
          po.editableText = params.layers !== false;
          po.imageColorSpace = docX.documentColorSpace === DocumentColorSpace.CMYK ? ImageColorSpace.CMYK : ImageColorSpace.RGB;
          po.saveMultipleArtboards = true;
          po.artboardRange = String(docX.artboards.getActiveArtboardIndex() + 1);
          docX.exportFile(out, ExportType.PHOTOSHOP, po);
        } else {
          var to2 = new ExportOptionsTIFF();
          to2.resolution = res2;
          to2.antiAliasing = AntiAliasingMethod.ARTOPTIMIZED;
          to2.imageColorSpace = docX.documentColorSpace === DocumentColorSpace.CMYK ? ImageColorSpace.CMYK : ImageColorSpace.RGB;
          to2.lZWCompression = true;
          to2.saveMultipleArtboards = true;
          to2.artboardRange = String(docX.artboards.getActiveArtboardIndex() + 1);
          docX.exportFile(out, ExportType.TIFF, to2);
        }
      } finally {
        try {
          docX.artboards.setActiveArtboardIndex(prevA);
        } catch (_ePa) {}
      }
    }
    // multi-artboard exports may add the artboard name to the file name: find what was written
    var written = new File(out.fsName);
    if (!written.exists) {
      var base = out.name.replace(/\.[^.]+$/, "");
      var extRe = fmtX === "tif" || fmtX === "tiff" ? "tiff?" : fmtX;
      var cand = __aiFindFirstFile(out.parent, new RegExp("^" + __aiEscapeRe(base) + ".*\\." + extRe + "$", "i"));
      if (cand) {
        __mcpCopyFile(cand, out);
        cand.remove();
        written = new File(out.fsName);
      }
    }
    if (!written.exists) __mcpFail("SAVE_FAILED", "Illustrator reported no error but " + out.fsName + " does not exist.");
    return { exported: true, format: fmtX, filePath: out.fsName, bytes: written.length };
  }

  return undefined;
}

/** Plain black (K 95+ with little CMY, gray 95+, RGB 0,0,0): what overprints in a classic black trap. */
/** False for items that are not part of the art: hidden, guides, or on a hidden or non-printing layer
 * (style guide, icon grid) or on the crop-marks layer. Token, text and contrast checks skip them. */
function __aiOnWorkLayer(it) {
  try {
    if (it.hidden) return false;
    if (it.typename === "PathItem" && it.guides) return false;
  } catch (_eW) {}
  var L = null;
  try {
    L = it.layer;
  } catch (_eL) {
    return true;
  }
  while (L && L.typename === "Layer") {
    if (!L.printable || !L.visible || String(L.name) === "Marcas de corte") return false;
    L = L.parent;
  }
  return true;
}

function __aiIsBlack(c) {
  if (!c) return false;
  var t = c.typename;
  if (t === "CMYKColor") return c.black >= 95 && c.cyan + c.magenta + c.yellow <= 10;
  if (t === "GrayColor") return c.gray >= 95;
  if (t === "RGBColor") return c.red < 3 && c.green < 3 && c.blue < 3;
  if (t === "SpotColor") {
    try {
      return __aiIsBlack(c.spot.color) && /black|preto/i.test(String(c.spot.name));
    } catch (_e) {
      return false;
    }
  }
  return false;
}

function __aiDispatch(action, params, _options) {
  var __prod = __aiProduction(action, params || {});
  if (__prod !== undefined) return __prod;

  if (action === "adobe.ping") {
    return { pong: true, app: "illustrator", version: String(app.version), documents: app.documents.length };
  }
  if (action === "adobe.history") {
    // jradb_history: list / undo / redo / revertTo on the app's own history (sent without an undo wrapper).
    var hOp = params.operation || "list";
    var hSteps = Math.max(1, Math.min(50, Number(params.steps) || 1));
    if (app.documents.length === 0) __mcpFail("NO_DOCUMENT", "No open Illustrator document.");
    if (hOp === "list" || hOp === "revertTo") {
      __mcpFail("UNSUPPORTED", "Illustrator's scripting has no history list. Use operation 'undo' or 'redo' with steps.");
    }
    var hDone = 0;
    for (var hi = 0; hi < hSteps; hi++) {
      try {
        if (hOp === "undo") app.undo();
        else app.redo();
        hDone++;
      } catch (_eH) {
        break;
      }
    }
    return { app: "illustrator", document: app.activeDocument.name, operation: hOp, steps: hDone, requested: hSteps };
  }
  if (action === "adobe.checkpoint") {
    if (app.documents.length === 0) throw new Error("No open Illustrator document to checkpoint.");
    var cpA = app.activeDocument;
    var cpAOrig = null;
    try {
      if (cpA.path && String(cpA.path) !== "" && cpA.fullName.exists) cpAOrig = cpA.fullName;
    } catch (_eCpAi) {
      cpAOrig = null;
    }
    var cpADest = __mcpCheckpointFile(cpA.name, "ai", params.label, params.folder, cpAOrig);
    if (cpAOrig && /\.ai$/i.test(cpAOrig.name)) {
      var cpADirty = !cpA.saved;
      if (cpADirty) cpA.save();
      __mcpCopyFile(cpAOrig, cpADest);
      return {
        app: "illustrator",
        document: cpA.name,
        checkpointPath: cpADest.fsName,
        method: cpADirty ? "saved the document, then copied the .ai" : "copied the saved .ai",
        savedOriginal: cpADirty,
        documentPathChanged: false
      };
    }
    // Illustrator has no "save a copy": a document without a native .ai file is saved as the checkpoint.
    cpA.saveAs(cpADest, new IllustratorSaveOptions());
    return {
      app: "illustrator",
      document: cpA.name,
      checkpointPath: cpADest.fsName,
      method: "saved as .ai (the document had no .ai file)",
      savedOriginal: false,
      documentPathChanged: true,
      note: "The open document now points to the checkpoint file; later saves go there."
    };
  }
  params = params || {};

  if (action === "ai.layout.info") {
    // Item tree per layer for ai_organize (bounds already in artboard px, top-left origin, y down).
    var docLI = __aiRequireDoc();
    var abLI = typeof params.artboardIndex === "number" ? params.artboardIndex : docLI.artboards.getActiveArtboardIndex();
    var rectLI = docLI.artboards[abLI].artboardRect;
    var kindLI = function (it) {
      var t = String(it.typename);
      if (t === "TextFrame") return "text";
      if (t === "GroupItem") return "group";
      if (t === "PathItem" || t === "CompoundPathItem") return "shape";
      if (t === "PlacedItem" || t === "RasterItem") return "pixel";
      if (t === "SymbolItem") return "smart";
      return "other";
    };
    var nodeLI = function (it, depth) {
      var gb = it.geometricBounds;
      var n = {
        id: __aiUuid(it),
        name: String(it.name || ""),
        kind: kindLI(it),
        bounds: [gb[0] - rectLI[0], rectLI[1] - gb[1], gb[2] - rectLI[0], rectLI[1] - gb[3]],
        visible: !it.hidden
      };
      if (n.kind === "text") {
        try { n.text = String(it.contents).slice(0, 80); } catch (_eTx) {}
      }
      if (n.kind === "group" && depth < 6 && !it.clipped) {
        n.children = [];
        for (var c = 0; c < it.pageItems.length; c++) n.children.push(nodeLI(it.pageItems[c], depth + 1));
      }
      return n;
    };
    var layersLI = [];
    for (var lyI = 0; lyI < docLI.layers.length; lyI++) {
      var lyr = docLI.layers[lyI];
      var kids = [];
      for (var pi = 0; pi < lyr.pageItems.length; pi++) kids.push(nodeLI(lyr.pageItems[pi], 0));
      layersLI.push({ id: "layer:" + lyI, name: String(lyr.name), kind: "group", bounds: null, visible: lyr.visible, children: kids });
    }
    return { documentName: docLI.name, width: rectLI[2] - rectLI[0], height: rectLI[1] - rectLI[3], layers: layersLI };
  }

  if (action === "ai.layout.groupPlan") {
    // Groups by uuid, children first. The group takes the place of its topmost member, so the stacking stays.
    var docGP = __aiRequireDoc();
    var madeGP = [];
    var failedGP = [];
    var byUuid = function (u) {
      try { return docGP.getPageItemFromUuid(String(u)); } catch (_eGu) { return null; }
    };
    var zOf = function (it) {
      // position among siblings, 0 = top
      var par = it.parent;
      for (var z = 0; z < par.pageItems.length; z++) if (par.pageItems[z] === it) return z;
      return 0;
    };
    var buildGP = function (g) {
      var items = [];
      var m;
      for (m = 0; m < (g.members || []).length; m++) {
        var it = byUuid(g.members[m]);
        if (it) items.push(it);
      }
      for (m = 0; m < (g.children || []).length; m++) {
        var sub = buildGP(g.children[m]);
        if (sub) items.push(sub);
      }
      if (items.length < 2) return items.length === 1 ? items[0] : null;
      try {
        items.sort(function (a, b) { return zOf(a) - zOf(b); });
        var grp = items[0].parent.groupItems.add();
        grp.move(items[0], ElementPlacement.PLACEBEFORE);
        for (var k = 0; k < items.length; k++) items[k].move(grp, ElementPlacement.PLACEATEND);
        grp.name = String(g.name);
        madeGP.push({ name: grp.name, uuid: __aiUuid(grp), items: items.length });
        return grp;
      } catch (eGP) {
        failedGP.push({ name: g.name, error: String(eGP) });
        return null;
      }
    };
    for (var gi = 0; gi < (params.groups || []).length; gi++) buildGP(params.groups[gi]);
    return { documentName: docGP.name, created: madeGP, failed: failedGP };
  }

  if (action === "ai.recipe.carouselArtboards") {
    // Seamless carousel in Illustrator: N artboards side by side with no space between them (Rearrange All with
    // spacing 0), named 01..N, plus a locked "Guias" layer with the seams and the safe margins as guides.
    var cwA = Number(params.cardWidth) || 1080;
    var chA = Number(params.cardHeight) || 1350;
    var nA = Math.max(2, Math.min(20, Number(params.count) || 5));
    var mgA = typeof params.margin === "number" ? params.margin : 80;
    var bigA = params.largeCanvas === true;
    if (!bigA && nA * cwA > 16000) __mcpFail("INVALID_PARAMS", nA + " cards of " + cwA + " pt make " + (nA * cwA) + " pt: wider than the normal Illustrator canvas. Pass largeCanvas: true.");
    var docA = null;
    if (bigA) {
      // A document created wider than the normal canvas (~16383 pt) opens on Illustrator's large canvas (scale
      // factor 10). From a script 10000 px is not enough (tested 24/11/2026: 10000 -> scale 1, 20000 -> scale 10).
      var preA = new DocumentPreset();
      preA.width = 20000;
      preA.height = chA;
      preA.colorMode = DocumentColorSpace.RGB;
      preA.units = RulerUnits.Pixels;
      preA.numArtboards = 1;
      if (params.title) preA.title = String(params.title);
      docA = app.documents.addDocument("Web", preA, false);
    } else {
      docA = app.documents.add(DocumentColorSpace.RGB, cwA, chA);
    }
    // On the large canvas the DOM works in scaled units: 1 unit = scaleFactor pt.
    var sfA = 1;
    try {
      if (typeof docA.scaleFactor === "number" && docA.scaleFactor > 0) sfA = docA.scaleFactor;
    } catch (_eSf) {}
    if (bigA && sfA === 1) {
      var rq = docA.artboards[0].artboardRect;
      var wq = rq[2] - rq[0];
      if (wq > 0 && Math.round(20000 / wq) > 1) sfA = Math.round(20000 / wq);
    }
    if (bigA && sfA === 1 && nA * cwA > 16000) {
      docA.close(SaveOptions.DONOTSAVECHANGES);
      __mcpFail("UNSUPPORTED", "Illustrator did not open the document on the large canvas; build this carousel in Photoshop (ps_recipe_carousel_setup).");
    }
    var uA = function (v) { return v / sfA; };
    var r0 = docA.artboards[0].artboardRect; // [left, top, right, bottom], y up
    var left0 = r0[0], top0 = r0[1];
    docA.artboards[0].artboardRect = [left0, top0, left0 + uA(cwA), top0 - uA(chA)];
    docA.artboards[0].name = "01";
    for (var a = 1; a < nA; a++) {
      var ab = docA.artboards.add([left0 + uA(a * cwA), top0, left0 + uA((a + 1) * cwA), top0 - uA(chA)]);
      ab.name = (a + 1 < 10 ? "0" : "") + (a + 1);
    }
    var art = docA.layers[0];
    art.name = "Arte";
    var gl = docA.layers.add();
    gl.name = "Guias";
    var guideLine = function (x1, y1, x2, y2) {
      var pth = gl.pathItems.add();
      pth.setEntirePath([[x1, y1], [x2, y2]]);
      pth.guides = true;
    };
    var bottom0 = top0 - uA(chA);
    for (var s1 = 0; s1 < nA; s1++) {
      var x0 = left0 + uA(s1 * cwA);
      if (mgA > 0) {
        guideLine(x0 + uA(mgA), top0, x0 + uA(mgA), bottom0);
        guideLine(x0 + uA(cwA - mgA), top0, x0 + uA(cwA - mgA), bottom0);
      }
    }
    if (mgA > 0) {
      guideLine(left0, top0 - uA(mgA), left0 + uA(nA * cwA), top0 - uA(mgA));
      guideLine(left0, bottom0 + uA(mgA), left0 + uA(nA * cwA), bottom0 + uA(mgA));
    }
    gl.locked = true;
    docA.activeLayer = art;
    var outA = { document: docA.name, artboards: nA, cardWidth: cwA, cardHeight: chA, margin: mgA, totalWidth: nA * cwA, origin: [left0, top0], largeCanvas: sfA > 1, scaleFactor: sfA };
    if (sfA > 1) outA.note = "Large canvas: script coordinates in this document are pt / " + sfA + " (a 1080 pt card is " + uA(1080) + " units). Export for Screens at 100 % still gives cards of " + cwA + " px (tested 24/11/2026).";
    if (params.filePath) {
      var prevUilA = app.userInteractionLevel;
      app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;
      try {
        var tgt = __mcpPrepareOutputFile(params.filePath);
        docA.saveAs(tgt, new IllustratorSaveOptions());
        outA.filePath = tgt.fsName;
        outA.document = docA.name;
      } finally {
        app.userInteractionLevel = prevUilA;
      }
    }
    return outA;
  }

  if (action === "ai.batch") {
    return __mcpBatch(params, "ai");
  }

  if (action === "ai.doc.getInfo") {
    if (!app.documents || app.documents.length === 0) {
      return { hasOpenDocument: false, openDocumentCount: 0 };
    }
    var doc = app.activeDocument;
    var artboards = [];
    for (var a = 0; a < doc.artboards.length; a++) {
      var ab = doc.artboards[a];
      artboards.push({
        index: a,
        name: ab.name,
        artboardRect: ab.artboardRect
      });
    }
    var layers = [];
    for (var l = 0; l < doc.layers.length; l++) {
      var lyr = doc.layers[l];
      layers.push({
        index: l,
        name: lyr.name,
        visible: lyr.visible,
        locked: lyr.locked,
        pageItemsCount: lyr.pageItems ? lyr.pageItems.length : 0
      });
    }
    return {
      hasOpenDocument: true,
      openDocumentCount: app.documents.length,
      name: doc.name,
      width: doc.width,
      height: doc.height,
      colorSpace: String(doc.documentColorSpace),
      activeArtboardIndex: doc.artboards.getActiveArtboardIndex(),
      artboards: artboards,
      layers: layers,
      pageItemsCount: doc.pageItems ? doc.pageItems.length : 0
    };
  }

  if (action === "ai.doc.manage") {
    var op = params.operation || "create";
    if (op === "create") {
      var cs = (params.colorSpace === "CMYK") ? DocumentColorSpace.CMYK : DocumentColorSpace.RGB;
      var w = params.width || 1920;
      var h = params.height || 1080;
      var numAb = params.numArtboards || 1;
      var newDoc = null;
      if (params.title) {
        // Document.name is read-only; the title of a new document comes from a DocumentPreset.
        try {
          var pre = new DocumentPreset();
          pre.title = String(params.title);
          pre.width = w;
          pre.height = h;
          pre.colorMode = cs;
          pre.numArtboards = numAb;
          pre.units = RulerUnits.Points;
          newDoc = app.documents.addDocument(cs === DocumentColorSpace.CMYK ? "Print" : "Web", pre, false);
        } catch (_ePreset) {
          newDoc = null;
        }
      }
      if (!newDoc) newDoc = app.documents.add(cs, w, h, numAb);
      return {
        operation: "create",
        name: newDoc.name,
        width: newDoc.width,
        height: newDoc.height,
        artboardRect: newDoc.artboards[0].artboardRect,
        coordinateNote: "artboardRect is [left, top, right, bottom] with Y growing upward. A point 'd' px below the artboard top is y = top - d."
      };
    }
    if (op === "open") {
      var fOpen = new File(params.filePath);
      if (!fOpen.exists) throw new Error("File not found: " + params.filePath);
      var opened = app.open(fOpen);
      return { operation: "open", name: opened.name, filePath: fOpen.fsName };
    }
    if (op === "save") {
      var docSave = __aiRequireDoc();
      // Never let Illustrator open its Save As dialog: it blocks the app until someone clicks it.
      var prevUil = app.userInteractionLevel;
      app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;
      try {
        if (params.filePath) {
          var saveTarget = __mcpPrepareOutputFile(params.filePath);
          docSave.saveAs(saveTarget, new IllustratorSaveOptions());
          __mcpVerifySaved(saveTarget, docSave.fullName ? docSave.fullName.fsName : null);
          return { operation: "save", name: docSave.name, filePath: saveTarget.fsName, saved: true };
        }
        var everSaved = false;
        try {
          everSaved = !!(docSave.fullName && docSave.fullName.exists);
        } catch (_eFull) {}
        if (!everSaved) {
          __mcpFail("INVALID_PARAMS", "This document was never saved: pass filePath so Illustrator does not open its Save As dialog.");
        }
        docSave.save();
        return { operation: "save", name: docSave.name, filePath: docSave.fullName.fsName, saved: true };
      } finally {
        app.userInteractionLevel = prevUil;
      }
    }
    if (op === "close") {
      var docClose = __aiRequireDoc();
      var closedName = docClose.name;
      // never throw away work silently: unsaved changes need saveChanges or discardChanges
      if (!params.saveChanges && params.discardChanges !== true && docClose.saved === false) {
        __mcpFail("UNSAVED_CHANGES", "'" + closedName + "' has unsaved changes. Pass saveChanges: true to save, or discardChanges: true to close without saving.");
      }
      docClose.close(params.saveChanges ? SaveOptions.SAVECHANGES : SaveOptions.DONOTSAVECHANGES);
      return { operation: "close", closedName: closedName };
    }
    throw new Error("Unsupported ai.doc.manage operation: " + op);
  }

  if (action === "ai.artboard.manage") {
    var docAb = __aiRequireDoc();
    var abOp = params.operation || "add";
    if (abOp === "add") {
      var rect = params.rect || [0, 1080, 1920, 0];
      var addedAb = docAb.artboards.add(rect);
      if (params.name) addedAb.name = params.name;
      return { operation: "add", name: addedAb.name, count: docAb.artboards.length };
    }
    if (abOp === "setActive") {
      docAb.artboards.setActiveArtboardIndex(params.index || 0);
      return { operation: "setActive", activeIndex: docAb.artboards.getActiveArtboardIndex() };
    }
    if (abOp === "remove") {
      docAb.artboards[params.index || 0].remove();
      return { operation: "remove", count: docAb.artboards.length };
    }
    throw new Error("Unsupported ai.artboard.manage operation: " + abOp);
  }

  if (action === "ai.layer.manage") {
    var docL = __aiRequireDoc();
    var lOp = params.operation || "add";
    if (lOp === "add") {
      var newL = docL.layers.add();
      if (params.name) newL.name = params.name;
      return { operation: "add", name: newL.name, count: docL.layers.length };
    }
    var targetL = params.layerName ? docL.layers.getByName(params.layerName) : docL.layers[params.layerIndex || 0];
    if (lOp === "update") {
      if (params.newName) targetL.name = params.newName;
      if (typeof params.visible === "boolean") targetL.visible = params.visible;
      if (typeof params.locked === "boolean") targetL.locked = params.locked;
      return { operation: "update", name: targetL.name, visible: targetL.visible, locked: targetL.locked };
    }
    if (lOp === "delete") {
      var delName = targetL.name;
      targetL.remove();
      return { operation: "delete", deletedName: delName };
    }
    throw new Error("Unsupported ai.layer.manage operation: " + lOp);
  }

  if (action === "ai.vector.createShape") {
    var docS = __aiRequireDoc();
    var pItems = docS.activeLayer.pathItems;
    var st = params.shapeType || "rectangle";
    var top = typeof params.top === "number" ? params.top : 600;
    var left = typeof params.left === "number" ? params.left : 100;
    var width = params.width || 200;
    var height = params.height || 200;
    var shape = null;

    if (st === "rectangle") {
      shape = params.cornerRadius
        ? pItems.roundedRectangle(top, left, width, height, params.cornerRadius, params.cornerRadius)
        : pItems.rectangle(top, left, width, height);
    } else if (st === "ellipse") {
      shape = pItems.ellipse(top, left, width, height);
    } else if (st === "polygon") {
      shape = pItems.polygon(left + width / 2, top - height / 2, params.radius || (width / 2), params.sides || 6);
    } else if (st === "star") {
      shape = pItems.star(
        left + width / 2,
        top - height / 2,
        params.outerRadius || (width / 2),
        params.innerRadius || (width / 4),
        params.points || 5
      );
    } else {
      throw new Error("Unsupported shapeType: " + st);
    }

    if (params.name) shape.name = params.name;
    if (params.fillColor) {
      shape.filled = true;
      shape.fillColor = __aiMakeRgbColor(params.fillColor);
    } else if (params.filled === false) {
      shape.filled = false;
    }

    if (params.strokeColor || params.strokeWidth) {
      shape.stroked = true;
      if (params.strokeColor) shape.strokeColor = __aiMakeRgbColor(params.strokeColor);
      if (typeof params.strokeWidth === "number") shape.strokeWidth = params.strokeWidth;
    } else if (params.stroked === false) {
      shape.stroked = false;
    }

    if (typeof params.opacity === "number") shape.opacity = params.opacity;

    return {
      name: shape.name,
      shapeType: st,
      geometricBounds: shape.geometricBounds
    };
  }

  if (action === "ai.vector.createBezierPath") {
    var docB = __aiRequireDoc();
    var pathItem = docB.activeLayer.pathItems.add();
    if (params.name) pathItem.name = params.name;
    var pts = params.points || [];
    for (var p = 0; p < pts.length; p++) {
      var ptSpec = pts[p];
      var pp = pathItem.pathPoints.add();
      pp.anchor = ptSpec.anchor;
      pp.leftDirection = ptSpec.leftDirection || ptSpec.anchor;
      pp.rightDirection = ptSpec.rightDirection || ptSpec.anchor;
      pp.pointType = (ptSpec.pointType === "smooth") ? PointType.SMOOTH : PointType.CORNER;
    }
    pathItem.closed = params.closed !== false;

    if (params.fillColor) {
      pathItem.filled = true;
      pathItem.fillColor = __aiMakeRgbColor(params.fillColor);
    } else {
      pathItem.filled = false;
    }

    if (params.strokeColor || params.strokeWidth) {
      pathItem.stroked = true;
      if (params.strokeColor) pathItem.strokeColor = __aiMakeRgbColor(params.strokeColor);
      if (typeof params.strokeWidth === "number") pathItem.strokeWidth = params.strokeWidth;
    }

    return {
      name: pathItem.name,
      numPoints: pathItem.pathPoints.length,
      closed: pathItem.closed,
      geometricBounds: pathItem.geometricBounds
    };
  }

  if (action === "ai.text.create") {
    var docT = __aiRequireDoc();
    var tf = docT.activeLayer.textFrames.add();
    tf.contents = params.contents || "Text";
    tf.position = params.position || [100, 500];
    if (params.name) tf.name = params.name;

    var attr = tf.textRange.characterAttributes;
    if (params.fontSize) attr.size = params.fontSize;
    if (params.fillColor) attr.fillColor = __aiMakeRgbColor(params.fillColor);
    if (params.fontName && app.textFonts) {
      try {
        attr.textFont = app.textFonts.getByName(params.fontName);
      } catch (_eFont) {}
    }

    if (params.createOutlines === true) {
      var outlined = tf.createOutline();
      return { outlined: true, geometricBounds: outlined.geometricBounds };
    }

    return {
      name: tf.name,
      contents: tf.contents,
      geometricBounds: tf.geometricBounds
    };
  }

  if (action === "ai.text.onPath") {
    // Text on a circular arc (seal, badge, stamp): top text runs over the top of the circle, outside it;
    // bottom text runs under it, upright, on a slightly larger radius so both sit in the same ring.
    var docP = __aiRequireDoc();
    var abR = docP.artboards[docP.artboards.getActiveArtboardIndex()].artboardRect;
    var cxP = params.center ? params.center[0] : (abR[0] + abR[2]) / 2;
    var cyP = params.center ? params.center[1] : (abR[1] + abR[3]) / 2;
    var rP = params.radius || Math.min(abR[2] - abR[0], abR[1] - abR[3]) * 0.35;
    var sizeP = params.fontSize || Math.max(8, rP * 0.18);
    var made = [];
    var arc = function (r, a0, a1, name) {
      var path = docP.activeLayer.pathItems.add();
      path.name = name;
      var steps = Math.max(1, Math.ceil(Math.abs(a1 - a0) / 90));
      var d = (a1 - a0) / steps;
      var k = (4 / 3) * Math.tan((Math.abs(d) * Math.PI / 180) / 4) * r;
      var sgn = d > 0 ? 1 : -1;
      for (var i = 0; i <= steps; i++) {
        var t = (a0 + d * i) * Math.PI / 180;
        var ax = cxP + r * Math.cos(t), ay = cyP + r * Math.sin(t);
        var tx = -Math.sin(t) * sgn, ty = Math.cos(t) * sgn;
        var pp = path.pathPoints.add();
        pp.anchor = [ax, ay];
        pp.leftDirection = [ax - k * tx, ay - k * ty];
        pp.rightDirection = [ax + k * tx, ay + k * ty];
        pp.pointType = PointType.SMOOTH;
      }
      path.closed = false;
      path.stroked = false;
      path.filled = false;
      return path;
    };
    var style = function (tf) {
      var at = tf.textRange.characterAttributes;
      at.size = sizeP;
      if (params.fillColor) at.fillColor = __aiMakeRgbColor(params.fillColor);
      if (typeof params.tracking === "number") at.tracking = params.tracking;
      if (params.fontName) {
        try {
          at.textFont = app.textFonts.getByName(params.fontName);
        } catch (_eF) {}
      }
      tf.textRange.paragraphAttributes.justification = Justification.CENTER;
    };
    var span = typeof params.arcDegrees === "number" ? params.arcDegrees : 160;
    if (params.text) {
      var top = docP.textFrames.pathText(arc(rP, 90 + span / 2, 90 - span / 2, (params.name || "Selo") + " arco topo"));
      top.contents = params.text;
      top.name = (params.name || "Selo") + " texto topo";
      style(top);
      made.push(top);
    }
    if (params.bottomText) {
      var rb = rP + sizeP * 0.72;
      var bottom = docP.textFrames.pathText(arc(rb, 270 - span / 2, 270 + span / 2, (params.name || "Selo") + " arco base"));
      bottom.contents = params.bottomText;
      bottom.name = (params.name || "Selo") + " texto base";
      style(bottom);
      made.push(bottom);
    }
    if (!made.length) __mcpFail("INVALID_PARAMS", "Pass text and/or bottomText.");
    var out = [];
    for (var m = 0; m < made.length; m++) {
      var item = made[m];
      if (params.createOutlines === true) item = item.createOutline();
      out.push({ name: String(item.name), bounds: item.geometricBounds });
    }
    return { center: [cxP, cyP], radius: rP, fontSize: sizeP, items: out, note: "Text stays editable on its path (unless createOutlines). Check with ai_get_artboard_preview." };
  }

  if (action === "ai.export.artboardPreview") {
    var docPrev = __aiRequireDoc();
    var outFilePath = params.outputPath || (Folder.temp.fsName + "/ai_preview_" + new Date().getTime() + ".png");
    var outF = __mcpPrepareOutputFile(outFilePath);
    var opts = new ExportOptionsPNG24();
    opts.artBoardClipping = true;
    opts.transparency = params.transparency !== false;
    if (typeof params.scale === "number") {
      opts.horizontalScale = params.scale;
      opts.verticalScale = params.scale;
    }
    // B36 (18/11/2026): the PNG export clips to the ACTIVE artboard, so artboardIndex activates it first
    // and the previous one is restored afterwards.
    var prevAbIdx = docPrev.artboards.getActiveArtboardIndex();
    var wantAbIdx = prevAbIdx;
    if (typeof params.artboardIndex === "number") {
      if (params.artboardIndex < 0 || params.artboardIndex >= docPrev.artboards.length) {
        __mcpFail("INVALID_PARAMS", "artboardIndex " + params.artboardIndex + " is out of range (0.." + (docPrev.artboards.length - 1) + ").");
      }
      wantAbIdx = params.artboardIndex;
      docPrev.artboards.setActiveArtboardIndex(wantAbIdx);
    }
    try {
      docPrev.exportFile(outF, ExportType.PNG24, opts);
    } finally {
      if (wantAbIdx !== prevAbIdx) {
        try {
          docPrev.artboards.setActiveArtboardIndex(prevAbIdx);
        } catch (_eAbBack) {}
      }
    }
    var b64 = __aiEncodeFileToBase64(outF);
    return {
      documentName: docPrev.name,
      artboardIndex: wantAbIdx,
      artboardName: String(docPrev.artboards[wantAbIdx].name),
      outputPath: outF.fsName,
      previewBase64: b64,
      previewMimeType: "image/png"
    };
  }

  // 18/11/2026: text centred in a shape by the CAP HEIGHT (rule of the user). An "H" in the same style is
  // outlined on a temporary copy to read the cap top and the baseline; the whole text is outlined on another
  // copy to read the real ink width. Both copies are removed; the live text only moves.
  if (action === "ai.text.centerInShape") {
    var docCs = __aiRequireDoc();
    function byNameCs(nm, kind) {
      for (var q = 0; q < docCs.pageItems.length; q++) {
        var it = docCs.pageItems[q];
        if (it.name === nm && (!kind || it.typename === kind)) return it;
      }
      return null;
    }
    var tfCs = params.textUuid ? docCs.getPageItemFromUuid(params.textUuid) : byNameCs(params.textName, "TextFrame");
    var shCs = params.shapeUuid ? docCs.getPageItemFromUuid(params.shapeUuid) : byNameCs(params.shapeName, null);
    if (!tfCs || tfCs.typename !== "TextFrame") __mcpFail("NOT_FOUND", "Text frame not found (textName / textUuid).");
    if (!shCs) __mcpFail("NOT_FOUND", "Shape not found (shapeName / shapeUuid).");
    var sgb = shCs.geometricBounds; // [left, top, right, bottom], y grows upwards
    var shCxA = (sgb[0] + sgb[2]) / 2, shCyA = (sgb[1] + sgb[3]) / 2;
    function outlineBounds(frame, contents) {
      var cp = frame.duplicate();
      var grp = null;
      try {
        if (contents !== null) cp.contents = contents;
        grp = cp.createOutline();
        var gb = grp.geometricBounds;
        return [gb[0], gb[1], gb[2], gb[3]];
      } finally {
        try {
          if (grp) grp.remove();
          else cp.remove();
        } catch (_eOb) {}
      }
    }
    var inkCs = outlineBounds(tfCs, null);
    var topCs = inkCs[1], botCs = inkCs[3], methodCs = "ink";
    if ((params.mode || "capHeight") === "capHeight") {
      try {
        var hB = outlineBounds(tfCs, "H");
        var nLines = 1;
        try {
          nLines = Math.max(1, tfCs.lines.length);
        } catch (_eLn) {}
        var ca = tfCs.textRange.characterAttributes;
        var leadCs = ca.autoLeading ? ca.size * 1.2 : ca.leading;
        topCs = hB[1];
        botCs = hB[3] - (nLines - 1) * leadCs;
        methodCs = "capHeight";
      } catch (_eCap) {
        methodCs = "ink";
      }
    }
    var dxCs = params.horizontal === false ? 0 : shCxA - (inkCs[0] + inkCs[2]) / 2;
    var dyCs = params.vertical === false ? 0 : shCyA - (topCs + botCs) / 2;
    dxCs += typeof params.offsetX === "number" ? params.offsetX : 0;
    dyCs -= typeof params.offsetY === "number" ? params.offsetY : 0; // offsetY is given downwards, as on screen
    tfCs.translate(dxCs, dyCs);
    return {
      document: docCs.name,
      method: methodCs,
      moved: [Math.round(dxCs * 100) / 100, Math.round(-dyCs * 100) / 100],
      spaceAbove: Math.round((sgb[1] - (topCs + dyCs)) * 100) / 100,
      spaceBelow: Math.round(((botCs + dyCs) - sgb[3]) * 100) / 100,
      spaceLeft: Math.round((inkCs[0] + dxCs - sgb[0]) * 100) / 100,
      spaceRight: Math.round((sgb[2] - (inkCs[2] + dxCs)) * 100) / 100
    };
  }

  // 18/11/2026 — File > Export > Export for Screens: every artboard (or a range) in one call, one file per
  // artboard named after it. Illustrator writes into sub-folders by format/scale, so it renders into a
  // temp folder and the files are copied to outputFolder.
  if (action === "ai.export.screens") {
    var docSc = __aiRequireDoc();
    if (typeof docSc.exportForScreens !== "function") __mcpFail("UNSUPPORTED", "This Illustrator version has no Export for Screens scripting.");
    var outSc = new Folder(params.outputFolder);
    __mcpEnsureFolder(outSc);
    var fmtSc = String(params.format || "png").toLowerCase();
    var typeSc, optSc, extSc;
    if (fmtSc === "jpg" || fmtSc === "jpeg") {
      typeSc = ExportForScreensType.SE_JPEG100;
      optSc = new ExportForScreensOptionsJPEG();
      extSc = /\.jpe?g$/i;
    } else if (fmtSc === "svg") {
      typeSc = ExportForScreensType.SE_SVG;
      optSc = new ExportForScreensOptionsWebOptimizedSVG();
      extSc = /\.svg$/i;
    } else if (fmtSc === "pdf") {
      typeSc = ExportForScreensType.SE_PDF;
      optSc = new ExportForScreensPDFOptions();
      extSc = /\.pdf$/i;
    } else {
      typeSc = ExportForScreensType.SE_PNG24;
      optSc = new ExportForScreensOptionsPNG24();
      try {
        optSc.transparency = params.transparency !== false;
      } catch (_eTr) {}
      extSc = /\.png$/i;
    }
    if (fmtSc === "png" || fmtSc === "jpg" || fmtSc === "jpeg") {
      try {
        optSc.scaleType = ExportForScreensScaleType.SCALEBYFACTOR;
        optSc.scaleTypeValue = (params.scale || 100) / 100;
      } catch (_eScale) {}
    }
    var itemSc = new ExportForScreensItemToExport();
    itemSc.document = false;
    itemSc.artboards = params.artboards ? String(params.artboards) : "1-" + docSc.artboards.length;
    var stageSc = new Folder(Folder.temp.fsName + "/mcp_ai_screens_" + new Date().getTime());
    __mcpEnsureFolder(stageSc);
    docSc.exportForScreens(stageSc, typeSc, optSc, itemSc, "");
    var madeSc = __aiFindAllFiles(stageSc, extSc);
    var filesSc = [];
    for (var fi = 0; fi < madeSc.length; fi++) {
      var nmSc = decodeURI(madeSc[fi].name);
      if (params.prefix) nmSc = String(params.prefix) + nmSc;
      var destSc = new File(outSc.fsName + "/" + nmSc);
      if (destSc.exists) destSc.remove();
      __mcpCopyFile(madeSc[fi], destSc);
      madeSc[fi].remove();
      filesSc.push({ path: destSc.fsName, bytes: destSc.length });
    }
    return { document: docSc.name, method: "exportForScreens", format: fmtSc, artboards: itemSc.artboards, count: filesSc.length, files: filesSc };
  }

  if (action === "ai.export.file") {
    var docEx = __aiRequireDoc();
    var targetFile = __mcpPrepareOutputFile(params.filePath);
    var fmt = (params.format || "svg").toLowerCase();
    if (fmt === "svg") {
      // exportFile(ExportType.SVG) re-targets the open document to the .svg (Illustrator 2027 treats it as
      // Save As) and left Illustrator unresponsive for minutes after writing the file (13/11/2026).
      // exportForScreens writes a copy and leaves the document alone; it puts the file in an "SVG"
      // subfolder named after the artboard, so render into a temp folder and move it.
      var svgOk = false;
      if (typeof docEx.exportForScreens === "function" && typeof ExportForScreensOptionsWebOptimizedSVG !== "undefined") {
        var stage = new Folder(Folder.temp.fsName + "/mcp_ai_svg_" + new Date().getTime());
        __mcpEnsureFolder(stage);
        var efsOpts = new ExportForScreensOptionsWebOptimizedSVG();
        efsOpts.coordinatePrecision = 3;
        try {
          efsOpts.fontType = SVGFontType.OUTLINEFONT;
        } catch (_eFont) {}
        var efsItem = new ExportForScreensItemToExport();
        efsItem.document = false;
        var abIndex = typeof params.artboardIndex === "number" ? params.artboardIndex : docEx.artboards.getActiveArtboardIndex();
        efsItem.artboards = String(abIndex + 1);
        docEx.exportForScreens(stage, ExportForScreensType.SE_SVG, efsOpts, efsItem, "mcp_");
        var produced = __aiFindFirstFile(stage, /\.svg$/i);
        if (produced) {
          if (targetFile.exists) targetFile.remove();
          __mcpCopyFile(produced, targetFile);
          produced.remove();
          svgOk = true;
        }
      }
      if (!svgOk) {
        var svgOpts = new ExportOptionsSVG();
        var keepPath = null;
        try {
          keepPath = docEx.fullName && docEx.fullName.exists ? docEx.fullName : null;
        } catch (_eKeep) {}
        docEx.exportFile(targetFile, ExportType.SVG, svgOpts);
        __aiRestoreDocPath(docEx, keepPath);
      }
    } else if (fmt === "png" || fmt === "jpg" || fmt === "jpeg") {
      // Raster exports render the ACTIVE artboard: switch to the one asked for, then switch back.
      var prevAb = docEx.artboards.getActiveArtboardIndex();
      if (typeof params.artboardIndex === "number") {
        if (params.artboardIndex < 0 || params.artboardIndex >= docEx.artboards.length) {
          __mcpFail("INVALID_PARAMS", "artboardIndex " + params.artboardIndex + " is out of range (0-" + (docEx.artboards.length - 1) + ").");
        }
        docEx.artboards.setActiveArtboardIndex(params.artboardIndex);
      }
      try {
        var rasterScale = typeof params.scale === "number" ? params.scale : 100;
        if (fmt === "png") {
          var pngOpts = new ExportOptionsPNG24();
          pngOpts.artBoardClipping = true;
          pngOpts.antiAliasing = true;
          pngOpts.transparency = params.transparency !== false;
          pngOpts.horizontalScale = rasterScale;
          pngOpts.verticalScale = rasterScale;
          docEx.exportFile(targetFile, ExportType.PNG24, pngOpts);
        } else {
          var jpgOpts = new ExportOptionsJPEG();
          jpgOpts.artBoardClipping = true;
          jpgOpts.antiAliasing = true;
          jpgOpts.qualitySetting = 90;
          jpgOpts.horizontalScale = rasterScale;
          jpgOpts.verticalScale = rasterScale;
          docEx.exportFile(targetFile, ExportType.JPEG, jpgOpts);
        }
      } finally {
        try { docEx.artboards.setActiveArtboardIndex(prevAb); } catch (_eAb) {}
      }
    } else {
      throw new Error("Unsupported export format: " + fmt);
    }
    if (!new File(targetFile.fsName).exists) {
      __mcpFail("SAVE_FAILED", "Illustrator reported no error but " + targetFile.fsName + " does not exist.");
    }
    return { exported: true, format: fmt, filePath: targetFile.fsName };
  }


  if (action === "ai.variants") {
    // One template document → one exported artboard per record. Page items are found by name (= record columns):
    // text frames get the text, placed images are relinked to the file in the cell, 'hide'/'show' toggles an item,
    // a '#RRGGBB' cell recolours a path. Everything goes back to how it was at the end.
    var docV = __aiRequireDoc();
    var recsV = params.records || [];
    if (!recsV.length) __mcpFail("INVALID_PARAMS", "No records.");
    var outV = new Folder(params.outputFolder);
    if (!outV.exists) __mcpEnsureFolder(outV);
    var fmtV = String(params.format || "png").toLowerCase();
    var byName = {};
    var frames = {};
    var columns = [];
    for (var ck in recsV[0]) if (recsV[0].hasOwnProperty(ck) && ck !== "__file") columns.push(ck);
    var all = docV.pageItems;
    for (var ai = 0; ai < all.length; ai++) {
      var nm = String(all[ai].name || "");
      if (!nm) continue;
      for (var cc = 0; cc < columns.length; cc++) {
        if (columns[cc] === nm) {
          if (!byName[nm]) {
            byName[nm] = [];
            frames[nm] = [];
          }
          byName[nm].push(all[ai]);
          frames[nm].push(all[ai].geometricBounds);
        }
      }
    }
    var orphans = [];
    for (var oc = 0; oc < columns.length; oc++) if (!byName[columns[oc]]) orphans.push(columns[oc]);
    var saved = [];
    for (var sk in byName) {
      if (!byName.hasOwnProperty(sk)) continue;
      for (var si = 0; si < byName[sk].length; si++) {
        var it0 = byName[sk][si];
        var st0 = { item: it0, hidden: it0.hidden };
        if (it0.typename === "TextFrame") st0.contents = it0.contents;
        if (it0.typename === "PlacedItem") {
          try {
            st0.file = it0.file;
          } catch (_eF) {}
          st0.bounds = it0.geometricBounds;
        }
        if (it0.typename === "PathItem") st0.fill = it0.fillColor;
        saved.push(st0);
      }
    }
    var files = [];
    var warnings = [];
    try {
      for (var r = 0; r < recsV.length; r++) {
        var rec = recsV[r];
        for (var c2 = 0; c2 < columns.length; c2++) {
          var col = columns[c2];
          var items = byName[col];
          if (!items) continue;
          var val = String(rec[col] === undefined || rec[col] === null ? "" : rec[col]);
          for (var ii = 0; ii < items.length; ii++) {
            var it = items[ii];
            if (val === "hide" || val === "show") {
              it.hidden = val === "hide";
              continue;
            }
            if (it.typename === "TextFrame") {
              it.contents = val.replace(/\\n|\n/g, "\r");
            } else if (it.typename === "PlacedItem") {
              if (!val) continue;
              var f = new File(val);
              if (!f.exists) {
                warnings.push("Row " + (r + 1) + ": file not found for '" + col + "': " + val);
                continue;
              }
              // Always fit into the template's original frame (not the previous record's image).
              var gb = frames[col][ii];
              it.file = f;
              // Relinking can change the size: fit the new image into the original frame, keeping proportions.
              var nb = it.geometricBounds;
              var ow = gb[2] - gb[0], oh = gb[1] - gb[3];
              var nw = nb[2] - nb[0], nh = nb[1] - nb[3];
              if (nw > 0 && nh > 0 && (Math.abs(nw - ow) > 0.5 || Math.abs(nh - oh) > 0.5)) {
                var k = Math.min(ow / nw, oh / nh) * 100;
                it.resize(k, k);
                nb = it.geometricBounds;
                it.translate(gb[0] + (ow - (nb[2] - nb[0])) / 2 - nb[0], gb[1] - (oh - (nb[1] - nb[3])) / 2 - nb[1]);
              }
            } else if (it.typename === "PathItem" && /^#?[0-9a-f]{6}$/i.test(val)) {
              it.fillColor = __aiMakeRgbColor(val.charAt(0) === "#" ? val : "#" + val);
            } else if (val) {
              warnings.push("Row " + (r + 1) + ": '" + col + "' is a " + it.typename + "; only text frames, placed images, paths (#RRGGBB) and hide/show are filled.");
            }
          }
        }
        app.redraw();
        var base = String(rec.__file || ("variant_" + (r < 9 ? "0" : "") + (r + 1))).replace(/[\\\/:*?"<>|]+/g, "_");
        var res = __aiDispatch("ai.export.file", {
          filePath: outV.fsName + "/" + base + "." + (fmtV === "jpeg" ? "jpg" : fmtV),
          format: fmtV,
          artboardIndex: params.artboardIndex,
          scale: params.scale,
          transparency: params.transparency
        });
        files.push(res.filePath);
      }
    } finally {
      for (var rs = 0; rs < saved.length; rs++) {
        var sv = saved[rs];
        try {
          sv.item.hidden = sv.hidden;
          if (typeof sv.contents === "string") sv.item.contents = sv.contents;
          if (sv.file) {
            sv.item.file = sv.file;
            var cb = sv.item.geometricBounds;
            if (sv.bounds && (Math.abs(cb[2] - cb[0] - (sv.bounds[2] - sv.bounds[0])) > 0.5)) {
              sv.item.resize(((sv.bounds[2] - sv.bounds[0]) / (cb[2] - cb[0])) * 100, ((sv.bounds[1] - sv.bounds[3]) / (cb[1] - cb[3])) * 100);
            }
            cb = sv.item.geometricBounds;
            if (sv.bounds) sv.item.translate(sv.bounds[0] - cb[0], sv.bounds[1] - cb[1]);
          }
          if (sv.fill) sv.item.fillColor = sv.fill;
        } catch (_eRs) {}
      }
    }
    return { exported: files.length, files: files, format: fmtV, columnsWithoutItem: orphans, warnings: warnings.slice(0, 20) };
  }

  if (action === "ai.item.find") {
    var docF = __aiRequireDoc();
    var rectF = __aiArtboardRect(docF, params.artboardIndex);
    var found = [];
    var limitF = params.limit || 200;
    var wantType = params.typename ? String(params.typename) : null;
    var contains = params.nameContains ? String(params.nameContains).toLowerCase() : null;
    for (var f = 0; f < docF.pageItems.length && found.length < limitF; f++) {
      var it = docF.pageItems[f];
      if (wantType && it.typename !== wantType) continue;
      if (params.name && it.name !== params.name) continue;
      if (contains && String(it.name).toLowerCase().indexOf(contains) === -1) continue;
      if (params.layerName && (!it.layer || it.layer.name !== params.layerName)) continue;
      if (params.topLevelOnly !== false && it.parent && it.parent.typename !== "Layer") continue;
      found.push(__aiDescribeItem(it, rectF));
    }
    return { total: docF.pageItems.length, count: found.length, items: found, coordinateNote: "x/y = top-left from the artboard's top-left, y grows downward, in points." };
  }

  if (action === "ai.item.modify") {
    var docM = __aiRequireDoc();
    var rectM = __aiArtboardRect(docM, params.artboardIndex);
    var itemsM = __aiCollectItems(docM, params);
    var outM = [];
    var fillM = params.fillColor ? __aiParseColor(params.fillColor) : null;
    var strokeM = params.strokeColor ? __aiParseColor(params.strokeColor) : null;
    for (var m = 0; m < itemsM.length; m++) {
      var im = itemsM[m];
      if (params.remove === true) {
        outM.push({ removed: true, name: String(im.name || ""), uuid: __aiUuid(im) });
        im.remove();
        continue;
      }
      if (params.duplicate) {
        // copies right above the original, each offset from the one before (artboard y down)
        var nDup = typeof params.duplicate.count === "number" ? params.duplicate.count : 1;
        var dxD = params.duplicate.offsetX || 0,
          dyD = params.duplicate.offsetY || 0;
        var lastD = im;
        for (var cd = 0; cd < nDup; cd++) {
          var cp = lastD.duplicate(lastD, ElementPlacement.PLACEBEFORE);
          cp.translate(dxD, -dyD);
          if (params.duplicate.name) cp.name = nDup > 1 ? params.duplicate.name + " " + (cd + 1) : params.duplicate.name;
          outM.push(__aiDescribeItem(cp, rectM));
          lastD = cp;
        }
        continue;
      }
      if (params.name && itemsM.length === 1) im.name = String(params.name);
      if (params.size) {
        if (typeof params.size.width === "number") im.width = params.size.width;
        if (typeof params.size.height === "number") im.height = params.size.height;
      }
      if (typeof params.scale === "number" || params.scale instanceof Array) {
        var sx = params.scale instanceof Array ? params.scale[0] : params.scale;
        var sy = params.scale instanceof Array ? params.scale[1] : params.scale;
        im.resize(sx, sy);
      }
      if (typeof params.rotate === "number") im.rotate(params.rotate);
      if (params.position) {
        im.position = [rectM[0] + params.position.x, rectM[1] - params.position.y];
      }
      if (params.moveBy) {
        im.translate(params.moveBy.x || 0, -(params.moveBy.y || 0));
      }
      if (typeof params.opacity === "number") im.opacity = params.opacity;
      if (params.blendMode) {
        var bmKey = String(params.blendMode).toUpperCase();
        if (bmKey === "SATURATION" || bmKey === "COLOR") bmKey = bmKey + "BLEND";
        if (typeof BlendModes[bmKey] === "undefined") throw new Error("Unknown blend mode '" + params.blendMode + "'.");
        im.blendingMode = BlendModes[bmKey];
      }
      if (fillM || strokeM || typeof params.strokeWidth === "number") __aiPaint(im, fillM, strokeM, params.strokeWidth);
      if (typeof params.hidden === "boolean") im.hidden = params.hidden;
      if (typeof params.fillOverprint === "boolean" || typeof params.strokeOverprint === "boolean") {
        var ovp = [];
        __aiPathsOf(im, ovp);
        for (var ov = 0; ov < ovp.length; ov++) {
          if (typeof params.fillOverprint === "boolean") ovp[ov].fillOverprint = params.fillOverprint;
          if (typeof params.strokeOverprint === "boolean") ovp[ov].strokeOverprint = params.strokeOverprint;
        }
        if (im.typename === "TextFrame") {
          if (typeof params.fillOverprint === "boolean") im.textRange.characterAttributes.overprintFill = params.fillOverprint;
          if (typeof params.strokeOverprint === "boolean") im.textRange.characterAttributes.overprintStroke = params.strokeOverprint;
        }
      }
      if (typeof params.locked === "boolean") im.locked = params.locked;
      if (params.moveToLayer) im.move(docM.layers.getByName(params.moveToLayer), ElementPlacement.PLACEATBEGINNING);
      if (params.zOrder) {
        var zMap = { bringToFront: "BRINGTOFRONT", bringForward: "BRINGFORWARD", sendBackward: "SENDBACKWARD", sendToBack: "SENDTOBACK" };
        im.zOrder(ZOrderMethod[zMap[params.zOrder]]);
      }
      outM.push(__aiDescribeItem(im, rectM));
    }
    return { count: outM.length, items: outM };
  }

  if (action === "ai.effect.applyLive") {
    var docL = __aiRequireDoc();
    var rectL = __aiArtboardRect(docL, params.artboardIndex);
    var itemsL = __aiCollectItems(docL, params);
    var outL = [];
    for (var l = 0; l < itemsL.length; l++) {
      itemsL[l].applyEffect(String(params.xml));
      if (params.expandAppearance === true) {
        __aiSelectOnly(docL, [itemsL[l]]);
        app.executeMenuCommand("expandStyle");
        outL.push(__aiDescribeItem(docL.selection[0], rectL));
      } else {
        outL.push(__aiDescribeItem(itemsL[l], rectL));
      }
    }
    return { effect: params.effectName || null, count: outL.length, items: outL };
  }

  if (action === "ai.style.graphic") {
    var docS = __aiRequireDoc();
    var opS = params.operation || "list";
    if (opS === "list") {
      var styles = [];
      for (var s = 0; s < docS.graphicStyles.length; s++) styles.push(String(docS.graphicStyles[s].name));
      return { count: styles.length, styles: styles };
    }
    var style = docS.graphicStyles.getByName(params.styleName);
    var itemsS = __aiCollectItems(docS, params);
    for (var si = 0; si < itemsS.length; si++) {
      if (opS === "merge") style.mergeTo(itemsS[si]);
      else style.applyTo(itemsS[si]);
    }
    return { operation: opS, styleName: params.styleName, count: itemsS.length };
  }

  // ---------------------------------------------------------------------------------------------------------------
  // Fase 3 (18/12/2026): brand delivery and prepress checks — tokens, style guide, contrast, placeholder text,
  // logo stress test, crop marks, symbols, SVG import, relink/embed, colour ramps.
  // ---------------------------------------------------------------------------------------------------------------
  if (action === "ai.tokens.extract") {
    var docT = __aiRequireDoc();
    var abT = typeof params.artboardIndex === "number" ? __aiArtboardRect(docT, params.artboardIndex) : null;
    var colors = {}, fonts = {}, sizes = {}, radii = {};
    var addColor = function (hex, role, weight) {
      if (!hex) return;
      var k = hex + "|" + role;
      if (!colors[k]) colors[k] = { hex: hex, role: role, uses: 0, weight: 0 };
      colors[k].uses++;
      colors[k].weight += weight;
    };
    var nItems = Math.min(docT.pageItems.length, params.maxItems || 5000);
    for (var ti = 0; ti < nItems; ti++) {
      var it = docT.pageItems[ti];
      try {
        if (!__aiOnWorkLayer(it)) continue;
        if (abT && !__aiIntersects(it.visibleBounds, abT)) continue;
        if (it.typename === "PathItem") {
          var area = Math.abs(it.area || 0);
          if (it.filled && !it.clipping) addColor(__aiColorHex(it.fillColor), "fill", area);
          if (it.stroked) addColor(__aiColorHex(it.strokeColor), "stroke", it.strokeWidth * (it.length || 0));
        } else if (it.typename === "TextFrame") {
          var runs = __aiFontRuns(it, 20);
          for (var ri = 0; ri < runs.length; ri++) {
            var ru = runs[ri];
            var fk = ru.postScriptName;
            if (!fonts[fk]) fonts[fk] = { postScriptName: ru.postScriptName, family: ru.fontFamily, style: ru.fontStyle, chars: 0, sizes: {} };
            fonts[fk].chars += ru.length;
            fonts[fk].sizes[String(Math.round(ru.size * 10) / 10)] = true;
            var sk = String(Math.round(ru.size * 10) / 10);
            sizes[sk] = (sizes[sk] || 0) + ru.length;
            if (ru.fill) addColor(ru.fill, "text", ru.length * ru.size * ru.size * 0.5);
          }
        }
      } catch (_eTk) {}
    }
    var outC = [], outF = [], outS = [];
    for (var ck in colors) if (colors.hasOwnProperty(ck)) outC.push(colors[ck]);
    for (var fk2 in fonts) if (fonts.hasOwnProperty(fk2)) {
      var fs = [];
      for (var sz in fonts[fk2].sizes) if (fonts[fk2].sizes.hasOwnProperty(sz)) fs.push(Number(sz));
      fs.sort(function (a, b) { return a - b; });
      fonts[fk2].sizes = fs;
      outF.push(fonts[fk2]);
    }
    for (var sk2 in sizes) if (sizes.hasOwnProperty(sk2)) outS.push({ size: Number(sk2), chars: sizes[sk2] });
    var sws = [];
    for (var sw2 = 0; sw2 < docT.swatches.length; sw2++) {
      var swc = docT.swatches[sw2];
      var nm = String(swc.name);
      if (/^\[(None|Registration|Nenhum|Registro)\]$/i.test(nm)) continue;
      var d = __aiDescribeColor(swc.color);
      if (!d || d.type === "none" || d.type === "pattern" || d.type === "gradient") continue;
      sws.push({ name: nm, hex: d.hex || d.hexApprox || (d.base && (d.base.hex || d.base.hexApprox)) || null, cmyk: d.cmyk || null, spot: d.type === "spot" });
    }
    var abs = [];
    for (var ab = 0; ab < docT.artboards.length; ab++) {
      var r0 = docT.artboards[ab].artboardRect;
      abs.push({ name: String(docT.artboards[ab].name), width: Math.round(r0[2] - r0[0]), height: Math.round(r0[1] - r0[3]) });
    }
    return { document: docT.name, colorSpace: __aiEnumName(docT.documentColorSpace), colors: outC, fonts: outF, fontSizes: outS, swatches: sws, artboards: abs, itemsScanned: nItems };
  }

  if (action === "ai.styleGuide.draw") {
    var docS = __aiRequireDoc();
    var lname = params.layerName || "Guia de estilo (nao imprime)";
    var L;
    try {
      L = docS.layers.getByName(lname);
      L.locked = false;
      L.visible = true;
      while (L.pageItems.length) L.pageItems[0].remove();
    } catch (_eGl) {
      L = docS.layers.add();
      L.name = lname;
    }
    L.printable = false;
    var abR = __aiArtboardRect(docS, params.artboardIndex || 0);
    var gap = 40;
    var x0 = abR[2] + gap * 2, y = abR[1];
    var black = __aiPkgBlack(docS);
    var grey = __aiParseColor("#777777");
    __aiPkgText(L, x0, y, "CORES", 14, black, params.labelFont);
    y -= 28;
    var chip = 56;
    var cols = params.colors || [];
    for (var ci = 0; ci < cols.length; ci++) {
      var cx = x0 + (ci % 4) * (chip + 70);
      var cy = y - Math.floor(ci / 4) * (chip + 46);
      __aiPkgRect(L, [cx, cy, cx + chip, cy - chip], __aiParseColor(cols[ci].hex));
      var stroke = L.pathItems.rectangle(cy, cx, chip, chip);
      stroke.filled = false;
      stroke.stroked = true;
      stroke.strokeWidth = 0.5;
      stroke.strokeColor = grey;
      __aiPkgText(L, cx, cy - chip - 6, cols[ci].hex + (cols[ci].name ? "\r" + cols[ci].name : ""), 8, black, params.labelFont);
    }
    y -= Math.ceil(cols.length / 4) * (chip + 46) + 30;
    __aiPkgText(L, x0, y, "TIPOS", 14, black, params.labelFont);
    y -= 30;
    var fts = params.fonts || [];
    for (var fi = 0; fi < fts.length; fi++) {
      var sample = __aiPkgText(L, x0, y, (fts[fi].sample || "Aa Bb Cc 0123") , fts[fi].previewSize || 28, black, fts[fi].postScriptName);
      var sh = sample.height;
      __aiPkgText(L, x0, y - sh - 4, fts[fi].postScriptName + (fts[fi].sizes ? "  \u00B7  " + fts[fi].sizes.join(" / ") + " pt" : ""), 8, grey, params.labelFont);
      y -= sh + 30;
    }
    if (params.margins) {
      var m = params.margins;
      var g = L.pathItems.rectangle(abR[1] - m, abR[0] + m, abR[2] - abR[0] - 2 * m, abR[1] - abR[3] - 2 * m);
      g.filled = false;
      g.stroked = true;
      g.strokeWidth = 0.5;
      g.strokeDashes = [4, 3];
      g.strokeColor = __aiParseColor("#00A3FF");
      __aiPkgText(L, x0, y, "MARGEM " + m + " pt", 10, black, params.labelFont);
    }
    return { layer: L.name, printable: false, items: L.pageItems.length, at: [x0, abR[1]] };
  }

  if (action === "ai.text.check") {
    var docC = __aiRequireDoc();
    var pats = params.patterns || [];
    var res = [], words = {};
    for (var tf = 0; tf < docC.textFrames.length; tf++) {
      var frame = docC.textFrames[tf];
      if (!__aiOnWorkLayer(frame)) continue;
      var txt = "";
      try {
        txt = String(frame.contents);
      } catch (_eTx) {
        continue;
      }
      for (var pi = 0; pi < pats.length; pi++) {
        var re = new RegExp(pats[pi], "i");
        var mm = txt.match(re);
        if (mm) res.push({ frame: tf, name: String(frame.name || ""), layer: String(frame.layer.name), match: mm[0], text: txt.substr(0, 80), overflow: __aiTextOverflows(frame) });
      }
      var ws = txt.split(/[^A-Za-z0-9\u00C0-\u017F\-]+/);
      for (var wi = 0; wi < ws.length; wi++) {
        if (ws[wi].length < 3) continue;
        if (!words[ws[wi]]) words[ws[wi]] = 0;
        words[ws[wi]]++;
      }
    }
    var over = [];
    for (var to = 0; to < docC.textFrames.length; to++) {
      try {
        if (__aiOnWorkLayer(docC.textFrames[to]) && __aiTextOverflows(docC.textFrames[to])) over.push({ frame: to, text: String(docC.textFrames[to].contents).substr(0, 60) });
      } catch (_eOv) {}
    }
    return { frames: docC.textFrames.length, placeholders: res, overflow: over, words: words };
  }

  if (action === "ai.contrast.pairs") {
    // text frames with their colour and the colour of the topmost filled shape under their centre (else the artboard: white)
    var docK = __aiRequireDoc();
    var out = [];
    var paths = [];
    for (var pp = 0; pp < docK.pathItems.length && pp < 4000; pp++) {
      var pth = docK.pathItems[pp];
      try {
        if (pth.filled && !pth.clipping && !pth.guides && !__aiIsInHiddenOrLocked(pth) && __aiOnWorkLayer(pth)) paths.push(pth);
      } catch (_eP) {}
    }
    for (var kt = 0; kt < docK.textFrames.length; kt++) {
      var tfk = docK.textFrames[kt];
      if (!__aiOnWorkLayer(tfk)) continue;
      try {
        var runsK = __aiFontRuns(tfk, 1);
        if (!runsK.length || !runsK[0].fill) continue;
        var vb = tfk.visibleBounds;
        var cxk = (vb[0] + vb[2]) / 2, cyk = (vb[1] + vb[3]) / 2;
        var bg = null, bgName = "prancheta (branco)";
        // pathItems are in stacking order from the top: the first that contains the centre is the closest under the text
        for (var bi = 0; bi < paths.length; bi++) {
          var pb = paths[bi].geometricBounds;
          if (cxk >= pb[0] && cxk <= pb[2] && cyk <= pb[1] && cyk >= pb[3]) {
            var hx = __aiColorHex(paths[bi].fillColor);
            if (hx) {
              bg = hx;
              bgName = String(paths[bi].name || paths[bi].layer.name);
              break;
            }
          }
        }
        out.push({ frame: kt, text: String(tfk.contents).substr(0, 50), fg: runsK[0].fill, bg: bg || "#FFFFFF", bgFrom: bgName, size: runsK[0].size, font: runsK[0].postScriptName });
      } catch (_eK) {}
    }
    return { pairs: out };
  }

  if (action === "ai.logo.stress") {
    var src = __aiRequireDoc();
    var abL = __aiArtboardRect(src, params.artboardIndex || 0);
    var itemsL = params.useSelection && src.selection && src.selection.length ? src.selection : __aiTopLevelIn(src, abL);
    if (!itemsL.length) __mcpFail("NOTHING_FOUND", "No logo art on the artboard (or selection).");
    var heights = params.heights || [16, 32, 64];
    var pad = 24, colW = 0;
    for (var hh = 0; hh < heights.length; hh++) colW = Math.max(colW, heights[hh] * 4);
    var rows = [{ name: "original", bg: null, ink: null }, { name: "uma cor", bg: null, ink: "#000000" }, { name: "invertido", bg: "#000000", ink: "#FFFFFF" }];
    var W = pad + heights.length * (colW + pad) + 120, H = pad + rows.length * (heights[heights.length - 1] + pad * 2) + 40;
    var D = app.documents.add(DocumentColorSpace.RGB, W, H);
    try {
      var LL = D.layers[0];
      var groupSrc = [];
      for (var gi2 = 0; gi2 < itemsL.length; gi2++) groupSrc.push(itemsL[gi2].duplicate(LL, ElementPlacement.PLACEATEND));
      var G = LL.groupItems.add();
      for (var gm = 0; gm < groupSrc.length; gm++) groupSrc[gm].move(G, ElementPlacement.PLACEATEND);
      var ry = H - pad;
      var cells = [];
      for (var rw = 0; rw < rows.length; rw++) {
        var rowH = heights[heights.length - 1] + pad * 2;
        if (rows[rw].bg) __aiPkgRect(LL, [0, ry, W, ry - rowH], __aiParseColor(rows[rw].bg));
        __aiPkgText(LL, 8, ry - 6, rows[rw].name, 9, __aiParseColor(rows[rw].bg ? "#FFFFFF" : "#555555"));
        for (var hc = 0; hc < heights.length; hc++) {
          var c2 = G.duplicate(LL, ElementPlacement.PLACEATBEGINNING);
          var k = heights[hc] / Math.max(1, c2.height);
          c2.resize(k * 100, k * 100, true, true, true, true, k * 100);
          if (rows[rw].ink) __aiPkgRecolor(c2, __aiParseColor(rows[rw].ink), {});
          c2.left = 120 + hc * (colW + pad);
          c2.top = ry - pad - (heights[heights.length - 1] - heights[hc]) / 2;
          cells.push({ row: rows[rw].name, height: heights[hc], width: Math.round(c2.width * 10) / 10 });
        }
        ry -= rowH;
      }
      G.remove();
      var outF = null, outBig = null;
      if (params.outputPath) {
        var f1 = new File(String(params.outputPath).replace(/(\.png)?$/i, ".png"));
        var o1 = new ExportOptionsPNG24();
        o1.antiAliasing = true;
        o1.transparency = false;
        o1.artBoardClipping = true;
        D.exportFile(f1, ExportType.PNG24, o1);
        outF = f1.fsName;
        var f2 = new File(String(params.outputPath).replace(/(\.png)?$/i, "_4x.png"));
        o1.horizontalScale = 400;
        o1.verticalScale = 400;
        D.exportFile(f2, ExportType.PNG24, o1);
        outBig = f2.fsName;
      }
      var nameD = D.name;
      if (params.closeAfter !== false && params.outputPath) {
        D.close(SaveOptions.DONOTSAVECHANGES);
        nameD = null;
      }
      return { document: nameD, file: outF, file4x: outBig, cells: cells, note: "Look at the 1x file at 100 %: details that vanish at 16 px need a simplified mark." };
    } catch (eL) {
      try {
        D.close(SaveOptions.DONOTSAVECHANGES);
      } catch (_eDl) {}
      throw eL;
    }
  }

  if (action === "ai.prepress") {
    var docP = __aiRequireDoc();
    var opP = params.operation;
    if (opP === "cropMarks") {
      var made = [];
      var abList = typeof params.artboardIndex === "number" ? [params.artboardIndex] : [];
      if (!abList.length) for (var a2 = 0; a2 < docP.artboards.length; a2++) abList.push(a2);
      var Lc;
      try {
        Lc = docP.layers.getByName("Marcas de corte");
      } catch (_eLc) {
        Lc = docP.layers.add();
        Lc.name = "Marcas de corte";
      }
      var len = params.length || 18, off = params.offset || 9, sw = params.strokeWidth || 0.25;
      var regColor;
      try {
        regColor = docP.swatches[1].color; // [Registration] is the 2nd default swatch in new documents
        if (String(docP.swatches[1].name).indexOf("Regist") < 0) regColor = __aiPkgBlack(docP);
      } catch (_eReg) {
        regColor = __aiPkgBlack(docP);
      }
      for (var ai2 = 0; ai2 < abList.length; ai2++) {
        var rc = __aiArtboardRect(docP, abList[ai2]);
        var corners = [[rc[0], rc[1], -1, 1], [rc[2], rc[1], 1, 1], [rc[0], rc[3], -1, -1], [rc[2], rc[3], 1, -1]];
        for (var cc = 0; cc < corners.length; cc++) {
          var X = corners[cc][0], Y = corners[cc][1], dx = corners[cc][2], dy = corners[cc][3];
          var h1 = Lc.pathItems.add();
          h1.setEntirePath([[X + dx * off, Y], [X + dx * (off + len), Y]]);
          var v1 = Lc.pathItems.add();
          v1.setEntirePath([[X, Y + dy * off], [X, Y + dy * (off + len)]]);
          var pr = [h1, v1];
          for (var q = 0; q < 2; q++) {
            pr[q].filled = false;
            pr[q].stroked = true;
            pr[q].strokeWidth = sw;
            pr[q].strokeColor = regColor;
            made.push(1);
          }
        }
      }
      return { operation: "cropMarks", layer: Lc.name, marks: made.length, artboards: abList, note: "Marks sit outside the artboard: export the PDF with bleed/slug or 'Use Document Bleed' so they print." };
    }
    if (opP === "overprintBlack") {
      // trap the classic way: small black text and thin black strokes overprint, so no white gap shows on misregistration
      var nOp = 0;
      for (var ob = 0; ob < docP.pathItems.length; ob++) {
        var po = docP.pathItems[ob];
        try {
          if (po.filled && __aiIsBlack(po.fillColor) && params.fills !== false) {
            po.fillOverprint = true;
            nOp++;
          }
          if (po.stroked && __aiIsBlack(po.strokeColor)) {
            po.strokeOverprint = true;
            nOp++;
          }
        } catch (_eOp) {}
      }
      for (var ot = 0; ot < docP.textFrames.length; ot++) {
        try {
          var ca = docP.textFrames[ot].textRange.characterAttributes;
          if (__aiIsBlack(ca.fillColor)) {
            ca.overprintFill = true;
            nOp++;
          }
        } catch (_eOt) {}
      }
      return { operation: "overprintBlack", set: nOp, note: "Check with View > Overprint Preview; rich black areas should not overprint." };
    }
    __mcpFail("INVALID_PARAMS", "Unknown prepress operation '" + opP + "'.");
  }

  if (action === "ai.symbols") {
    var docY = __aiRequireDoc();
    var opY = params.operation || "list";
    if (opY === "list") {
      var syms = [];
      for (var si = 0; si < docY.symbols.length; si++) {
        var used = 0;
        for (var su = 0; su < docY.symbolItems.length; su++) if (docY.symbolItems[su].symbol.name === docY.symbols[si].name) used++;
        syms.push({ name: String(docY.symbols[si].name), instances: used });
      }
      return { symbols: syms };
    }
    if (opY === "place") {
      var sy = docY.symbols.getByName(params.symbol);
      var inst = docY.activeLayer.symbolItems.add(sy);
      if (typeof params.scale === "number") inst.resize(params.scale, params.scale);
      // x/y: artboard points from its top-left corner, Y down (same as ai_recipe_chart)
      var abY = __aiArtboardRect(docY, docY.artboards.getActiveArtboardIndex());
      if (typeof params.x === "number") inst.left = abY[0] + params.x;
      if (typeof params.y === "number") inst.top = abY[1] - params.y;
      return { placed: String(sy.name), bounds: inst.geometricBounds };
    }
    if (opY === "replace") {
      var to2 = docY.symbols.getByName(params.replacement);
      var nR = 0;
      for (var sr = 0; sr < docY.symbolItems.length; sr++) {
        var siR = docY.symbolItems[sr];
        if (params.symbol && String(siR.symbol.name) !== String(params.symbol)) continue;
        siR.symbol = to2;
        nR++;
      }
      return { replaced: nR, replacement: String(to2.name) };
    }
    if (opY === "create") {
      var selY = docY.selection;
      if (!selY || !selY.length) __mcpFail("NOTHING_SELECTED", "Select the art to turn into a symbol.");
      var art = selY.length === 1 ? selY[0] : null;
      if (!art) {
        var gY = docY.activeLayer.groupItems.add();
        for (var gy = selY.length - 1; gy >= 0; gy--) selY[gy].move(gY, ElementPlacement.PLACEATBEGINNING);
        art = gY;
      }
      var ns = docY.symbols.add(art);
      if (params.name) ns.name = params.name;
      return { created: String(ns.name) };
    }
    if (opY === "expand") {
      var nE = 0;
      for (var se = docY.symbolItems.length - 1; se >= 0; se--) {
        if (params.symbol && String(docY.symbolItems[se].symbol.name) !== String(params.symbol)) continue;
        docY.symbolItems[se].breakLink();
        nE++;
      }
      return { expanded: nE };
    }
    __mcpFail("INVALID_PARAMS", "Unknown symbols operation '" + opY + "'.");
  }

  if (action === "ai.links") {
    var docZ = __aiRequireDoc();
    var opZ = params.operation || "list";
    var listZ = [];
    for (var zi = docZ.placedItems.length - 1; zi >= 0; zi--) {
      var plc = docZ.placedItems[zi];
      var fpath = null, missing = false;
      try {
        fpath = plc.file.fsName;
        missing = !plc.file.exists;
      } catch (_eFile) {
        missing = true;
      }
      var entry = { index: zi, name: String(plc.name || ""), file: fpath, missing: missing };
      if (opZ === "relink" && (params.all || (params.from && fpath && fpath.toLowerCase().indexOf(String(params.from).toLowerCase()) >= 0) || (params.missingOnly && missing))) {
        var target = params.to;
        if (params.folder && fpath) target = params.folder + "/" + String(fpath).replace(/^.*[\\\/]/, "");
        else if (params.folder && !fpath) target = null;
        if (target) {
          var nf = new File(target);
          if (nf.exists) {
            plc.relink(nf);
            entry.relinkedTo = nf.fsName;
          } else entry.error = "not found: " + target;
        }
      }
      if (opZ === "embed" && (!params.from || (fpath && fpath.toLowerCase().indexOf(String(params.from).toLowerCase()) >= 0))) {
        plc.embed();
        entry.embedded = true;
      }
      listZ.push(entry);
    }
    return { operation: opZ, links: listZ };
  }

  if (action === "ai.importSvg") {
    var docV = __aiRequireDoc();
    var fv = new File(params.filePath);
    if (!fv.exists) __mcpFail("FILE_NOT_FOUND", "File not found: " + params.filePath);
    var gv = docV.activeLayer.groupItems.createFromFile(fv);
    if (typeof params.width === "number") {
      var kv = params.width / gv.width;
      gv.resize(kv * 100, kv * 100, true, true, true, true, kv * 100);
    }
    // x/y: artboard points from its top-left corner, Y down (same as ai_recipe_chart)
    var abV = __aiArtboardRect(docV, docV.artboards.getActiveArtboardIndex());
    if (typeof params.x === "number") gv.left = abV[0] + params.x;
    if (typeof params.y === "number") gv.top = abV[1] - params.y;
    if (params.name) gv.name = params.name;
    return { imported: true, editable: gv.typename === "GroupItem", pathItems: gv.pathItems.length, bounds: gv.geometricBounds };
  }

  if (action === "ai.recipe.isometric") {
    var docI = __aiRequireDoc();
    var selI = docI.selection;
    if (!selI || !selI.length) __mcpFail("NOTHING_SELECTED", "Select the flat art to put on the isometric face.");
    var mI = app.getIdentityMatrix();
    mI.mValueA = params.a;
    mI.mValueB = params.b;
    mI.mValueC = params.c;
    mI.mValueD = params.d;
    mI.mValueTX = 0;
    mI.mValueTY = 0;
    // changeLineWidths is a factor (1 = unchanged), not a percentage: strokes follow the face's average scale.
    var lwI = Math.sqrt(Math.abs(params.a * params.d - params.b * params.c));
    for (var ii = 0; ii < selI.length; ii++) selI[ii].transform(mI, true, true, true, true, lwI, Transformation.CENTER);
    return { transformed: selI.length };
  }

  if (action === "ai.recipe.chart") {
    var docH = __aiRequireDoc();
    var abH = __aiArtboardRect(docH, docH.artboards.getActiveArtboardIndex());
    var X = params.x + abH[0], TOP = typeof params.y === "number" ? abH[1] - params.y : abH[1] - 40;
    var W = params.width, H = params.height, data = params.data, n = data.length, max = params.max;
    var fsz = params.fontSize || 10;
    var txtC = __aiParseColor(params.textColor);
    var grp = docH.activeLayer.groupItems.add();
    grp.name = "Grafico " + params.type;
    var colorAt = function (i) { return __aiParseColor(params.colors[i % params.colors.length]); };
    var fmt = function (v) { return (Math.round(v * Math.pow(10, params.decimals)) / Math.pow(10, params.decimals)).toFixed(params.decimals).replace(".", ",") + (params.valueSuffix || ""); };
    var label = function (s, x, y, align) {
      var t = grp.textFrames.add();
      t.contents = String(s);
      var ca = t.textRange.characterAttributes;
      ca.size = fsz;
      ca.fillColor = txtC;
      if (params.font) {
        try { ca.textFont = app.textFonts.getByName(params.font); } catch (_eF) {}
      }
      var w = t.width;
      t.left = align === "center" ? x - w / 2 : (align === "right" ? x - w : x);
      t.top = y;
      return t;
    };
    var rect = function (l, t, w, h, col) {
      var p = grp.pathItems.rectangle(t, l, w, h);
      p.stroked = false;
      p.filled = true;
      p.fillColor = col;
      return p;
    };
    if (params.type === "bar") {
      var base = TOP - H + fsz * 2;
      var plotH = H - fsz * 4;
      var slot = W / n;
      for (var bi = 0; bi < n; bi++) {
        var bh = Math.max(0.5, (data[bi].value / max) * plotH);
        var bx = X + bi * slot + slot * 0.2;
        rect(bx, base + bh, slot * 0.6, bh, colorAt(bi)).name = data[bi].label;
        label(fmt(data[bi].value), bx + slot * 0.3, base + bh + fsz * 1.4, "center");
        label(data[bi].label, bx + slot * 0.3, base - 4, "center");
      }
      var axis = grp.pathItems.add();
      axis.setEntirePath([[X, base], [X + W, base]]);
      axis.filled = false;
      axis.stroked = true;
      axis.strokeWidth = 0.5;
      axis.strokeColor = txtC;
    } else if (params.type === "barH") {
      var lab = W * 0.28, rowH = H / n;
      for (var hi = 0; hi < n; hi++) {
        var bw = Math.max(0.5, (data[hi].value / max) * (W - lab - fsz * 5));
        var ty = TOP - hi * rowH - rowH * 0.2;
        rect(X + lab, ty, bw, rowH * 0.6, colorAt(hi)).name = data[hi].label;
        label(data[hi].label, X + lab - 6, ty - rowH * 0.3 + fsz * 0.4, "right");
        label(fmt(data[hi].value), X + lab + bw + 4, ty - rowH * 0.3 + fsz * 0.4, "left");
      }
    } else if (params.type === "line") {
      var baseL = TOP - H + fsz * 2, plotL = H - fsz * 4;
      var step = n > 1 ? W / (n - 1) : 0;
      var pts = [];
      for (var li = 0; li < n; li++) pts.push([X + li * step, baseL + (data[li].value / max) * plotL]);
      var ln = grp.pathItems.add();
      ln.setEntirePath(pts);
      ln.filled = false;
      ln.stroked = true;
      ln.strokeWidth = 2;
      ln.strokeColor = colorAt(0);
      ln.strokeJoin = StrokeJoin.ROUNDENDJOIN;
      for (var di = 0; di < n; di++) {
        var dot = grp.pathItems.ellipse(pts[di][1] + 3, pts[di][0] - 3, 6, 6);
        dot.stroked = false;
        dot.filled = true;
        dot.fillColor = colorAt(0);
        label(fmt(data[di].value), pts[di][0], pts[di][1] + fsz * 1.6, "center");
        label(data[di].label, pts[di][0], baseL - 4, "center");
      }
    } else {
      var total = 0;
      for (var ti = 0; ti < n; ti++) total += Math.max(0, data[ti].value);
      if (total <= 0) __mcpFail("INVALID_PARAMS", "Donut needs positive values.");
      var R = Math.min(H, W * 0.55) / 2, r = R * 0.6;
      var cx = X + R, cy = TOP - H / 2;
      var a0 = 90;
      for (var si = 0; si < n; si++) {
        var sweep = (Math.max(0, data[si].value) / total) * 360;
        var ring = [];
        var steps = Math.max(2, Math.ceil(sweep / 2));
        for (var k = 0; k <= steps; k++) {
          var ang = (a0 - (sweep * k) / steps) * Math.PI / 180;
          ring.push([cx + R * Math.cos(ang), cy + R * Math.sin(ang)]);
        }
        for (var k2 = steps; k2 >= 0; k2--) {
          var ang2 = (a0 - (sweep * k2) / steps) * Math.PI / 180;
          ring.push([cx + r * Math.cos(ang2), cy + r * Math.sin(ang2)]);
        }
        var seg = grp.pathItems.add();
        seg.setEntirePath(ring);
        seg.closed = true;
        seg.stroked = true;
        seg.strokeWidth = 1;
        seg.strokeColor = __aiParseColor("#FFFFFF");
        seg.filled = true;
        seg.fillColor = colorAt(si);
        seg.name = data[si].label;
        a0 -= sweep;
        var ly = TOP - 10 - si * (fsz * 2);
        rect(X + 2 * R + 24, ly, fsz, fsz, colorAt(si));
        label(data[si].label + "  " + fmt(data[si].value) + " (" + Math.round((data[si].value / total) * 100) + "%)", X + 2 * R + 24 + fsz * 1.6, ly + 1, "left");
      }
    }
    return { group: grp.name, items: grp.pageItems.length, bounds: grp.geometricBounds };
  }

  if (action === "ai.recipe.iconGrid") {
    var docG2 = __aiRequireDoc();
    var abs = params.artboards && params.artboards.length ? params.artboards : [];
    if (!abs.length) for (var a3 = 0; a3 < docG2.artboards.length; a3++) abs.push(a3);
    if (params.operation === "grid") {
      var LG;
      try {
        LG = docG2.layers.getByName("Grade de icones (nao imprime)");
        LG.locked = false;
        while (LG.pageItems.length) LG.pageItems[0].remove();
      } catch (_eLg) {
        LG = docG2.layers.add();
        LG.name = "Grade de icones (nao imprime)";
      }
      LG.printable = false;
      var cyan = __aiParseColor("#00A3FF");
      var line = function (p) {
        p.filled = false;
        p.stroked = true;
        p.strokeColor = cyan;
        p.strokeWidth = 0.1;
        return p;
      };
      for (var g = 0; g < abs.length; g++) {
        var rc = __aiArtboardRect(docG2, abs[g]);
        var s = (rc[2] - rc[0]) / params.size;
        var pad = params.padding * s;
        var L0 = rc[0], T0 = rc[1], S = rc[2] - rc[0];
        line(LG.pathItems.rectangle(T0 - pad, L0 + pad, S - 2 * pad, S - 2 * pad));
        line(LG.pathItems.ellipse(T0 - pad, L0 + pad, S - 2 * pad, S - 2 * pad));
        var pw = (S - 2 * pad) * 0.8;
        line(LG.pathItems.rectangle(T0 - pad, L0 + (S - pw) / 2, pw, S - 2 * pad));
        line(LG.pathItems.rectangle(T0 - (S - pw) / 2, L0 + pad, S - 2 * pad, pw));
        var c1 = LG.pathItems.add();
        c1.setEntirePath([[L0 + S / 2, T0], [L0 + S / 2, T0 - S]]);
        line(c1);
        var c2 = LG.pathItems.add();
        c2.setEntirePath([[L0, T0 - S / 2], [L0 + S, T0 - S / 2]]);
        line(c2);
        var d1 = LG.pathItems.add();
        d1.setEntirePath([[L0, T0], [L0 + S, T0 - S]]);
        line(d1);
        var d2 = LG.pathItems.add();
        d2.setEntirePath([[L0 + S, T0], [L0, T0 - S]]);
        line(d2);
      }
      LG.locked = true;
      return { layer: LG.name, artboards: abs, printable: false };
    }
    // audit
    var paths = [], pathAb = [];
    if (params.useSelection && docG2.selection && docG2.selection.length) {
      for (var sx = 0; sx < docG2.selection.length; sx++) __aiPathsOf(docG2.selection[sx], paths);
    } else {
      for (var ab2 = 0; ab2 < abs.length; ab2++) {
        var items = __aiTopLevelIn(docG2, __aiArtboardRect(docG2, abs[ab2]));
        for (var it2 = 0; it2 < items.length; it2++) {
          var before = paths.length;
          __aiPathsOf(items[it2], paths);
          for (var tag = before; tag < paths.length; tag++) pathAb[tag] = String(docG2.artboards[abs[ab2]].name);
        }
      }
    }
    var widths = {}, caps = {}, joins = {}, rows = [];
    for (var pi = 0; pi < paths.length; pi++) {
      var p = paths[pi];
      try {
        if (!p.stroked || (p.layer && /nao imprime/.test(p.layer.name))) continue;
        var w = String(Math.round(p.strokeWidth * 100) / 100), cp = __aiEnumName(p.strokeCap), jn = __aiEnumName(p.strokeJoin);
        widths[w] = (widths[w] || 0) + 1;
        caps[cp] = (caps[cp] || 0) + 1;
        joins[jn] = (joins[jn] || 0) + 1;
        rows.push({ artboard: pathAb[pi] || null, w: w, cap: cp, join: jn });
      } catch (_eA) {}
    }
    var top = function (o) {
      var best = null;
      for (var k3 in o) if (o.hasOwnProperty(k3) && (best === null || o[k3] > o[best])) best = k3;
      return best;
    };
    var mw = top(widths), mc = top(caps), mj = top(joins);
    var odd = [];
    for (var r2 = 0; r2 < rows.length; r2++) {
      var rr = rows[r2];
      if (rr.w !== mw || rr.cap !== mc || rr.join !== mj) odd.push(rr);
    }
    return { strokedPaths: rows.length, family: { strokeWidth: mw, cap: mc, join: mj }, strokeWidths: widths, caps: caps, joins: joins, outliers: odd.slice(0, 60), outlierCount: odd.length };
  }

  if (action === "ai.swatch.manage") {
    var docW = __aiRequireDoc();
    var opW = params.operation || "list";
    if (opW === "add") {
      var sw = docW.swatches.add();
      sw.name = String(params.name || "MCP Swatch");
      sw.color = __aiParseColor(params.color);
      return { added: true, name: String(sw.name) };
    }
    var list = [];
    for (var w = 0; w < docW.swatches.length; w++) {
      var c = docW.swatches[w].color;
      var entry = { name: String(docW.swatches[w].name), colorType: String(c.typename) };
      if (c.typename === "RGBColor") entry.rgb = [c.red, c.green, c.blue];
      else if (c.typename === "CMYKColor") entry.cmyk = [c.cyan, c.magenta, c.yellow, c.black];
      list.push(entry);
    }
    return { count: list.length, swatches: list };
  }

  if (action === "ai.color.gradient") {
    var docG = __aiRequireDoc();
    var itemsG = __aiCollectItems(docG, params);
    var stops = params.stops || [];
    if (stops.length < 2) throw new Error("A gradient needs at least 2 stops.");
    var grad = docG.gradients.add();
    grad.name = String(params.name || ("MCP Gradient " + new Date().getTime()));
    grad.type = params.type === "radial" ? GradientType.RADIAL : GradientType.LINEAR;
    while (grad.gradientStops.length < stops.length) grad.gradientStops.add();
    while (grad.gradientStops.length > stops.length) grad.gradientStops[grad.gradientStops.length - 1].remove();
    for (var gs = 0; gs < stops.length; gs++) {
      var st = grad.gradientStops[gs];
      st.rampPoint = typeof stops[gs].offset === "number" ? stops[gs].offset : (gs * 100) / (stops.length - 1);
      st.midPoint = 50;
      st.color = __aiParseColor(stops[gs].color);
      if (typeof stops[gs].opacity === "number") st.opacity = stops[gs].opacity;
    }
    for (var gi = 0; gi < itemsG.length; gi++) {
      var gc = new GradientColor();
      gc.gradient = grad;
      __aiPaint(itemsG[gi], gc, null, undefined);
      if (typeof params.angle === "number" && params.angle !== 0 && grad.type === GradientType.LINEAR) {
        // Rotate only the gradient fill, not the object (changePositions=false, changeFillGradients=true).
        itemsG[gi].rotate(params.angle, false, false, true, false, Transformation.CENTER);
      }
    }
    return { gradient: String(grad.name), stops: stops.length, count: itemsG.length };
  }

  if (action === "ai.arrange.align") {
    var docA = __aiRequireDoc();
    var rectA = __aiArtboardRect(docA, params.artboardIndex);
    var itemsA = __aiCollectItems(docA, params);
    var vis = params.useVisibleBounds === true;
    var ref = params.relativeTo === "artboard" ? [rectA[0], rectA[1], rectA[2], rectA[3]] : __aiBounds(itemsA, vis);
    if (params.relativeTo === "keyObject") ref = vis ? itemsA[0].visibleBounds : itemsA[0].geometricBounds;
    var how = params.align;
    if (how) {
      for (var a = 0; a < itemsA.length; a++) {
        if (params.relativeTo === "keyObject" && a === 0) continue;
        var b = vis ? itemsA[a].visibleBounds : itemsA[a].geometricBounds;
        var dx = 0;
        var dy = 0;
        if (how === "left") dx = ref[0] - b[0];
        else if (how === "right") dx = ref[2] - b[2];
        else if (how === "centerH") dx = (ref[0] + ref[2]) / 2 - (b[0] + b[2]) / 2;
        else if (how === "top") dy = ref[1] - b[1];
        else if (how === "bottom") dy = ref[3] - b[3];
        else if (how === "centerV") dy = (ref[1] + ref[3]) / 2 - (b[1] + b[3]) / 2;
        itemsA[a].translate(dx, dy);
      }
    }
    if (params.distribute && itemsA.length > 2) {
      var horiz = params.distribute === "horizontal";
      var sorted = itemsA.slice(0);
      sorted.sort(function (p, q) {
        var pb = p.geometricBounds;
        var qb = q.geometricBounds;
        return horiz ? pb[0] - qb[0] : qb[1] - pb[1];
      });
      var firstB = sorted[0].geometricBounds;
      var lastB = sorted[sorted.length - 1].geometricBounds;
      if (typeof params.gap === "number") {
        var cursor = horiz ? firstB[2] : firstB[3];
        for (var d = 1; d < sorted.length; d++) {
          var bb = sorted[d].geometricBounds;
          if (horiz) {
            sorted[d].translate(cursor + params.gap - bb[0], 0);
            cursor = sorted[d].geometricBounds[2];
          } else {
            sorted[d].translate(0, cursor - params.gap - bb[1]);
            cursor = sorted[d].geometricBounds[3];
          }
        }
      } else {
        var c0 = horiz ? (firstB[0] + firstB[2]) / 2 : (firstB[1] + firstB[3]) / 2;
        var c1 = horiz ? (lastB[0] + lastB[2]) / 2 : (lastB[1] + lastB[3]) / 2;
        var step = (c1 - c0) / (sorted.length - 1);
        for (var e = 1; e < sorted.length - 1; e++) {
          var eb = sorted[e].geometricBounds;
          var ce = horiz ? (eb[0] + eb[2]) / 2 : (eb[1] + eb[3]) / 2;
          var target = c0 + step * e;
          if (horiz) sorted[e].translate(target - ce, 0);
          else sorted[e].translate(0, target - ce);
        }
      }
    }
    var outA = [];
    for (var o = 0; o < itemsA.length; o++) outA.push(__aiDescribeItem(itemsA[o], rectA));
    return { count: outA.length, items: outA };
  }

  if (action === "ai.pathfinder") {
    var docP = __aiRequireDoc();
    var rectP = __aiArtboardRect(docP, params.artboardIndex);
    var itemsP = __aiCollectItems(docP, params);
    if (itemsP.length < 2 && params.operation !== "outline") throw new Error("Pathfinder needs at least 2 objects.");
    var menuMap = {
      unite: "Live Pathfinder Add",
      minusFront: "Live Pathfinder Subtract",
      intersect: "Live Pathfinder Intersect",
      exclude: "Live Pathfinder Exclude",
      divide: "Live Pathfinder Divide",
      trim: "Live Pathfinder Trim",
      merge: "Live Pathfinder Merge",
      crop: "Live Pathfinder Crop",
      outline: "Live Pathfinder Outline",
      minusBack: "Live Pathfinder Minus Back"
    };
    var cmd = menuMap[params.operation];
    if (!cmd) throw new Error("Unknown pathfinder operation '" + params.operation + "'.");
    __aiSelectOnly(docP, itemsP);
    app.executeMenuCommand("group");
    app.executeMenuCommand(cmd);
    if (params.expand !== false) app.executeMenuCommand("expandStyle");
    var res = docP.selection && docP.selection.length ? docP.selection[0] : null;
    if (res && params.name) res.name = String(params.name);
    return { operation: params.operation, expanded: params.expand !== false, result: res ? __aiDescribeItem(res, rectP) : null };
  }

  if (action === "ai.mask") {
    var docM = __aiRequireDoc();
    var rectM = __aiArtboardRect(docM, params.artboardIndex);
    var itemsM = __aiCollectItems(docM, params);
    var opM = params.operation || "clip";
    if (opM === "clip") {
      // The top object of the set becomes the mask shape; everything below it is clipped.
      if (itemsM.length < 2) __mcpFail("INVALID_PARAMS", "A clipping mask needs at least 2 objects: the shape on top and the artwork below it.");
      __aiSelectOnly(docM, itemsM);
      app.executeMenuCommand("makeMask");
    } else if (opM === "releaseClip") {
      if (!itemsM.length) __mcpFail("INVALID_PARAMS", "Name the clipped group to release.");
      __aiSelectOnly(docM, itemsM);
      app.executeMenuCommand("releaseMask");
    } else if (opM === "opacity" || opM === "releaseOpacity") {
      // Opacity masks have no DOM; the Transparency panel commands are reached through a one-step action.
      if (opM === "opacity" && itemsM.length < 2) __mcpFail("INVALID_PARAMS", "An opacity mask needs 2 objects: the mask on top (white shows, black hides) and the artwork below it.");
      if (!itemsM.length) __mcpFail("INVALID_PARAMS", "Name the masked object.");
      __aiSelectOnly(docM, itemsM);
      __aiRunTransparencyMask(opM === "opacity");
    } else {
      __mcpFail("INVALID_PARAMS", "operation must be clip, releaseClip, opacity or releaseOpacity.");
    }
    var selM = docM.selection && docM.selection.length ? docM.selection[0] : null;
    if (selM && params.name) selM.name = String(params.name);
    return { operation: opM, result: selM ? __aiDescribeItem(selM, rectM) : null, clipped: selM && selM.typename === "GroupItem" ? !!selM.clipped : null };
  }

  if (action === "ai.recipe.popOut") {
    // "Out of bounds" / pop-out with clipping masks, in the open document. The image must already be a cut-out
    // (transparent PNG/PSD: Photoshop removes the background first; Illustrator's own Remove Background has no script API).
    //   Subject top  clip group: a tight rectangle above the cut line + the cut-out -> what sticks out of the shape
    //   Subject      clip group: the shape (clipping path, filled after masking) + the image -> the shape crops the body
    // backgroundFilePath: the original photo goes inside the shape instead (its background shows there).
    var docP = __aiRequireDoc();
    var abP = docP.artboards[docP.artboards.getActiveArtboardIndex()].artboardRect; // [left, top, right, bottom]
    var imgP = null;
    if (params.filePath) {
      var fP = new File(params.filePath);
      if (!fP.exists) __mcpFail("NOT_FOUND", "File not found: " + params.filePath);
      var plP = docP.placedItems.add();
      plP.file = fP;
      if (params.embed === true) {
        __aiEmbedFlat(plP);
        imgP = docP.selection && docP.selection.length ? docP.selection[0] : docP.rasterItems[0];
      } else {
        imgP = plP;
      }
      var abW = abP[2] - abP[0], abH = abP[1] - abP[3];
      var wantH = typeof params.placeHeight === "number" ? params.placeHeight : abH * 0.9;
      var scP = (wantH / imgP.height) * 100;
      imgP.resize(scP, scP);
      var cxAb = typeof params.centerX === "number" ? abP[0] + params.centerX : abP[0] + abW / 2;
      var topAb = typeof params.top === "number" ? abP[1] - params.top : abP[1] - (abH - imgP.height) / 2;
      imgP.position = [cxAb - imgP.width / 2, topAb];
    } else if (params.imageName) {
      try { imgP = docP.pageItems.getByName(String(params.imageName)); } catch (eNm) { imgP = null; }
      if (!imgP) __mcpFail("NOT_FOUND", "No object named '" + params.imageName + "'.");
    } else if (docP.selection && docP.selection.length === 1) {
      imgP = docP.selection[0];
    } else if (docP.rasterItems.length + docP.placedItems.length === 1) {
      imgP = docP.rasterItems.length ? docP.rasterItems[0] : docP.placedItems[0];
    } else {
      __mcpFail("INVALID_PARAMS", "Say which image to use: filePath (a cut-out PNG to place), imageName, or select the image.");
    }
    if (imgP.typename !== "RasterItem" && imgP.typename !== "PlacedItem") {
      __mcpFail("INVALID_PARAMS", "The pop-out needs a placed or embedded image; '" + imgP.typename + "' is not one.");
    }
    var gbP = imgP.geometricBounds; // [left, top, right, bottom], y grows upward
    var iW = gbP[2] - gbP[0], iH = gbP[1] - gbP[3];
    // Subject box inside the image (pixels of the image file); default: the whole image.
    var sL = gbP[0], sT = gbP[1], sW2 = iW, sH2 = iH;
    if (params.subjectBox && params.imageSize && params.imageSize.width > 0 && params.imageSize.height > 0) {
      var kx = iW / params.imageSize.width, ky = iH / params.imageSize.height;
      sL = gbP[0] + params.subjectBox.x * kx;
      sT = gbP[1] - params.subjectBox.y * ky;
      sW2 = params.subjectBox.width * kx;
      sH2 = params.subjectBox.height * ky;
    }
    var kindP = params.shape || "circle";
    var shLeft, shTop, shW2, shH2;
    if (params.shapeBounds) {
      shLeft = abP[0] + params.shapeBounds.x;
      shTop = abP[1] - params.shapeBounds.y;
      shW2 = params.shapeBounds.width;
      shH2 = params.shapeBounds.height;
    } else {
      shW2 = sW2 * (typeof params.shapeScale === "number" ? params.shapeScale : 1.5);
      shH2 = kindP === "circle" ? shW2 : shW2 * (typeof params.shapeAspect === "number" ? params.shapeAspect : 1);
      shLeft = sL + sW2 / 2 - shW2 / 2;
      shTop = sT - (typeof params.overflow === "number" ? params.overflow : 0.22) * shH2;
    }
    var warnP = [];
    if (shTop >= sT) warnP.push("The shape starts at or above the top of the subject: nothing sticks out. Lower the shape or raise overflow.");
    var cutP = shTop - shH2 * (typeof params.cutAt === "number" ? params.cutAt : 0.5);

    // Optional: the original photo (with its background) shows inside the shape; it must be the un-trimmed
    // frame the cut-out came from, so both land on the same spot.
    var bgP = null;
    if (params.backgroundFilePath) {
      var fBg = new File(params.backgroundFilePath);
      if (!fBg.exists) __mcpFail("NOT_FOUND", "File not found: " + params.backgroundFilePath);
      var plBg = docP.placedItems.add();
      plBg.file = fBg;
      if (params.embed === true) {
        __aiEmbedFlat(plBg);
        bgP = docP.selection && docP.selection.length ? docP.selection[0] : docP.rasterItems[0];
      } else {
        bgP = plBg;
      }
      bgP.resize((iW / bgP.width) * 100, (iH / bgP.height) * 100);
      bgP.position = [gbP[0], gbP[1]];
      bgP.name = "Photo (with background)";
    }

    var grpP = imgP.layer.groupItems.add();
    grpP.name = params.groupName || "Pop-out";
    grpP.move(imgP, ElementPlacement.PLACEBEFORE);
    var mkShape = function (parent) {
      if (kindP === "rectangle") return parent.pathItems.rectangle(shTop, shLeft, shW2, shH2);
      if (kindP === "roundedRectangle") {
        var rr = typeof params.radius === "number" ? params.radius : Math.min(shW2, shH2) * 0.12;
        return parent.pathItems.roundedRectangle(shTop, shLeft, shW2, shH2, rr, rr);
      }
      return parent.pathItems.ellipse(shTop, shLeft, shW2, shH2);
    };
    // Subject: the shape is the clipping path AND the visible shape (fill and stroke are set after the mask is
    // made: making the mask clears them).
    var bodyP = grpP.groupItems.add();
    bodyP.name = "Subject";
    var clipBody = mkShape(bodyP);
    clipBody.name = "Shape";
    // Subject top: a rectangle tight on the part that shows (subject width, subject top down to the cut line).
    var topP = grpP.groupItems.add();
    topP.name = "Subject top";
    var clipTop = topP.pathItems.rectangle(sT, sL, sW2, Math.max(1, sT - cutP));
    clipTop.name = "Clip (above the cut line)";
    if (bgP) {
      imgP.move(topP, ElementPlacement.PLACEATEND);
      bgP.move(bodyP, ElementPlacement.PLACEATEND);
    } else {
      imgP.duplicate(topP, ElementPlacement.PLACEATEND);
      imgP.move(bodyP, ElementPlacement.PLACEATEND);
    }
    clipBody.clipping = true;
    bodyP.clipped = true;
    clipTop.clipping = true;
    topP.clipped = true;
    clipBody.filled = true;
    clipBody.fillColor = __aiParseColor(params.shapeColor || "#C8783C");
    if (params.strokeColor || typeof params.strokeWidth === "number") {
      clipBody.stroked = true;
      clipBody.strokeColor = __aiParseColor(params.strokeColor || "#000000");
      clipBody.strokeWidth = typeof params.strokeWidth === "number" ? params.strokeWidth : 4;
    }
    docP.selection = null;
    return {
      document: docP.name,
      group: grpP.name,
      layers: ["Subject top", "Subject"],
      keepBackground: !!bgP,
      image: { typename: imgP.typename, x: gbP[0] - abP[0], y: abP[1] - gbP[1], width: iW, height: iH },
      subject: { x: sL - abP[0], y: abP[1] - sT, width: sW2, height: sH2 },
      shape: { kind: kindP, x: shLeft - abP[0], y: abP[1] - shTop, width: shW2, height: shH2, filled: clipBody.filled, stroked: clipBody.stroked },
      cutY: abP[1] - cutP,
      clipped: [bodyP.clipped, topP.clipped],
      warnings: warnP
    };
  }

  if (action === "ai.stroke") {
    var docK = __aiRequireDoc();
    var rectK = __aiArtboardRect(docK, params.artboardIndex);
    var itemsK = __aiCollectItems(docK, params);
    if (!itemsK.length) __mcpFail("INVALID_PARAMS", "No objects to change. Name them with uuids, itemNames or layerName.");
    var capsK = { butt: StrokeCap.BUTTENDCAP, round: StrokeCap.ROUNDENDCAP, projecting: StrokeCap.PROJECTINGENDCAP };
    var joinsK = { miter: StrokeJoin.MITERENDJOIN, round: StrokeJoin.ROUNDENDJOIN, bevel: StrokeJoin.BEVELENDJOIN };
    var changedK = [];
    var applyK = function (it) {
      if (it.typename === "GroupItem") { for (var gk = 0; gk < it.pageItems.length; gk++) applyK(it.pageItems[gk]); return; }
      if (it.typename === "CompoundPathItem") { for (var ck = 0; ck < it.pathItems.length; ck++) applyK(it.pathItems[ck]); return; }
      if (it.typename !== "PathItem") return;
      it.stroked = true;
      if (params.color !== undefined) it.strokeColor = __aiParseColor(params.color);
      if (typeof params.width === "number") it.strokeWidth = params.width;
      if (params.dashes instanceof Array) it.strokeDashes = params.dashes;
      if (typeof params.dashOffset === "number") it.strokeDashOffset = params.dashOffset;
      if (params.cap) { if (!capsK[params.cap]) __mcpFail("INVALID_PARAMS", "cap must be butt, round or projecting."); it.strokeCap = capsK[params.cap]; }
      if (params.join) { if (!joinsK[params.join]) __mcpFail("INVALID_PARAMS", "join must be miter, round or bevel."); it.strokeJoin = joinsK[params.join]; }
      if (typeof params.miterLimit === "number") it.strokeMiterLimit = params.miterLimit;
      changedK.push(it);
    };
    for (var ik = 0; ik < itemsK.length; ik++) applyK(itemsK[ik]);
    if (!changedK.length) __mcpFail("INVALID_PARAMS", "None of the objects is a path (text and images have no stroke settings here).");
    var arrowsK = null;
    if (params.arrowStart || params.arrowEnd) {
      __aiSelectOnly(docK, changedK);
      arrowsK = __aiApplyArrowheads(changedK, params.arrowStart, params.arrowEnd, params.arrowScale);
    }
    var outK = [];
    for (var ok = 0; ok < changedK.length && ok < 20; ok++) {
      outK.push({ uuid: __aiUuid(changedK[ok]), name: changedK[ok].name, strokeWidth: changedK[ok].strokeWidth, dashes: changedK[ok].strokeDashes, cap: String(changedK[ok].strokeCap), join: String(changedK[ok].strokeJoin) });
    }
    return { changed: changedK.length, items: outK, arrowheads: arrowsK };
  }

  if (action === "ai.trace") {
    var docT = __aiRequireDoc();
    var rectT = __aiArtboardRect(docT, params.artboardIndex);
    var srcT = null;
    if (params.filePath) {
      var fT = new File(params.filePath);
      if (!fT.exists) __mcpFail("FILE_NOT_FOUND", "Image not found: " + params.filePath);
      srcT = docT.placedItems.add();
      srcT.file = fT;
    } else {
      var itemsT = __aiCollectItems(docT, params);
      for (var it0 = 0; it0 < itemsT.length; it0++) {
        if (itemsT[it0].typename === "PlacedItem" || itemsT[it0].typename === "RasterItem") { srcT = itemsT[it0]; break; }
      }
      if (!srcT) __mcpFail("INVALID_PARAMS", "Image Trace needs a placed or embedded image: name it (uuids, itemNames) or pass filePath.");
    }
    var traced = srcT.trace();
    var optsT = traced.tracing.tracingOptions;
    var presetsT = app.tracingPresetsList;
    if (params.preset) {
      var foundT = false;
      for (var pt0 = 0; pt0 < presetsT.length; pt0++) { if (String(presetsT[pt0]).toLowerCase() === String(params.preset).toLowerCase()) { optsT.loadFromPreset(presetsT[pt0]); foundT = true; break; } }
      if (!foundT) __mcpFail("INVALID_PARAMS", "Unknown Image Trace preset '" + params.preset + "'. Installed: " + presetsT.join(", ") + ".");
    }
    if (typeof params.ignoreWhite === "boolean") optsT.ignoreWhite = params.ignoreWhite;
    if (typeof params.maxColors === "number") optsT.maxColors = params.maxColors;
    if (typeof params.threshold === "number") optsT.threshold = params.threshold;
    app.redraw();
    var pathsT = null, areasT = null;
    try { pathsT = traced.tracing.pathCount; areasT = traced.tracing.areaCount; } catch (eTr) {}
    var resT = traced;
    if (params.expand !== false) resT = traced.tracing.expandTracing();
    if (params.name) resT.name = String(params.name);
    return { expanded: params.expand !== false, preset: params.preset || null, paths: pathsT, areas: areasT, result: __aiDescribeItem(resT, rectT), presets: params.listPresets ? presetsT : undefined };
  }

  if (action === "ai.textStyle") {
    var docY = __aiRequireDoc();
    var kindY = params.kind === "character" ? "character" : "paragraph";
    var collY = kindY === "character" ? docY.characterStyles : docY.paragraphStyles;
    var opY = params.operation || "list";
    var findY = function (name) { for (var fy = 0; fy < collY.length; fy++) { if (collY[fy].name === name) return collY[fy]; } return null; };
    var describeY = function (st) {
      var ca = st.characterAttributes, o = { name: st.name };
      try { o.font = ca.textFont ? ca.textFont.name : null; } catch (e1) { o.font = null; }
      try { o.size = ca.size; } catch (e2) {}
      try { o.leading = ca.autoLeading ? "auto" : ca.leading; } catch (e3) {}
      try { o.tracking = ca.tracking; } catch (e4) {}
      if (kindY === "paragraph") { try { o.justification = String(st.paragraphAttributes.justification).replace("Justification.", "").toLowerCase(); } catch (e5) {} }
      return o;
    };
    var setY = function (st) {
      var a = params.attributes || {}, ca = st.characterAttributes;
      if (a.font) { var fontY = null; try { fontY = app.textFonts.getByName(a.font); } catch (eF) { fontY = null; } if (!fontY) __mcpFail("FONT_NOT_FOUND", "Font '" + a.font + "' is not installed (use the PostScript name, e.g. Montserrat-SemiBold)."); ca.textFont = fontY; }
      if (typeof a.size === "number") ca.size = a.size;
      if (typeof a.leading === "number") { ca.autoLeading = false; ca.leading = a.leading; }
      if (typeof a.tracking === "number") ca.tracking = a.tracking;
      if (a.color !== undefined) ca.fillColor = __aiParseColor(a.color);
      if (typeof a.allCaps === "boolean") ca.capitalization = a.allCaps ? FontCapsOption.ALLCAPS : FontCapsOption.NORMALCAPS;
      if (kindY === "paragraph") {
        var pa = st.paragraphAttributes;
        var justY = { left: Justification.LEFT, center: Justification.CENTER, right: Justification.RIGHT, justify: Justification.FULLJUSTIFYLASTLINELEFT };
        if (a.justification) { if (!justY[a.justification]) __mcpFail("INVALID_PARAMS", "justification must be left, center, right or justify."); pa.justification = justY[a.justification]; }
        if (typeof a.spaceBefore === "number") pa.spaceBefore = a.spaceBefore;
        if (typeof a.spaceAfter === "number") pa.spaceAfter = a.spaceAfter;
        if (typeof a.firstLineIndent === "number") pa.firstLineIndent = a.firstLineIndent;
        if (typeof a.hyphenation === "boolean") pa.hyphenation = a.hyphenation;
      }
    };
    if (opY !== "list" && !params.name) __mcpFail("INVALID_PARAMS", "name is required.");
    var stY = params.name ? findY(params.name) : null;
    var appliedY = 0;
    if (opY === "create") {
      if (stY) __mcpFail("STYLE_EXISTS", "A " + kindY + " style named '" + params.name + "' already exists. Use operation update.");
      stY = collY.add(params.name);
      setY(stY);
    } else if (opY === "update") {
      if (!stY) __mcpFail("STYLE_NOT_FOUND", "No " + kindY + " style named '" + params.name + "'.");
      setY(stY);
      if (params.newName) stY.name = String(params.newName);
    } else if (opY === "apply") {
      if (!stY) __mcpFail("STYLE_NOT_FOUND", "No " + kindY + " style named '" + params.name + "'.");
      var itemsY = __aiCollectItems(docY, params);
      for (var iy = 0; iy < itemsY.length; iy++) {
        if (itemsY[iy].typename !== "TextFrame") continue;
        stY.applyTo(itemsY[iy].textRange, params.clearOverrides !== false);
        appliedY++;
      }
      if (!appliedY) __mcpFail("INVALID_PARAMS", "None of the objects is text. Name text objects with uuids or itemNames.");
    } else if (opY === "remove") {
      if (!stY) __mcpFail("STYLE_NOT_FOUND", "No " + kindY + " style named '" + params.name + "'.");
      stY.remove();
      stY = null;
    } else if (opY !== "list") {
      __mcpFail("INVALID_PARAMS", "operation must be list, create, update, apply or remove.");
    }
    var listY = [];
    for (var ly = 0; ly < collY.length && ly < 100; ly++) listY.push(describeY(collY[ly]));
    return { kind: kindY, operation: opY, style: stY ? describeY(stY) : null, appliedTo: opY === "apply" ? appliedY : undefined, styles: listY };
  }

  if (action === "ai.raw.executeMenuOrAction") {
    if (params.menuCommand) {
      app.executeMenuCommand(params.menuCommand);
      return { executedMenuCommand: params.menuCommand };
    }
    if (params.actionName && params.actionSet) {
      app.doScript(params.actionName, params.actionSet);
      return { executedAction: params.actionName, actionSet: params.actionSet };
    }
    throw new Error("Provide either menuCommand or (actionName + actionSet).");
  }

  if (action === "ai.raw.sendCppScriptMessage") {
    if (typeof app.sendScriptMessage !== "function") {
      throw new Error("app.sendScriptMessage is not available in this Illustrator version.");
    }
    var pluginName = params.pluginName || "ScriptMessage";
    var selector = params.selector || "Send Text";
    var inputStr = typeof params.payload === "string" ? params.payload : JSON.stringify(params.payload || {});
    var cppResponse = app.sendScriptMessage(pluginName, selector, inputStr);
    return {
      pluginName: pluginName,
      selector: selector,
      response: cppResponse
    };
  }

  if (action === "ai.template.brand") {
    // Brand template (.ait): one artboard per format with the brand background, a "Marca" swatch group and
    // character styles Titulo / Corpo / Rotulo in the kit fonts. Opens as an untitled copy.
    var Ct = params.colors;
    var Ft = params.fonts || {};
    var boards = params.artboards || [{ name: "feed4x5", width: 1080, height: 1350 }];
    var docT = app.documents.add(DocumentColorSpace.RGB, boards[0].width, boards[0].height);
    var warnT = [];
    try {
      var grp = null;
      try {
        grp = docT.swatchGroups.add();
        grp.name = "Marca";
      } catch (_eGrp) {}
      var roles = ["fundo", "superficie", "texto", "textoSecundario", "destaque"];
      var sw = {};
      for (var r = 0; r < roles.length; r++) {
        var s = docT.swatches.add();
        s.name = "Marca " + roles[r];
        s.color = __aiMakeRgbColor(Ct[roles[r]]);
        if (grp) {
          try {
            grp.addSwatch(s);
          } catch (_eAdd) {}
        }
        sw[roles[r]] = s.color;
      }
      var cs = [["Titulo", Ft.titulo, 64, "texto"], ["Corpo", Ft.corpo, 30, "textoSecundario"], ["Rotulo", Ft.rotulo, 26, "destaque"]];
      for (var c = 0; c < cs.length; c++) {
        var st = docT.characterStyles.add(cs[c][0]);
        try {
          st.characterAttributes.textFont = app.textFonts.getByName(cs[c][1]);
        } catch (_eFont) {
          warnT.push("font not found: " + cs[c][1]);
        }
        st.characterAttributes.size = cs[c][2];
        st.characterAttributes.fillColor = sw[cs[c][3]];
      }
      var x = 0;
      var gap = 100;
      for (var a = 0; a < boards.length; a++) {
        var B = boards[a];
        var rect = [x, 0, x + B.width, -B.height];
        var ab;
        if (a === 0) {
          ab = docT.artboards[0];
          ab.artboardRect = rect;
        } else ab = docT.artboards.add(rect);
        ab.name = B.name;
        var bg = docT.pathItems.rectangle(0, x, B.width, B.height);
        bg.name = "Fundo " + B.name;
        bg.stroked = false;
        bg.filled = true;
        bg.fillColor = sw.fundo;
        var tf = docT.textFrames.areaText(docT.pathItems.rectangle(-B.height * 0.55, x + 60, B.width - 120, B.height * 0.3));
        tf.name = "Titulo " + B.name;
        tf.contents = "T\u00EDtulo";
        docT.characterStyles.getByName("Titulo").applyTo(tf.textRange, true);
        x += B.width + gap;
      }
      try {
        docT.layers[0].name = "Arte";
      } catch (_eLn) {}
      var base = String(params.outputPath).replace(/\.ai[t]?$/i, "");
      var aiF = new File(base + ".ai");
      if (!aiF.parent.exists) aiF.parent.create();
      docT.saveAs(aiF, new IllustratorSaveOptions());
      docT.close(SaveOptions.DONOTSAVECHANGES);
      docT = null;
      var tplF = new File(base + ".ait");
      if (tplF.exists) tplF.remove();
      new File(base + ".ai").rename(tplF.name);
      return { file: tplF.fsName, artboards: boards.length, swatches: roles.length, characterStyles: ["Titulo", "Corpo", "Rotulo"], warnings: warnT };
    } finally {
      if (docT) {
        try {
          docT.close(SaveOptions.DONOTSAVECHANGES);
        } catch (_eC) {}
      }
    }
  }

  if (action === "ai.recipe.logoPackage") {
    return __aiRecipeLogoPackage(params);
  }

  if (action === "ai.raw.executeExtendScript") {
    var res = __mcpEvalUserCode(params.code);
    return {
      executed: true,
      result: typeof res === "undefined" ? null : res
    };
  }

  if (action === "adobe.inspectDom") {
    return __mcpInspectDomObject(params.targetExpression || "app", params.maxProperties || 150);
  }

  __mcpUnsupported("Unknown Illustrator action: " + action);
}

function __mcpDispatch(action, params, options) {
  params = params || {};
  var docState = __mcpEnterDocument(action, params);
  try {
    return __aiDispatch(action, params, options);
  } finally {
    __mcpLeaveDocument(docState);
  }
}
