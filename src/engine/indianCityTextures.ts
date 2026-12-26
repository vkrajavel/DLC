import * as THREE from 'three';

function makeTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, anisotropy = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

// Vibrant South Indian Tamil + English commercial signboard texture
export function createTamilSignTexture(
  tamilText: string,
  englishText: string,
  bgColor: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Decorative gold/white border typical of Tamil Nadu shop boards
  ctx.strokeStyle = '#f5d27a';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Tamil headline
  ctx.fillStyle = '#fff9ec';
  ctx.font = 'bold 42px "Noto Sans Tamil", "Latha", system-ui, sans-serif';
  ctx.fillText(tamilText, canvas.width / 2, 58);

  // English subtitle
  ctx.fillStyle = '#fde69e';
  ctx.font = 'bold 28px "DM Sans", system-ui, sans-serif';
  ctx.fillText(englishText.toUpperCase(), canvas.width / 2, 108);

  return makeTex(canvas, 1, 1, anisotropy);
}

// Two-lane Indian arterial road texture with dashed divider & dusty shoulders
export function createIndianRoadTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d323b';
  ctx.fillRect(0, 0, 256, 256);

  // Asphalt wear grain
  for (let i = 0; i < 2400; i++) {
    const v = 38 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  // Slight sandy edge dust
  const dustL = ctx.createLinearGradient(0, 0, 24, 0);
  dustL.addColorStop(0, 'rgba(196, 165, 118, 0.55)');
  dustL.addColorStop(1, 'rgba(196, 165, 118, 0)');
  ctx.fillStyle = dustL;
  ctx.fillRect(0, 0, 24, 256);

  const dustR = ctx.createLinearGradient(256, 0, 232, 0);
  dustR.addColorStop(0, 'rgba(196, 165, 118, 0.55)');
  dustR.addColorStop(1, 'rgba(196, 165, 118, 0)');
  ctx.fillStyle = dustR;
  ctx.fillRect(232, 0, 24, 256);

  // Yellow-black Indian kerb hint lines
  ctx.fillStyle = '#ece6d6';
  ctx.fillRect(14, 0, 6, 256);
  ctx.fillRect(236, 0, 6, 256);

  // Center dashed line
  ctx.fillStyle = '#e5b23e';
  for (let y = 12; y < 256; y += 64) {
    ctx.fillRect(124, y, 8, 38);
  }

  return makeTex(canvas, 1, 14, anisotropy);
}

// Colorful South Indian Dravidian temple gopuram horizontal sculpted bands
export function createGopuramTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const stripes = ['#d95932', '#e8a838', '#2f7a8c', '#c73a4c', '#e8d7b0', '#3f8a4e'];
  const bandH = 32;
  for (let y = 0; y < 512; y += bandH) {
    ctx.fillStyle = stripes[(y / bandH) % stripes.length];
    ctx.fillRect(0, y, 256, bandH);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    for (let x = 8; x < 256; x += 28) {
      ctx.fillRect(x, y + 6, 16, bandH - 12);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, y + bandH - 4, 256, 4);
  }
  return makeTex(canvas, 2, 1, anisotropy);
}

// Warm tropical beach sand texture
export function createBeachSandTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#dec08c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(182, 142, 86, 0.25)' : 'rgba(248, 232, 198, 0.25)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return makeTex(canvas, 8, 20, anisotropy);
}

// Bay of Bengal sea water texture with soft wave foam lines
export function createOceanTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#186c87';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 24) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 32) {
      ctx.lineTo(x, y + Math.sin((x / 256) * Math.PI * 2) * 5);
    }
    ctx.lineTo(256, y + 6);
    ctx.lineTo(0, y + 6);
    ctx.closePath();
    ctx.fill();
  }
  return makeTex(canvas, 10, 22, anisotropy);
}

// Terracotta & plaster building window facade texture
export function createFacadeTexture(baseHex: string, rows = 4, cols = 4, anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const cw = 256 / cols;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    // subtle floor ledge
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, r * rh, 256, 4);
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = '#2c3d4f';
      ctx.fillRect(c * cw + cw * 0.22, r * rh + rh * 0.24, cw * 0.56, rh * 0.52);
      ctx.strokeStyle = '#efe8db';
      ctx.lineWidth = 3;
      ctx.strokeRect(c * cw + cw * 0.22, r * rh + rh * 0.24, cw * 0.56, rh * 0.52);
    }
  }
  return makeTex(canvas, 1, 1, anisotropy);
}
