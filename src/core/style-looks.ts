/**
 * Phase 6: Lightroom looks for the style families (skills/_shared/estilos.json) and development presets for product
 * photos (foto-produto). A style look makes the photo match the poster and the video of the same family; a product
 * preset only works on tone and detail, never on the product's colour (colour of a product is information).
 *
 * Warmth and coolness go through Color Grading (global wheel), not White Balance: Temperature means Kelvin on a raw file
 * and a relative value on a JPEG, and white balance belongs to the correction step (foto-revelacao) anyway.
 */
export type DevelopSettings = Record<string, number | boolean | string>;

export interface StyleLook {
  description: string;
  lightroom: DevelopSettings;
}

const warm = (sat: number, hue = 42): DevelopSettings => ({ ColorGradeGlobalHue: hue, ColorGradeGlobalSat: sat });
const cool = (sat: number, hue = 215): DevelopSettings => ({ ColorGradeGlobalHue: hue, ColorGradeGlobalSat: sat });

export const STYLE_LOOKS: Record<string, StyleLook> = {
  editorial: { description: "Natural, medium contrast, slightly muted.", lightroom: { Contrast2012: 10, Vibrance: -10, Saturation: -5, Clarity2012: 0 } },
  minimalista: { description: "Bright, open shadows, clean background.", lightroom: { Exposure2012: 0.3, Shadows2012: 30, Whites2012: 10, Saturation: -15 } },
  brutalista: { description: "Direct flash feel, hard contrast, grain.", lightroom: { Contrast2012: 40, Blacks2012: -15, Texture: 20, GrainAmount: 30, GrainSize: 30 } },
  neobrutalismo: { description: "Punchy colour for cut-outs on flat colour.", lightroom: { Contrast2012: 15, Vibrance: 15, Clarity2012: 10 } },
  glassmorphism: { description: "Cool, vivid, soft.", lightroom: { Vibrance: 20, Clarity2012: -10, ...cool(12) } },
  claymorphism: { description: "Soft diffuse light, no hard shadows.", lightroom: { Contrast2012: -10, Highlights2012: -20, Shadows2012: 15, Clarity2012: -10 } },
  retro: { description: "Warm, faded, lifted blacks, grain.", lightroom: { ...warm(15), Blacks2012: 20, Contrast2012: -10, Saturation: -10, GrainAmount: 25 } },
  vintage: {
    description: "Light sepia, grain, vignette.",
    lightroom: { SplitToningHighlightHue: 45, SplitToningHighlightSaturation: 20, SplitToningShadowHue: 35, SplitToningShadowSaturation: 15, Saturation: -20, GrainAmount: 35, PostCropVignetteAmount: -20 }
  },
  luxo: { description: "Dark, sculpted light, rich blacks.", lightroom: { Exposure2012: -0.3, Blacks2012: -20, Highlights2012: -10, Saturation: -10, Clarity2012: 10, PostCropVignetteAmount: -15 } },
  doodle: { description: "Bright and cheerful.", lightroom: { Exposure2012: 0.2, Vibrance: 20, Shadows2012: 15 } },
  pontilhado: { description: "High contrast, flat colours.", lightroom: { Contrast2012: 35, Saturation: 15, Blacks2012: -10 } },
  hud: { description: "Cold, dark, blue reflections.", lightroom: { ...cool(20, 205), Blacks2012: -15, Exposure2012: -0.2, Clarity2012: 10 } },
  elegante: { description: "Natural light, soft skin, warm tones.", lightroom: { ...warm(8), Clarity2012: -10, Highlights2012: -15, Texture: -5 } },
  suico: { description: "Black and white with strong contrast (or pure colour).", lightroom: { ConvertToGrayscale: true, Contrast2012: 20, Clarity2012: 10 } },
  "revista-mono": { description: "High-contrast magazine black and white with grain.", lightroom: { ConvertToGrayscale: true, Contrast2012: 30, Blacks2012: -10, GrainAmount: 20 } },
  "editorial-quente": { description: "Warm late-afternoon light.", lightroom: { ...warm(14, 38), Vibrance: 10, Highlights2012: -10 } },
  "laranja-direto": { description: "Bright, crisp product or person, lively colour.", lightroom: { Exposure2012: 0.2, Vibrance: 20, Sharpness: 50, Texture: 10 } },
  organico: { description: "Natural light, soft greens.", lightroom: { SaturationAdjustmentGreen: -15, LuminanceAdjustmentGreen: 10, ...warm(5) } },
  "neon-noturno": { description: "Night with coloured lights.", lightroom: { ...cool(15, 260), Vibrance: 25, Blacks2012: -10, Dehaze: 10 } },
  corporativo: { description: "Neutral light, real people at work.", lightroom: { Contrast2012: 5, Vibrance: 5, Clarity2012: 5 } }
};

/** Product modes (foto-produto). Tone and detail only: no HSL, no saturation change, no colour grading. */
export const PRODUCT_PRESETS: Record<string, StyleLook> = {
  "fundo-branco": {
    description: "Marketplace on white: background to clean white without clipping the product, gentle contrast, crisp detail.",
    lightroom: { Exposure2012: 0.15, Whites2012: 25, Highlights2012: -20, Shadows2012: 15, Contrast2012: 5, Texture: 10, Sharpness: 45 }
  },
  "joia-metal": {
    description: "Jewellery and metal: controlled highlights, deep blacks for the reflections, strong micro-contrast.",
    lightroom: { Highlights2012: -35, Blacks2012: -15, Contrast2012: 15, Clarity2012: 15, Texture: 20, Sharpness: 55 }
  },
  "vidro-cosmetico": {
    description: "Glass, bottles and cosmetics: clean highlights, open shadows inside the glass, low clarity to keep it smooth.",
    lightroom: { Highlights2012: -25, Whites2012: 15, Shadows2012: 20, Clarity2012: -5, Dehaze: 5, Sharpness: 40 }
  },
  "roupa-tecido": {
    description: "Clothes and fabric: fabric texture visible, shadows opened in the folds, colour left as shot.",
    lightroom: { Shadows2012: 20, Texture: 25, Clarity2012: 5, Highlights2012: -10, Sharpness: 40 }
  },
  alimento: {
    description: "Food: bright and appetising, texture on the surface, gentle contrast (colour left as shot).",
    lightroom: { Exposure2012: 0.1, Contrast2012: 10, Texture: 15, Shadows2012: 10, Sharpness: 40 }
  },
  eletronico: {
    description: "Electronics: crisp edges, deep blacks on screens and housings, no glare in the highlights.",
    lightroom: { Blacks2012: -15, Highlights2012: -20, Contrast2012: 10, Clarity2012: 10, Texture: 15, Sharpness: 50 }
  }
};

/** Colour-changing keys that a product preset must never carry. */
export const PRODUCT_FORBIDDEN = /^(Saturation|Vibrance|HueAdjustment|SaturationAdjustment|LuminanceAdjustment|ColorGrade|SplitToning|Temperature|Tint|IncrementalT|ConvertToGrayscale)/;

export function styleLook(id: string): StyleLook {
  const l = STYLE_LOOKS[id];
  if (!l) throw Object.assign(new Error(`No style family '${id}'. Families: ${Object.keys(STYLE_LOOKS).join(", ")}.`), { code: "INVALID_PARAMS" });
  return l;
}

export function productPreset(id: string): StyleLook {
  const l = PRODUCT_PRESETS[id];
  if (!l) throw Object.assign(new Error(`No product mode '${id}'. Modes: ${Object.keys(PRODUCT_PRESETS).join(", ")}.`), { code: "INVALID_PARAMS" });
  return l;
}
