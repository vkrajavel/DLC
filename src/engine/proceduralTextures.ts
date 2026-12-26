import * as THREE from 'three';
import { OutfitCategory, ScarType } from '../types/character';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function clamp(v: number, min = 0, max = 255): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function shadeHex(hex: string, delta: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgb(${clamp(r + delta)}, ${clamp(g + delta)}, ${clamp(b + delta)})`;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor = true,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random helper so freckles & pores don't flicker
function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface SkinTextureOptions {
  tone: string;
  wrinkleAmount: number; // 0 to 1
  freckles: number; // 0 to 1
  scar: ScarType;
  smoothness: number; // 0 to 1
  hasStubble: boolean;
  isMale?: boolean;
  age?: number;
  anisotropy: number;
}

export function createSkinTextures(opts: SkinTextureOptions): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base skin tone
  ctx.fillStyle = opts.tone;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Base medium-soft skin roughness (0.58 => ~148)
  rCtx.fillStyle = 'rgb(148,148,148)';
  rCtx.fillRect(0, 0, size, size);

  // Three-zone facial subsurface color grading (golden forehead, rosy mid-face, cooler olive jaw)
  const zoneGrad = ctx.createLinearGradient(0, size * 0.12, 0, size * 0.88);
  zoneGrad.addColorStop(0, 'rgba(255, 232, 198, 0.08)');
  zoneGrad.addColorStop(0.36, 'rgba(255, 212, 180, 0.05)');
  zoneGrad.addColorStop(0.54, 'rgba(210, 96, 82, 0.075)');
  zoneGrad.addColorStop(0.76, 'rgba(110, 92, 76, 0.06)');
  zoneGrad.addColorStop(1, 'rgba(42, 26, 18, 0.12)');
  ctx.fillStyle = zoneGrad;
  ctx.fillRect(0, 0, size, size);

  // Forehead / T-zone natural oil sheen highlight in roughness + subtle warmth
  const tZone = ctx.createRadialGradient(size * 0.5, size * 0.34, 18, size * 0.5, size * 0.38, size * 0.18);
  tZone.addColorStop(0, 'rgba(255, 240, 224, 0.09)');
  tZone.addColorStop(1, 'rgba(255, 240, 224, 0)');
  ctx.fillStyle = tZone;
  ctx.fillRect(0, 0, size, size);

  const tZoneRough = rCtx.createRadialGradient(size * 0.5, size * 0.42, 20, size * 0.5, size * 0.42, size * 0.2);
  tZoneRough.addColorStop(0, 'rgb(96,96,96)');
  tZoneRough.addColorStop(1, 'rgba(148,148,148,0)');
  rCtx.fillStyle = tZoneRough;
  rCtx.fillRect(0, 0, size, size);

  const rand = seededRandom(42);

  // Multi-scale dermal pores & organic skin mottling (breaks flat CGI look!)
  const blotchCount = 340;
  for (let i = 0; i < blotchCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 10 + rand() * 34;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const tint =
      i % 3 === 0
        ? 'rgba(188, 86, 74, 0.022)'
        : i % 3 === 1
          ? 'rgba(245, 212, 178, 0.024)'
          : 'rgba(92, 62, 46, 0.018)';
    g.addColorStop(0, tint);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // Fine dermal pores concentrated across mid-face, nose & cheeks
  const poreCount = Math.round(5200 * (1.28 - opts.smoothness * 0.68));
  for (let i = 0; i < poreCount; i++) {
    const faceBias = rand() < 0.68;
    const x = faceBias ? size * (0.31 + rand() * 0.38) : rand() * size;
    const y = faceBias ? size * (0.24 + rand() * 0.54) : rand() * size;
    const r = 0.7 + rand() * 1.35;
    const dark = rand() > 0.35;
    ctx.fillStyle = dark ? 'rgba(42,18,12,0.036)' : 'rgba(255,236,220,0.028)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = dark ? 'rgba(92,92,92,0.32)' : 'rgba(162,162,162,0.22)';
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Warm capillary blush on cheeks, nose tip, and nose bridge
  const drawRadial = (
    target: CanvasRenderingContext2D,
    ux: number,
    uy: number,
    rx: number,
    inner: string,
    outer: string,
  ) => {
    const grad = target.createRadialGradient(size * ux, size * uy, 4, size * ux, size * uy, size * rx);
    grad.addColorStop(0, inner);
    grad.addColorStop(1, outer);
    target.fillStyle = grad;
    target.fillRect(0, 0, size, size);
  };

  drawRadial(ctx, 0.415, 0.525, 0.085, 'rgba(196, 82, 74, 0.21)', 'rgba(196, 82, 74, 0)');
  drawRadial(ctx, 0.585, 0.525, 0.085, 'rgba(196, 82, 74, 0.21)', 'rgba(196, 82, 74, 0)');
  drawRadial(ctx, 0.5, 0.51, 0.052, 'rgba(192, 86, 72, 0.16)', 'rgba(192, 86, 72, 0)');
  // Cheekbone soft highlight + satin sheen
  drawRadial(ctx, 0.42, 0.49, 0.055, 'rgba(255, 232, 214, 0.08)', 'rgba(255, 232, 214, 0)');
  drawRadial(ctx, 0.58, 0.49, 0.055, 'rgba(255, 232, 214, 0.08)', 'rgba(255, 232, 214, 0)');
  drawRadial(rCtx, 0.42, 0.49, 0.06, 'rgb(92,92,92)', 'rgba(148,148,148,0)');
  drawRadial(rCtx, 0.58, 0.49, 0.06, 'rgb(92,92,92)', 'rgba(148,148,148,0)');
  drawRadial(rCtx, 0.5, 0.51, 0.04, 'rgb(84,84,84)', 'rgba(148,148,148,0)');

  // Deep realistic eye socket ambient occlusion + subtle tear-trough darkness
  drawRadial(ctx, 0.442, 0.44, 0.055, 'rgba(32, 16, 12, 0.26)', 'rgba(32, 16, 12, 0)');
  drawRadial(ctx, 0.558, 0.44, 0.055, 'rgba(32, 16, 12, 0.26)', 'rgba(32, 16, 12, 0)');
  // Inner bridge shadow next to eyes
  drawRadial(ctx, 0.468, 0.435, 0.025, 'rgba(42, 20, 14, 0.2)', 'rgba(42, 20, 14, 0)');
  drawRadial(ctx, 0.532, 0.435, 0.025, 'rgba(42, 20, 14, 0.2)', 'rgba(42, 20, 14, 0)');
  // Temple & jaw contour depth
  drawRadial(ctx, 0.355, 0.41, 0.075, 'rgba(26, 16, 12, 0.14)', 'rgba(26, 16, 12, 0)');
  drawRadial(ctx, 0.645, 0.41, 0.075, 'rgba(26, 16, 12, 0.14)', 'rgba(26, 16, 12, 0)');
  drawRadial(ctx, 0.5, 0.72, 0.12, 'rgba(22, 12, 8, 0.18)', 'rgba(22, 12, 8, 0)');

  // Natural freckle clusters across nose bridge & upper cheeks
  if (opts.freckles > 0.02) {
    const fCount = Math.round(opts.freckles * 340);
    for (let i = 0; i < fCount; i++) {
      const fx = size * (0.375 + rand() * 0.25);
      const fy = size * (0.455 + rand() * 0.115);
      const distNose = Math.abs(fx - size * 0.5);
      if (distNose < size * 0.02 && rand() < 0.2) continue;
      const fr = 0.8 + rand() * 1.9;
      ctx.fillStyle = `rgba(98, 48, 22, ${0.14 + opts.freckles * 0.28 * (0.5 + rand() * 0.6)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Individual micro-follicle stubble & shaved beard shadow on jaw, chin & upper lip
  if (opts.hasStubble) {
    const isGrey = (opts.age ?? 24) >= 48;
    const baseDark = ctx.createRadialGradient(size * 0.5, size * 0.64, 18, size * 0.5, size * 0.63, size * 0.16);
    baseDark.addColorStop(0, 'rgba(26, 22, 18, 0.22)');
    baseDark.addColorStop(0.65, 'rgba(26, 22, 18, 0.13)');
    baseDark.addColorStop(1, 'rgba(26, 22, 18, 0)');
    ctx.fillStyle = baseDark;
    ctx.fillRect(size * 0.3, size * 0.54, size * 0.4, size * 0.28);

    // Matte roughness on stubble region
    const stubRough = rCtx.createRadialGradient(size * 0.5, size * 0.64, 24, size * 0.5, size * 0.63, size * 0.15);
    stubRough.addColorStop(0, 'rgb(205,205,205)');
    stubRough.addColorStop(1, 'rgba(148,148,148,0)');
    rCtx.fillStyle = stubRough;
    rCtx.fillRect(size * 0.3, size * 0.54, size * 0.4, size * 0.28);

    // Draw 2,600 angled tiny hair stubble strokes across chin, jawline & upper lip
    ctx.lineCap = 'round';
    bCtx.lineCap = 'round';
    for (let i = 0; i < 2600; i++) {
      const ang = (rand() - 0.5) * Math.PI * 1.15;
      const band = rand();
      const fx =
        band < 0.2
          ? size * (0.445 + rand() * 0.11) // upper lip
          : size * (0.5 + Math.sin(ang) * (0.04 + rand() * 0.1));
      const fy =
        band < 0.2
          ? size * (0.555 + rand() * 0.032)
          : size * (0.59 + Math.cos(ang) * 0.02 + rand() * 0.115);

      const silver = isGrey && rand() < 0.38;
      ctx.strokeStyle = silver
        ? `rgba(215, 215, 212, ${0.18 + rand() * 0.24})`
        : `rgba(24, 20, 16, ${0.22 + rand() * 0.26})`;
      ctx.lineWidth = 0.8 + rand() * 0.7;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + (fx - size * 0.5) * 0.015, fy + 2.4 + rand() * 2.2);
      ctx.stroke();

      bCtx.strokeStyle = 'rgba(195,195,195,0.28)';
      bCtx.lineWidth = 0.9;
      bCtx.beginPath();
      bCtx.moveTo(fx, fy);
      bCtx.lineTo(fx, fy + 2.6);
      bCtx.stroke();
    }
  }

  // Soft natural upper-lip philtrum shading & subtle chin cleft
  drawRadial(ctx, 0.5, 0.552, 0.016, 'rgba(52, 24, 18, 0.14)', 'rgba(52, 24, 18, 0)');
  if (opts.isMale) {
    drawRadial(ctx, 0.5, 0.675, 0.018, 'rgba(42, 20, 14, 0.16)', 'rgba(42, 20, 14, 0)');
  }

  // Detailed realistic age wrinkles + paired specular ridge highlights
  if (opts.wrinkleAmount > 0.04) {
    const wAlpha = opts.wrinkleAmount * 0.48;
    const strokeW = 1.6 + opts.wrinkleAmount * 2.1;

    const drawCrease = (
      x1: number,
      y1: number,
      cx: number,
      cy: number,
      x2: number,
      y2: number,
      alphaMult = 1,
    ) => {
      // Soft light ridge beside crease (gives hyper-real skin depth!)
      ctx.strokeStyle = `rgba(255, 232, 212, ${wAlpha * alphaMult * 0.34})`;
      ctx.lineWidth = strokeW * 1.15;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1 + 2.2);
      ctx.quadraticCurveTo(cx, cy + 2.2, x2, y2 + 2.2);
      ctx.stroke();

      // Deep valley line
      ctx.strokeStyle = `rgba(48, 22, 14, ${wAlpha * alphaMult})`;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();

      bCtx.strokeStyle = `rgba(34, 34, 34, ${Math.min(0.85, opts.wrinkleAmount * 0.85)})`;
      bCtx.lineWidth = strokeW + 1.4;
      bCtx.lineCap = 'round';
      bCtx.beginPath();
      bCtx.moveTo(x1, y1);
      bCtx.quadraticCurveTo(cx, cy, x2, y2);
      bCtx.stroke();
    };

    // Forehead horizontal lines
    for (let i = 0; i < 4; i++) {
      const y = size * (0.285 + i * 0.025);
      drawCrease(size * 0.39, y, size * 0.5, y - 9 + (i % 2) * 3, size * 0.61, y, 0.78);
    }
    // Glabellar frown lines between eyebrows (seen in reference #1!)
    drawCrease(size * 0.486, size * 0.365, size * 0.484, size * 0.395, size * 0.488, size * 0.422, 0.92);
    drawCrease(size * 0.514, size * 0.365, size * 0.516, size * 0.395, size * 0.512, size * 0.422, 0.92);

    // Crow's feet
    for (let i = -1; i <= 1; i++) {
      drawCrease(size * 0.392, size * (0.448 + i * 0.013), size * 0.362, size * (0.45 + i * 0.022), size * 0.335, size * (0.44 + i * 0.03), 0.75);
      drawCrease(size * 0.608, size * (0.448 + i * 0.013), size * 0.638, size * (0.45 + i * 0.022), size * 0.665, size * (0.44 + i * 0.03), 0.75);
    }
    // Tear-trough & under-eye bags
    drawCrease(size * 0.415, size * 0.474, size * 0.444, size * 0.494, size * 0.472, size * 0.476, 0.85);
    drawCrease(size * 0.528, size * 0.476, size * 0.556, size * 0.494, size * 0.585, size * 0.474, 0.85);
    // Nasolabial folds & marionette creases
    drawCrease(size * 0.464, size * 0.532, size * 0.426, size * 0.588, size * 0.432, size * 0.662, 0.96);
    drawCrease(size * 0.536, size * 0.532, size * 0.574, size * 0.588, size * 0.568, size * 0.662, 0.96);
  }

  // Facial scars
  if (opts.scar !== 'none') {
    const drawScar = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.strokeStyle = 'rgba(130, 62, 54, 0.72)';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(240, 205, 188, 0.52)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x1 + 2, y1 + 2);
      ctx.lineTo(x2 + 2, y2 + 2);
      ctx.stroke();

      bCtx.strokeStyle = '#282828';
      bCtx.lineWidth = 5.4;
      bCtx.beginPath();
      bCtx.moveTo(x1, y1);
      bCtx.lineTo(x2, y2);
      bCtx.stroke();
    };
    if (opts.scar === 'cheek') {
      drawScar(size * 0.57, size * 0.52, size * 0.615, size * 0.58);
    } else if (opts.scar === 'brow') {
      drawScar(size * 0.415, size * 0.37, size * 0.435, size * 0.465);
    } else if (opts.scar === 'chin') {
      drawScar(size * 0.485, size * 0.69, size * 0.515, size * 0.725);
    }
  }

  return {
    map: configureTexture(colorCanvas, true, opts.anisotropy),
    bumpMap: configureTexture(bumpCanvas, false, opts.anisotropy),
    roughnessMap: configureTexture(roughCanvas, false, opts.anisotropy),
  };
}

export function createIrisTexture(eyeColor: string, anisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#090b0f';
  ctx.fillRect(0, 0, size, size);

  // Outer limbal ring + layered stroma gradient
  const grad = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.49);
  grad.addColorStop(0, shadeHex(eyeColor, 62));
  grad.addColorStop(0.28, shadeHex(eyeColor, 34));
  grad.addColorStop(0.68, eyeColor);
  grad.addColorStop(0.88, shadeHex(eyeColor, -52));
  grad.addColorStop(0.97, '#0d1118');
  grad.addColorStop(1, '#07080a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
  ctx.fill();

  // Warm central melanin collarette ring (adds uncanny realism)
  const collar = ctx.createRadialGradient(cx, cy, size * 0.15, cx, cy, size * 0.27);
  collar.addColorStop(0, 'rgba(138, 92, 42, 0.42)');
  collar.addColorStop(1, 'rgba(138, 92, 42, 0)');
  ctx.fillStyle = collar;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.27, 0, Math.PI * 2);
  ctx.fill();

  // Fine radial iris crypts & bright collagen strands
  const rand = seededRandom(17);
  for (let i = 0; i < 240; i++) {
    const angle = (i / 240) * Math.PI * 2 + (rand() - 0.5) * 0.02;
    const r0 = size * (0.16 + rand() * 0.04);
    const r1 = size * (0.34 + rand() * 0.12);
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(255,255,255,0.22)'
        : i % 2 === 0
          ? 'rgba(0,0,0,0.2)'
          : 'rgba(215, 232, 245, 0.12)';
    ctx.lineWidth = 1.1 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  // Deep velvety pupil
  ctx.fillStyle = '#06070a';
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.165, 0, Math.PI * 2);
  ctx.fill();

  // Upper eyelid soft ambient shadow across top of iris
  const topAO = ctx.createLinearGradient(0, cy - size * 0.5, 0, cy + size * 0.15);
  topAO.addColorStop(0, 'rgba(0,0,0,0.48)');
  topAO.addColorStop(0.55, 'rgba(0,0,0,0.12)');
  topAO.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topAO;
  ctx.fillRect(0, 0, size, size);

  // Dual studio softbox corneal catchlights (gives eyes instant life!)
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.ellipse(cx - size * 0.12, cy - size * 0.13, size * 0.075, size * 0.055, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(230,242,255,0.52)';
  ctx.beginPath();
  ctx.arc(cx + size * 0.14, cy + size * 0.11, size * 0.032, 0, Math.PI * 2);
  ctx.fill();

  return configureTexture(canvas, true, anisotropy);
}

// High-detail procedural hair strand texture + bump map for silky sheen across all hairstyles
export function createHairStrandTextures(baseColor: string, anisotropy = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRandom(99);
  for (let i = 0; i < 680; i++) {
    const x = rand() * size;
    const wave = (rand() - 0.5) * 14;
    const bright = rand() > 0.45;
    ctx.strokeStyle = bright
      ? `rgba(255, 248, 240, ${0.04 + rand() * 0.1})`
      : `rgba(0, 0, 0, ${0.08 + rand() * 0.16})`;
    ctx.lineWidth = 0.8 + rand() * 1.8;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + wave, size * 0.33, x - wave, size * 0.66, x, size);
    ctx.stroke();

    bCtx.strokeStyle = bright ? 'rgba(220,220,220,0.45)' : 'rgba(35,35,35,0.42)';
    bCtx.lineWidth = 1.1 + rand() * 1.4;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.bezierCurveTo(x + wave, size * 0.33, x - wave, size * 0.66, x, size);
    bCtx.stroke();
  }

  const map = configureTexture(c, true, anisotropy);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);

  const bumpMap = configureTexture(b, false, anisotropy);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, bumpMap };
}

// Clean silver-grey airy studio cyclorama gradient inspired by realistic character creators
export function createStudioBackdropTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.44, 40, w * 0.5, h * 0.48, w * 0.58);
  grad.addColorStop(0, '#dde3e9');
  grad.addColorStop(0.45, '#bec7d0');
  grad.addColorStop(0.82, '#8b96a3');
  grad.addColorStop(1, '#687380');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createFabricTexture(
  category: OutfitCategory,
  primary: string,
  secondary: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, size, size);

  // Subtle woven grain
  for (let y = 0; y < size; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 6) {
    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    ctx.fillRect(x, 0, 1, size);
  }

  switch (category) {
    case 'traditional_indian': {
      // Gold zari woven border & small lotus dots
      ctx.fillStyle = '#d4a341';
      ctx.fillRect(0, size - 28, size, 28);
      ctx.fillStyle = shadeHex('#d4a341', -35);
      ctx.fillRect(0, size - 34, size, 4);
      ctx.fillRect(0, size - 8, size, 3);
      for (let x = 8; x < size; x += 24) {
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.moveTo(x, size - 24);
        ctx.lineTo(x + 8, size - 14);
        ctx.lineTo(x, size - 4);
        ctx.lineTo(x - 8, size - 14);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(218, 178, 86, 0.28)';
      for (let y = 22; y < size - 48; y += 40) {
        for (let x = 22; x < size; x += 40) {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'festival': {
      // Rich embroidered diamond brocade
      ctx.strokeStyle = 'rgba(232, 190, 86, 0.55)';
      ctx.lineWidth = 2;
      for (let y = -32; y < size + 32; y += 44) {
        for (let x = -32; x < size + 32; x += 44) {
          ctx.beginPath();
          ctx.moveTo(x + 22, y);
          ctx.lineTo(x + 44, y + 22);
          ctx.lineTo(x + 22, y + 44);
          ctx.lineTo(x, y + 22);
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = 'rgba(232, 190, 86, 0.35)';
          ctx.beginPath();
          ctx.arc(x + 22, y + 22, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
    case 'office':
    case 'formal': {
      // Crisp tailored pinstripe
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      for (let x = 0; x < size; x += 18) {
        ctx.fillRect(x, 0, 1.5, size);
      }
      break;
    }
    case 'sportswear': {
      // Breathable athletic micro-mesh + racing stripe
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      for (let y = 0; y < size; y += 8) {
        for (let x = (y % 16 === 0 ? 0 : 4); x < size; x += 8) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
      ctx.fillStyle = secondary;
      ctx.fillRect(size * 0.1, 0, 16, size);
      ctx.fillRect(size * 0.85, 0, 10, size);
      break;
    }
    case 'school_uniform': {
      // Subtle tartan/twill weave + pocket trim
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      for (let i = 0; i < size; i += 32) {
        ctx.fillRect(0, i, size, 2);
        ctx.fillRect(i, 0, 2, size);
      }
      break;
    }
    case 'college': {
      // Soft cotton jersey + varsity band
      ctx.fillStyle = secondary;
      ctx.fillRect(0, size * 0.72, size, 12);
      ctx.fillRect(0, size * 0.79, size, 6);
      break;
    }
    default: {
      // Casual subtle heather texture
      const rand = seededRandom(88);
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
        ctx.fillRect(rand() * size, rand() * size, 2, 2);
      }
    }
  }

  const tex = configureTexture(canvas, true, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createPedestalTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, size / 2);
  grad.addColorStop(0, '#272f3b');
  grad.addColorStop(0.68, '#171c24');
  grad.addColorStop(1, '#10141a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle compass rings
  ctx.strokeStyle = 'rgba(217, 155, 38, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.32, 0, Math.PI * 2);
  ctx.stroke();

  // Radial degree ticks
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const inner = i % 6 === 0 ? size * 0.4 : size * 0.42;
    const outer = size * 0.44;
    ctx.strokeStyle = i % 6 === 0 ? 'rgba(217, 155, 38, 0.55)' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = i % 6 === 0 ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
    ctx.stroke();
  }

  return configureTexture(canvas, true, anisotropy);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    8,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.68)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return configureTexture(canvas, true, 1);
}

export function createWoodFloorTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const planks = 8;
  const plankH = size / planks;
  const rand = seededRandom(11);

  for (let i = 0; i < planks; i++) {
    const shade = 92 + Math.round((rand() - 0.5) * 18);
    ctx.fillStyle = `rgb(${shade + 22}, ${shade - 4}, ${shade - 28})`;
    ctx.fillRect(0, i * plankH, size, plankH);

    // Grain lines
    ctx.fillStyle = 'rgba(40, 20, 10, 0.08)';
    for (let g = 0; g < 18; g++) {
      const gy = i * plankH + rand() * plankH;
      ctx.fillRect(0, gy, size, 1 + rand() * 1.4);
    }

    // Seam
    ctx.fillStyle = 'rgba(28, 16, 10, 0.45)';
    ctx.fillRect(0, i * plankH, size, 2);
    const joint = ((i * 173) % (size - 80)) + 40;
    ctx.fillRect(joint, i * plankH, 2, plankH);
  }

  const tex = configureTexture(canvas, true, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createHospitalTileTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#c9d2d8';
  ctx.fillRect(0, 0, size, size);

  const step = size / 4;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const even = (x + y) % 2 === 0;
      ctx.fillStyle = even ? '#cfd7dd' : '#c0cad1';
      ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
    }
  }
  ctx.strokeStyle = '#9aa6b0';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(size, i * step);
    ctx.stroke();
  }

  const tex = configureTexture(canvas, true, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  return tex;
}

export function createRoadTexture(anisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#23272f';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(55);
  for (let i = 0; i < 4000; i++) {
    const v = 25 + Math.round(rand() * 28);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  // Side lane markings
  ctx.fillStyle = 'rgba(235, 224, 200, 0.75)';
  ctx.fillRect(24, 0, 10, size);
  ctx.fillRect(size - 34, 0, 10, size);

  // Dashed center line
  ctx.fillStyle = '#d99b26';
  for (let y = 0; y < size; y += 128) {
    ctx.fillRect(size / 2 - 7, y + 18, 14, 72);
  }

  const tex = configureTexture(canvas, true, anisotropy);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  return tex;
}
