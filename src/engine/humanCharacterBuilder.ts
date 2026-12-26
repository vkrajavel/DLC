import * as THREE from 'three';
import {
  CharacterAnimation,
  CharacterProfile,
  FaceShape,
  OutfitCategory,
} from '../types/character';
import { getAgeStage } from '../data/presets';
import {
  createFabricTexture,
  createHairStrandTextures,
  createIrisTexture,
  createSkinTextures,
} from './proceduralTextures';

export interface CharacterRig {
  root: THREE.Group;
  bodyRoot: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftEyelid: THREE.Mesh | null;
  rightEyelid: THREE.Mesh | null;
  mouthGroup: THREE.Group | null;
  caneGroup: THREE.Group | null;
  cradleGroup: THREE.Group | null;
  isNewborn: boolean;
  basePelvisY: number;
  baseSpineY: number;
  ageStageId: string;
  walkSpeed: number;
  runSpeed: number;
  dispose: () => void;
}

function disposeGroupResources(group: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      if (mesh.geometry) geometries.add(mesh.geometry);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (!m) return;
        materials.add(m);
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) textures.add(std.map);
        if (std.bumpMap) textures.add(std.bumpMap);
        if (std.normalMap) textures.add(std.normalMap);
        if (std.roughnessMap) textures.add(std.roughnessMap);
      });
    }
  });

  geometries.forEach((g) => g.dispose());
  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
}

function blendColors(hexA: string, hexB: string, t: number): THREE.Color {
  const a = new THREE.Color(hexA);
  const b = new THREE.Color(hexB);
  return a.lerp(b, THREE.MathUtils.clamp(t, 0, 1));
}

function computeHairColor(profile: CharacterProfile): THREE.Color {
  const greyAmount = profile.hair.autoGreying
    ? THREE.MathUtils.smoothstep(profile.age, 36, 68)
    : profile.hair.manualGrey;
  const silverHex = profile.age >= 64 ? '#dedfe2' : '#aeb3ba';
  return blendColors(profile.hair.color, silverHex, greyAmount * 0.92);
}

function computeWrinkleAmount(profile: CharacterProfile): number {
  if (!profile.skin.autoAging) return profile.skin.manualWrinkles;
  return THREE.MathUtils.smoothstep(profile.age, 26, 69);
}

// High-resolution sculpted anatomical head mesh (note: mesh is rotated -PI/2 around Y,
// so local +X is face front (+Z world) and local +-Z is left/right width (+-X world)!)
function createSculptedHeadGeometry(
  faceShape: FaceShape,
  foreheadHeight: number,
  jawWidth: number,
  age: number,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.118, 64, 48);
  const pos = geo.attributes.position;

  const isChild = age < 13;
  const isSenior = age >= 56;
  const jawScale = 0.78 + jawWidth * 0.34;
  const fHeight = 0.94 + foreheadHeight * 0.14;

  const gauss = (d: number, sigma: number) => Math.exp(-(d * d) / (2 * sigma * sigma));

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i); // front-back in local space (+X = face front)
    let y = pos.getY(i);
    let z = pos.getZ(i); // left-right in local space

    const nx = x / 0.118;
    const ny = y / 0.118;
    const nz = z / 0.118;
    const absZ = Math.abs(nz);

    // Realistic adult cranial proportions
    y *= 1.19;
    x *= 1.07;
    z *= 0.95;

    // Gentle cranial dome fullness at back of skull (local -X)
    if (nx < -0.15 && ny > -0.15 && ny < 0.75) {
      x *= 1.05;
    }

    // Subtle temple narrowing along sides
    if (ny > 0.12 && ny < 0.72 && nx > -0.25 && nx < 0.65) {
      z *= 0.935;
    }

    // Forehead modulation
    if (ny > 0.32) {
      y *= fHeight;
      if (nx > 0.2) {
        x *= 0.98 + foreheadHeight * 0.055;
      }
    }

    // Subtle anatomical facial landmarks on the front (+X)
    if (nx > 0.25) {
      const frontFade = THREE.MathUtils.smoothstep(nx, 0.25, 0.75);

      // Brow ridge prominence just above eyes
      const brow = gauss(ny - 0.38, 0.11) * gauss(absZ - 0.24, 0.28);
      x += brow * 0.0085 * frontFade;

      // Concave orbital eye sockets so eyeballs sit naturally inside the skull
      const socket = gauss(ny - 0.2, 0.115) * gauss(absZ - 0.35, 0.13);
      x -= socket * 0.0155 * frontFade;

      // Zygomatic cheekbones (fuller on kids, sculpted on adults)
      const cheek = gauss(ny + 0.04, 0.15) * gauss(absZ - 0.48, 0.19);
      const cheekMult = isChild ? 1.35 : isSenior ? 0.72 : 1.08;
      x += cheek * 0.0085 * cheekMult * frontFade;
      z += Math.sign(z || 1) * cheek * 0.0055 * cheekMult * frontFade;

      // Natural soft mouth/muzzle fullness around lips
      const muzzle = gauss(ny + 0.36, 0.14) * gauss(absZ, 0.25);
      x += muzzle * 0.0065 * frontFade;

      // Slight hollow beneath cheekbones on lean/older faces
      if (!isChild) {
        const subCheek = gauss(ny + 0.34, 0.16) * gauss(absZ - 0.56, 0.16);
        z -= Math.sign(z || 1) * subCheek * 0.0045 * (isSenior ? 1.35 : 0.85) * frontFade;
      }
    }

    // Jaw & chin tapering per face shape
    if (ny < -0.06) {
      const t = Math.min(1, (-ny - 0.06) / 0.94);
      let shapeWidth = 1.0 - t * 0.32;
      let chinPoint = 1.0;

      switch (faceShape) {
        case 'square':
          shapeWidth = 1.05 - t * 0.18;
          break;
        case 'heart':
          shapeWidth = 1.0 - t * 0.44;
          chinPoint = 1.08;
          break;
        case 'round':
          shapeWidth = 1.06 - t * 0.22;
          break;
        case 'diamond':
          shapeWidth = 0.98 - t * 0.38;
          chinPoint = 1.1;
          break;
        default: // oval
          shapeWidth = 1.0 - t * 0.32;
          break;
      }

      if (isChild) shapeWidth = THREE.MathUtils.lerp(shapeWidth, 1.02, 0.36);
      z *= THREE.MathUtils.lerp(1.0, shapeWidth * jawScale, t);

      // Natural forward chin projection
      if (nx > 0.22 && t > 0.38) {
        const chinSpot = gauss(ny + 0.8, 0.18) * gauss(absZ, 0.24);
        x += chinSpot * 0.015 * chinPoint;
      }
      // Subtle jaw angle (gonion) definition
      if (nx > -0.25 && nx < 0.3 && t > 0.28 && t < 0.72) {
        z *= isSenior ? 1.05 : 1.025;
      }
    }

    // Gently tuck under nape of skull (local -X, low Y)
    if (ny < -0.18 && nx < -0.15) {
      x *= 0.84;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

// Tapered anatomical limb segment using LatheGeometry for natural silhouette
function createLimbGeometry(
  topR: number,
  midR: number,
  botR: number,
  length: number,
  segments = 16,
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = top (y=0), 1 = bottom (y=-length)
    let r: number;
    if (t < 0.45) {
      r = THREE.MathUtils.lerp(topR, midR, Math.sin((t / 0.45) * (Math.PI / 2)));
    } else {
      r = THREE.MathUtils.lerp(midR, botR, (t - 0.45) / 0.55);
    }
    if (i === 0) r *= 0.88;
    if (i === steps) r *= 0.86;
    pts.push(new THREE.Vector2(Math.max(0.004, r), -t * length));
  }
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

function createTorsoGeometry(
  shoulderW: number,
  chestD: number,
  waistW: number,
  waistD: number,
  hipW: number,
  hipD: number,
  height: number,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, height, 24, 14, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const t = (vy + height / 2) / height; // 0 bottom (hip) -> 1 top (shoulder)

    let rx: number;
    let rz: number;
    if (t < 0.42) {
      const k = t / 0.42;
      rx = THREE.MathUtils.lerp(hipW, waistW, k);
      rz = THREE.MathUtils.lerp(hipD, waistD, k);
    } else {
      const k = (t - 0.42) / 0.58;
      const curve = Math.sin(k * (Math.PI / 2));
      rx = THREE.MathUtils.lerp(waistW, shoulderW, curve);
      rz = THREE.MathUtils.lerp(waistD, chestD, curve);
      // Taper slightly near collar
      if (t > 0.92) {
        const cap = (t - 0.92) / 0.08;
        rx *= 1 - cap * 0.25;
        rz *= 1 - cap * 0.22;
      }
    }
    pos.setXYZ(i, vx * rx, vy + height / 2, vz * rz);
  }
  geo.computeVertexNormals();
  return geo;
}

// Build 32 distinct procedural hairstyles mounted on the head group
function buildHairStyle(
  styleId: string,
  hairMat: THREE.Material,
  age: number,
): THREE.Group {
  const g = new THREE.Group();
  if (styleId === 'bald') return g;

  const isReceding = styleId === 'receding' || (age >= 58 && styleId === 'side_part');

  const addCap = (sy = 1.04, sz = 1.06, y = 0.036, z = -0.008, sx = 1.03, phi = Math.PI * 0.56) => {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.123, 24, 18, 0, Math.PI * 2, 0, phi),
      hairMat,
    );
    cap.scale.set(sx, sy, sz);
    cap.position.set(0, y, z);
    cap.castShadow = true;
    g.add(cap);
    return cap;
  };

  const addBlob = (x: number, y: number, z: number, rx: number, ry: number, rz: number, rotX = 0, rotY = 0, rotZ = 0) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 12), hairMat);
    m.scale.set(rx, ry, rz);
    m.position.set(x, y, z);
    m.rotation.set(rotX, rotY, rotZ);
    m.castShadow = true;
    g.add(m);
    return m;
  };

  const addStrand = (pts: THREE.Vector3[], radius: number) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, radius, 8, false), hairMat);
    m.castShadow = true;
    g.add(m);
  };

  // Base hair shell for almost all styles
  if (styleId !== 'buzz' && styleId !== 'receding') {
    addCap(1.06, 1.06, 0.038, -0.008, 1.03, Math.PI * 0.58);
  }

  switch (styleId) {
    case 'buzz':
      addCap(1.01, 1.02, 0.034, -0.006, 1.0, Math.PI * 0.53);
      break;
    case 'fade':
      addCap(1.08, 1.04, 0.056, -0.002, 0.96, Math.PI * 0.42);
      addBlob(0, 0.145, 0.032, 0.095, 0.045, 0.098, -0.15);
      break;
    case 'crew':
      addBlob(0, 0.148, 0.038, 0.098, 0.048, 0.095, -0.18);
      break;
    case 'caesar':
      addBlob(0, 0.142, 0.068, 0.102, 0.032, 0.065, 0.18);
      break;
    case 'side_part':
      addBlob(-0.028, 0.142, 0.048, 0.095, 0.046, 0.095, -0.1, 0.18, 0.12);
      addBlob(0.056, 0.132, 0.03, 0.062, 0.04, 0.088, 0, -0.1, -0.2);
      break;
    case 'slick_back':
      for (let i = -3; i <= 3; i++) {
        addStrand(
          [
            new THREE.Vector3(i * 0.024, 0.13, 0.085),
            new THREE.Vector3(i * 0.028, 0.165, -0.01),
            new THREE.Vector3(i * 0.026, 0.075, -0.125),
          ],
          0.022,
        );
      }
      break;
    case 'spiky':
      for (let i = -2; i <= 2; i++) {
        for (let j = 0; j < 2; j++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.095, 8), hairMat);
          spike.position.set(i * 0.035, 0.168 - j * 0.015, 0.055 - j * 0.058);
          spike.rotation.set(0.35 - j * 0.25, 0, -i * 0.18);
          spike.castShadow = true;
          g.add(spike);
        }
      }
      break;
    case 'pixie':
      addBlob(-0.042, 0.125, 0.065, 0.088, 0.045, 0.078, 0.2, 0.35, 0.25);
      addBlob(-0.098, 0.045, 0.01, 0.034, 0.068, 0.072);
      addBlob(0.098, 0.045, 0.01, 0.034, 0.068, 0.072);
      break;
    case 'receding':
      // Sides & crown horseshoe
      addBlob(-0.1, 0.03, -0.02, 0.035, 0.065, 0.088);
      addBlob(0.1, 0.03, -0.02, 0.035, 0.065, 0.088);
      addBlob(0, 0.04, -0.095, 0.105, 0.072, 0.055);
      break;
    case 'undercut':
      addBlob(0.015, 0.158, 0.04, 0.095, 0.058, 0.118, -0.22, -0.18, -0.08);
      addBlob(-0.055, 0.145, 0.062, 0.065, 0.042, 0.08, 0.1, 0.2, 0.1);
      break;
    case 'pompadour':
      addBlob(0, 0.175, 0.055, 0.095, 0.068, 0.122, -0.28);
      addBlob(0, 0.16, -0.045, 0.098, 0.056, 0.085);
      break;
    case 'quiff':
      addBlob(0.01, 0.168, 0.082, 0.088, 0.055, 0.078, -0.55);
      break;
    case 'curtain':
      addStrand(
        [
          new THREE.Vector3(-0.01, 0.158, 0.055),
          new THREE.Vector3(-0.068, 0.11, 0.102),
          new THREE.Vector3(-0.098, 0.02, 0.075),
        ],
        0.032,
      );
      addStrand(
        [
          new THREE.Vector3(0.01, 0.158, 0.055),
          new THREE.Vector3(0.068, 0.11, 0.102),
          new THREE.Vector3(0.098, 0.02, 0.075),
        ],
        0.032,
      );
      break;
    case 'bob':
      addBlob(-0.106, -0.01, -0.012, 0.042, 0.12, 0.098, 0, 0, 0.06);
      addBlob(0.106, -0.01, -0.012, 0.042, 0.12, 0.098, 0, 0, -0.06);
      addBlob(0, -0.01, -0.1, 0.118, 0.122, 0.052);
      break;
    case 'layered_bob':
      addBlob(-0.11, -0.028, -0.01, 0.046, 0.132, 0.105, 0, 0, 0.09);
      addBlob(0.11, -0.028, -0.01, 0.046, 0.132, 0.105, 0, 0, -0.09);
      addBlob(0, -0.025, -0.106, 0.125, 0.135, 0.056);
      addBlob(-0.04, 0.132, 0.088, 0.078, 0.032, 0.055, 0.25, 0.2);
      break;
    case 'mullet':
      addBlob(0, 0.152, 0.038, 0.095, 0.048, 0.098, -0.15);
      addBlob(0, -0.095, -0.11, 0.105, 0.145, 0.058);
      break;
    case 'top_knot':
      addBlob(0, 0.188, -0.035, 0.052, 0.052, 0.052);
      addBlob(0, 0.148, -0.025, 0.068, 0.03, 0.068);
      break;
    case 'long_straight':
      addBlob(-0.108, -0.09, -0.028, 0.046, 0.21, 0.095, 0.05, 0, 0.05);
      addBlob(0.108, -0.09, -0.028, 0.046, 0.21, 0.095, 0.05, 0, -0.05);
      addBlob(0, -0.11, -0.108, 0.128, 0.22, 0.058);
      break;
    case 'shoulder_layers':
      addBlob(-0.112, -0.055, -0.015, 0.05, 0.165, 0.105, 0.04, 0, 0.08);
      addBlob(0.112, -0.055, -0.015, 0.05, 0.165, 0.105, 0.04, 0, -0.08);
      addBlob(0, -0.068, -0.105, 0.128, 0.175, 0.06);
      break;
    case 'ponytail':
      addStrand(
        [
          new THREE.Vector3(0, 0.12, -0.115),
          new THREE.Vector3(0, 0.05, -0.195),
          new THREE.Vector3(0, -0.12, -0.225),
          new THREE.Vector3(0, -0.24, -0.19),
        ],
        0.042,
      );
      addBlob(0, 0.125, -0.12, 0.036, 0.036, 0.036);
      break;
    case 'low_bun':
      addBlob(0, -0.015, -0.145, 0.068, 0.062, 0.058);
      break;
    case 'high_bun':
      addBlob(0, 0.195, -0.045, 0.072, 0.065, 0.068);
      break;
    case 'twin_braids':
      [-1, 1].forEach((side) => {
        for (let b = 0; b < 5; b++) {
          addBlob(
            side * (0.108 + b * 0.008),
            -0.02 - b * 0.052,
            0.02 - b * 0.005,
            0.032 - b * 0.002,
            0.032,
            0.032,
          );
        }
      });
      break;
    case 'single_braid':
      for (let b = 0; b < 7; b++) {
        addBlob(
          Math.sin(b * 0.5) * 0.008,
          0.01 - b * 0.056,
          -0.132 - b * 0.004,
          0.036 - b * 0.0025,
          0.034,
          0.034,
        );
      }
      break;
    case 'long_waves':
      [-1, 1].forEach((side) => {
        addStrand(
          [
            new THREE.Vector3(side * 0.095, 0.09, -0.01),
            new THREE.Vector3(side * 0.126, -0.02, -0.025),
            new THREE.Vector3(side * 0.105, -0.14, 0.015),
            new THREE.Vector3(side * 0.128, -0.26, -0.02),
          ],
          0.042,
        );
      });
      addBlob(0, -0.095, -0.112, 0.132, 0.21, 0.064);
      break;
    case 'short_curls':
      for (let i = 0; i < 18; i++) {
        const phi = (i / 18) * Math.PI * 2;
        const r = 0.072 + (i % 3) * 0.018;
        addBlob(
          Math.cos(phi) * r,
          0.115 + (i % 2) * 0.042,
          Math.sin(phi) * r * 0.9 - 0.01,
          0.044,
          0.042,
          0.044,
        );
      }
      break;
    case 'curly_top':
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        addBlob(
          Math.cos(a) * 0.065,
          0.165 + (i % 2) * 0.025,
          Math.sin(a) * 0.07 + 0.02,
          0.038,
          0.036,
          0.038,
        );
      }
      break;
    case 'afro':
      addBlob(0, 0.095, -0.015, 0.175, 0.162, 0.168);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        addBlob(Math.cos(a) * 0.13, 0.11 + (i % 3) * 0.03, Math.sin(a) * 0.12 - 0.015, 0.075, 0.07, 0.075);
      }
      break;
    case 'dreads':
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 1.65 - Math.PI * 0.82 + Math.PI / 2;
        const sx = Math.sin(a) * 0.115;
        const sz = Math.cos(a) * -0.112;
        addStrand(
          [
            new THREE.Vector3(sx * 0.85, 0.12, sz * 0.85),
            new THREE.Vector3(sx * 1.08, 0.01, sz * 1.08),
            new THREE.Vector3(sx * 1.12, -0.16, sz * 1.1),
          ],
          0.016,
        );
      }
      break;
    case 'cornrows':
      for (let i = -3; i <= 3; i++) {
        addStrand(
          [
            new THREE.Vector3(i * 0.028, 0.118, 0.072),
            new THREE.Vector3(i * 0.03, 0.162, -0.005),
            new THREE.Vector3(i * 0.028, 0.06, -0.12),
            new THREE.Vector3(i * 0.026, -0.06, -0.132),
          ],
          0.013,
        );
      }
      break;
    case 'long_curls':
      for (let i = 0; i < 8; i++) {
        const side = i < 4 ? -1 : 1;
        const k = i % 4;
        addBlob(
          side * (0.112 + (k % 2) * 0.016),
          0.05 - k * 0.072,
          -0.01 - (k === 3 ? 0.02 : 0),
          0.055,
          0.055,
          0.055,
        );
      }
      addBlob(0, -0.08, -0.115, 0.138, 0.195, 0.075);
      break;
  }

  // Soft hairline recession polish for middle-aged/senior
  if (!isReceding && styleId !== 'bald') {
    // Keep front brow completely clear so face & eyebrows stay expressive
  }
  return g;
}

function buildFacialHair(
  style: CharacterProfile['hair']['facialHair'],
  hairMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  if (style === 'none' || style === 'stubble') return g;

  const addPart = (
    geo: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const m = new THREE.Mesh(geo, hairMat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    g.add(m);
  };

  const addMoustache = (thick = 1.0, curlEnds = false) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.044, -0.052 + (curlEnds ? 0.008 : -0.004), 0.104),
      new THREE.Vector3(-0.022, -0.044, 0.123),
      new THREE.Vector3(0, -0.046, 0.127),
      new THREE.Vector3(0.022, -0.044, 0.123),
      new THREE.Vector3(0.044, -0.052 + (curlEnds ? 0.008 : -0.004), 0.104),
    ]);
    addPart(new THREE.TubeGeometry(curve, 16, 0.009 * thick, 8, false), 0, 0, 0);
  };

  switch (style) {
    case 'classic_moustache':
      addMoustache(1.05, false);
      break;
    case 'handlebar':
      addMoustache(1.1, true);
      break;
    case 'short_beard': {
      const chin = new THREE.SphereGeometry(0.072, 16, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55);
      chin.scale(1.22, 0.85, 0.88);
      addPart(chin, 0, -0.078, 0.055);
      addMoustache(0.85, false);
      break;
    }
    case 'full_beard': {
      const beard = new THREE.SphereGeometry(0.088, 18, 14);
      beard.scale(1.08, 1.05, 0.85);
      addPart(beard, 0, -0.098, 0.055);
      addMoustache(1.15, false);
      break;
    }
    case 'goatee': {
      const chin = new THREE.SphereGeometry(0.036, 12, 10);
      chin.scale(0.95, 1.2, 0.72);
      addPart(chin, 0, -0.108, 0.094);
      break;
    }
    case 'van_dyke': {
      const chin = new THREE.ConeGeometry(0.03, 0.068, 10);
      addPart(chin, 0, -0.118, 0.096, Math.PI, 0, 0);
      addMoustache(0.95, true);
      break;
    }
    case 'anchor': {
      addMoustache(0.85, false);
      const jaw = new THREE.TorusGeometry(0.062, 0.01, 8, 16, Math.PI * 0.75);
      addPart(jaw, 0, -0.088, 0.072, Math.PI * 0.42, 0, Math.PI * 0.625);
      const strip = new THREE.BoxGeometry(0.016, 0.032, 0.018);
      addPart(strip, 0, -0.092, 0.11);
      break;
    }
    case 'mutton_chops': {
      [-1, 1].forEach((side) => {
        const chop = new THREE.SphereGeometry(0.038, 12, 10);
        chop.scale(0.55, 1.5, 0.95);
        addPart(chop, side * 0.088, -0.048, 0.042);
      });
      break;
    }
  }
  return g;
}

// Swaddled Newborn Baby in a warm hospital bassinet/cradle (Age 0–1)
function buildNewbornCharacter(
  profile: CharacterProfile,
  anisotropy: number,
): CharacterRig {
  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const skinTex = createSkinTextures({
    tone: profile.skin.tone,
    wrinkleAmount: 0,
    freckles: 0,
    scar: 'none',
    smoothness: 0.95,
    hasStubble: false,
    anisotropy,
  });

  const skinMat = new THREE.MeshStandardMaterial({
    map: skinTex.map,
    bumpMap: skinTex.bumpMap,
    bumpScale: 0.002,
    roughness: 0.52,
    metalness: 0.02,
  });

  const swaddlePrimary =
    profile.outfit.category === 'traditional_indian' || profile.outfit.category === 'festival'
      ? profile.outfit.primaryColor
      : profile.gender === 'female'
        ? '#e4a7b5'
        : '#9fc0dc';

  const swaddleMat = new THREE.MeshStandardMaterial({
    color: swaddlePrimary,
    roughness: 0.88,
    metalness: 0.0,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#f2ece1',
    roughness: 0.85,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#5a3b26',
    roughness: 0.62,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#c99b3b',
    roughness: 0.3,
    metalness: 0.82,
  });

  // Hospital / home bassinet sitting flush at y=0
  const cradleGroup = new THREE.Group();
  bodyRoot.add(cradleGroup);

  const legPositions: [number, number][] = [
    [-0.24, -0.34],
    [0.24, -0.34],
    [-0.24, 0.34],
    [0.24, 0.34],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.68, 12), woodMat);
    leg.position.set(lx, 0.34, lz);
    leg.castShadow = true;
    cradleGroup.add(leg);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 12), brassMat);
    cap.position.set(lx, 0.02, lz);
    cradleGroup.add(cap);
  });

  // Cross bars
  const crossZ1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.03), woodMat);
  crossZ1.position.set(0, 0.22, -0.34);
  cradleGroup.add(crossZ1);
  const crossZ2 = crossZ1.clone();
  crossZ2.position.z = 0.34;
  cradleGroup.add(crossZ2);
  const crossX1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.68), woodMat);
  crossX1.position.set(-0.24, 0.22, 0);
  cradleGroup.add(crossX1);
  const crossX2 = crossX1.clone();
  crossX2.position.x = 0.24;
  cradleGroup.add(crossX2);

  // Bassinet tub
  const tub = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.78), woodMat);
  tub.position.set(0, 0.76, 0);
  tub.castShadow = true;
  tub.receiveShadow = true;
  cradleGroup.add(tub);

  // Soft mattress
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.7), trimMat);
  mattress.position.set(0, 0.87, 0);
  mattress.receiveShadow = true;
  cradleGroup.add(mattress);

  // Pillow
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.065, 0.2), trimMat);
  pillow.position.set(0, 0.92, -0.2);
  pillow.rotation.x = 0.14;
  cradleGroup.add(pillow);

  // Baby swaddle bundle
  const spine = new THREE.Group();
  spine.position.set(0, 0.95, 0.04);
  cradleGroup.add(spine);

  const bundle = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.24, 10, 18), swaddleMat);
  bundle.rotation.x = Math.PI / 2 - 0.12;
  bundle.scale.set(1.05, 1.0, 0.85);
  bundle.castShadow = true;
  spine.add(bundle);

  // Swaddle fold band
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.022, 10, 20), trimMat);
  band.position.set(0, 0.02, -0.08);
  band.rotation.x = 0.25;
  spine.add(band);

  // Baby head
  const head = new THREE.Group();
  head.position.set(0, 0.06, -0.2);
  spine.add(head);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 20), skinMat);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.scale.set(1.0, 1.04, 1.02);
  headMesh.castShadow = true;
  head.add(headMesh);

  // Tiny cheeks & nose facing slightly upward toward viewer
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), skinMat);
  nose.position.set(0, 0.098, 0.02);
  head.add(nose);

  // Soft closed newborn eyes (lashes lines)
  const lidMat = new THREE.MeshStandardMaterial({ color: '#3b2419', roughness: 0.7 });
  const leftEyelid = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.005, 0.008), lidMat);
  leftEyelid.position.set(-0.036, 0.094, -0.012);
  leftEyelid.rotation.x = -Math.PI / 2.2;
  head.add(leftEyelid);
  const rightEyelid = leftEyelid.clone();
  rightEyelid.position.x = 0.036;
  head.add(rightEyelid);

  // Soft infant tuft of hair
  const hairCol = computeHairColor(profile);
  const hairMat = new THREE.MeshStandardMaterial({ color: hairCol, roughness: 0.78 });
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.103, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), hairMat);
  tuft.position.set(0, 0.005, -0.018);
  tuft.rotation.x = -0.7;
  head.add(tuft);

  const lipMat = new THREE.MeshStandardMaterial({ color: '#be766d', roughness: 0.45 });
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.088, 0.044);
  const lip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), lipMat);
  lip.scale.set(1.25, 0.45, 0.6);
  mouthGroup.add(lip);
  head.add(mouthGroup);

  const dummyGroup = () => new THREE.Group();

  return {
    root,
    bodyRoot,
    pelvis: spine,
    spine,
    chest: spine,
    neck: head,
    head,
    leftShoulder: dummyGroup(),
    leftElbow: dummyGroup(),
    rightShoulder: dummyGroup(),
    rightElbow: dummyGroup(),
    leftHip: dummyGroup(),
    leftKnee: dummyGroup(),
    rightHip: dummyGroup(),
    rightKnee: dummyGroup(),
    leftEyelid,
    rightEyelid,
    mouthGroup,
    caneGroup: null,
    cradleGroup,
    isNewborn: true,
    basePelvisY: 0.95,
    baseSpineY: 0.95,
    ageStageId: 'newborn',
    walkSpeed: 0,
    runSpeed: 0,
    dispose: () => disposeGroupResources(root),
  };
}

export function buildCharacterRig(
  profile: CharacterProfile,
  anisotropy = 4,
): CharacterRig {
  const stage = getAgeStage(profile.age);
  if (stage.id === 'newborn') {
    return buildNewbornCharacter(profile, anisotropy);
  }

  const root = new THREE.Group();
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  const age = profile.age;
  const isMale = profile.gender === 'male';
  const wrinkleAmount = computeWrinkleAmount(profile);
  const hasStubble =
    isMale &&
    age >= 18 &&
    profile.hair.facialHair === 'stubble';

  // Height & proportion curve across ages 2–70
  let stageHeightMeters = 1.72;
  let headScale = 1.0;
  let shoulderMult = 1.0;
  let hipMult = 1.0;
  let seniorStoop = 0;

  if (age <= 5) {
    const t = (age - 2) / 3;
    stageHeightMeters = THREE.MathUtils.lerp(0.92, 1.12, t);
    headScale = THREE.MathUtils.lerp(1.48, 1.32, t);
    shoulderMult = 0.86;
    hipMult = 0.9;
  } else if (age <= 12) {
    const t = (age - 6) / 6;
    stageHeightMeters = THREE.MathUtils.lerp(1.18, 1.48, t);
    headScale = THREE.MathUtils.lerp(1.26, 1.12, t);
    shoulderMult = 0.92;
    hipMult = 0.92;
  } else if (age <= 17) {
    const t = (age - 13) / 4;
    stageHeightMeters = THREE.MathUtils.lerp(1.52, isMale ? 1.72 : 1.62, t);
    headScale = THREE.MathUtils.lerp(1.08, 1.01, t);
  } else if (age <= 25) {
    stageHeightMeters = isMale ? 1.76 : 1.64;
    headScale = 1.0;
  } else if (age <= 55) {
    stageHeightMeters = isMale ? 1.77 : 1.64;
    headScale = 1.0;
    const midAgeGain = THREE.MathUtils.smoothstep(age, 35, 55);
    hipMult += midAgeGain * 0.08;
  } else {
    const t = (age - 56) / 14;
    stageHeightMeters = THREE.MathUtils.lerp(
      isMale ? 1.74 : 1.61,
      isMale ? 1.66 : 1.54,
      t,
    );
    headScale = 1.02;
    seniorStoop = THREE.MathUtils.lerp(0.06, 0.2, t);
  }

  // User body sliders
  const userHeightFactor = 0.92 + profile.body.height * 0.16;
  const totalHeight = stageHeightMeters * userHeightFactor;
  const weightMod = 0.84 + profile.body.weight * 0.36;
  const muscleMod = 0.9 + profile.body.muscularity * 0.24;
  const propMod = 0.9 + profile.body.proportions * 0.22;

  const legLength = totalHeight * (age <= 5 ? 0.38 : age <= 12 ? 0.44 : 0.485);
  const thighLen = legLength * 0.52;
  const shinLen = legLength * 0.48;
  const footH = totalHeight * 0.04;
  const pelvisY = thighLen + shinLen + footH;

  const torsoLen = totalHeight * (age <= 5 ? 0.33 : 0.31);
  const neckLen = totalHeight * 0.055;
  const armLen = totalHeight * 0.36;
  const upperArmLen = armLen * 0.52;
  const forearmLen = armLen * 0.48;

  const shoulderW = (isMale ? 0.205 : 0.175) * shoulderMult * propMod * (0.94 + profile.body.muscularity * 0.16) * (totalHeight / 1.72);
  const hipW = (isMale ? 0.155 : 0.178) * hipMult * weightMod * (totalHeight / 1.72);
  const waistW = (isMale ? 0.138 : 0.125) * weightMod * (totalHeight / 1.72) * (1 + (age > 38 ? 0.12 : 0));
  const chestD = (isMale ? 0.118 : 0.116) * weightMod * muscleMod * (totalHeight / 1.72);
  const waistD = (isMale ? 0.105 : 0.095) * weightMod * (1 + (age > 38 ? 0.15 : 0)) * (totalHeight / 1.72);
  const hipD = (isMale ? 0.11 : 0.12) * weightMod * (totalHeight / 1.72);

  // Materials — high-res PBR skin with subsurface warmth sheen + silky directional hair strands
  const skinTex = createSkinTextures({
    tone: profile.skin.tone,
    wrinkleAmount,
    freckles: profile.skin.freckles,
    scar: profile.skin.scar,
    smoothness: profile.skin.smoothness,
    hasStubble,
    isMale,
    age,
    anisotropy,
  });

  const skinSheenTint = blendColors(profile.skin.tone, '#f29f88', 0.45);
  const skinMat = new THREE.MeshPhysicalMaterial({
    map: skinTex.map,
    bumpMap: skinTex.bumpMap,
    bumpScale: 0.0042 + wrinkleAmount * 0.0075,
    roughnessMap: skinTex.roughnessMap,
    roughness: 0.66 - profile.skin.smoothness * 0.14 + wrinkleAmount * 0.12,
    metalness: 0.0,
    sheen: 0.38,
    sheenRoughness: 0.62,
    sheenColor: skinSheenTint,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
  });

  const skinPlainMat = new THREE.MeshPhysicalMaterial({
    color: profile.skin.tone,
    roughness: 0.56 - profile.skin.smoothness * 0.12 + wrinkleAmount * 0.1,
    metalness: 0.0,
    sheen: 0.32,
    sheenRoughness: 0.68,
    sheenColor: skinSheenTint,
    clearcoat: 0.06,
    clearcoatRoughness: 0.48,
  });

  const hairCol = computeHairColor(profile);
  const hairTex = createHairStrandTextures(hairCol.getStyle(), anisotropy);
  const hairMat = new THREE.MeshPhysicalMaterial({
    map: hairTex.map,
    bumpMap: hairTex.bumpMap,
    bumpScale: 0.008,
    color: '#ffffff',
    roughness: 0.42,
    metalness: 0.06,
    sheen: 0.68,
    sheenRoughness: 0.34,
    sheenColor: blendColors(hairCol.getStyle(), '#f5e8d6', 0.38),
  });

  const fabricTex = createFabricTexture(
    profile.outfit.category,
    profile.outfit.primaryColor,
    profile.outfit.secondaryColor,
    anisotropy,
  );

  const outfitPrimaryMat = new THREE.MeshStandardMaterial({
    map: fabricTex,
    roughness: profile.outfit.category === 'festival' || profile.outfit.category === 'traditional_indian' ? 0.52 : 0.8,
    metalness: profile.outfit.category === 'festival' ? 0.18 : 0.04,
  });

  const outfitSecondaryMat = new THREE.MeshStandardMaterial({
    color: profile.outfit.secondaryColor,
    roughness: 0.72,
    metalness: 0.06,
  });

  const pantsColor = getPantsColor(profile.outfit.category, profile.outfit.primaryColor, profile.outfit.secondaryColor);
  const pantsMat = new THREE.MeshStandardMaterial({
    color: pantsColor,
    roughness: 0.82,
    metalness: 0.04,
  });

  const shoeColor =
    profile.outfit.category === 'sportswear'
      ? '#d8dde5'
      : profile.outfit.category === 'traditional_indian' || profile.outfit.category === 'festival'
        ? '#6f4222'
        : '#1e1f24';
  const shoeMat = new THREE.MeshStandardMaterial({
    color: shoeColor,
    roughness: profile.outfit.category === 'formal' || profile.outfit.category === 'office' ? 0.28 : 0.56,
    metalness: 0.12,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#d9a441',
    roughness: 0.22,
    metalness: 0.9,
  });

  // Hierarchy
  const pelvis = new THREE.Group();
  pelvis.position.set(0, pelvisY, 0);
  bodyRoot.add(pelvis);

  // Pelvis / Hips block
  const pelvisMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 20, 14),
    pantsMat,
  );
  pelvisMesh.scale.set(hipW * 1.02, totalHeight * 0.075, hipD * 1.02);
  pelvisMesh.position.set(0, totalHeight * 0.015, 0);
  pelvisMesh.castShadow = true;
  pelvisMesh.receiveShadow = true;
  pelvis.add(pelvisMesh);

  // Belt for formal/office/school/casual
  if (
    profile.outfit.category !== 'sportswear' &&
    profile.outfit.category !== 'traditional_indian' &&
    profile.outfit.category !== 'festival'
  ) {
    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(waistW * 1.03, hipW * 0.98, totalHeight * 0.022, 22),
      new THREE.MeshStandardMaterial({ color: '#1b1715', roughness: 0.4, metalness: 0.15 }),
    );
    belt.scale.set(1, 1, waistD / waistW);
    belt.position.set(0, totalHeight * 0.055, 0);
    pelvis.add(belt);
    const buckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, totalHeight * 0.02, 0.016),
      goldMat,
    );
    buckle.position.set(0, totalHeight * 0.055, waistD * 1.01);
    pelvis.add(buckle);
  }

  // Spine & Torso
  const spine = new THREE.Group();
  spine.position.set(0, totalHeight * 0.045, 0);
  spine.rotation.x = seniorStoop;
  pelvis.add(spine);

  const chest = new THREE.Group();
  spine.add(chest);

  const torsoGeo = createTorsoGeometry(
    shoulderW,
    chestD,
    waistW,
    waistD,
    hipW * 0.95,
    hipD * 0.95,
    torsoLen,
  );
  const torsoMesh = new THREE.Mesh(torsoGeo, outfitPrimaryMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  chest.add(torsoMesh);

  // Outfit-specific sculptural overlays (collar, tie, kurta skirt, saree drape, blazer lapels)
  addOutfitDetails(chest, pelvis, profile, torsoLen, shoulderW, chestD, hipW, hipD, totalHeight, outfitPrimaryMat, outfitSecondaryMat, goldMat);

  // Neck
  const neck = new THREE.Group();
  neck.position.set(0, torsoLen - 0.01, 0);
  chest.add(neck);

  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052 * (totalHeight / 1.72), 0.062 * (totalHeight / 1.72), neckLen + 0.025, 16),
    skinPlainMat,
  );
  neckMesh.position.set(0, neckLen * 0.5, 0);
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  // Head
  const head = new THREE.Group();
  head.position.set(0, neckLen + 0.11 * headScale, 0.01);
  head.scale.setScalar(headScale);
  head.rotation.x = -seniorStoop * 0.55; // senior keeps eyes forward despite stoop
  neck.add(head);

  const headGeo = createSculptedHeadGeometry(
    profile.face.shape,
    profile.face.foreheadHeight,
    profile.face.jawWidth,
    age,
  );
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  // Rotate so U=0.5 faces +Z directly
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  head.add(headMesh);

  // Multi-part sculpted realistic ears (helix rim + recessed concha + soft earlobe)
  const earScale = 0.78 + profile.face.earSize * 0.42;
  const earInnerMat = new THREE.MeshStandardMaterial({
    color: blendColors(profile.skin.tone, '#5c2c24', 0.38),
    roughness: 0.78,
  });
  [-1, 1].forEach((side) => {
    const earG = new THREE.Group();
    earG.position.set(side * 0.106, 0.006, -0.008);
    earG.rotation.y = side * 0.24;
    earG.scale.setScalar(earScale);

    const outer = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), skinPlainMat);
    outer.scale.set(0.36, 1.24, 0.76);
    outer.castShadow = true;
    earG.add(outer);

    const helix = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0046, 8, 18, Math.PI * 1.4), skinPlainMat);
    helix.rotation.y = Math.PI / 2;
    helix.rotation.z = -0.35;
    helix.position.set(side * 0.004, 0.004, -0.002);
    helix.scale.set(0.82, 1.22, 0.9);
    earG.add(helix);

    const concha = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), earInnerMat);
    concha.scale.set(0.3, 0.85, 0.68);
    concha.position.set(side * 0.006, -0.001, -0.002);
    earG.add(concha);

    const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), skinPlainMat);
    lobe.scale.set(0.42, 0.95, 0.75);
    lobe.position.set(side * 0.001, -0.025, 0.002);
    earG.add(lobe);

    head.add(earG);
  });

  // Seamless sculpted anatomical nose (curved bridge + rounded tip + alae wings + nostrils)
  const noseW = 0.78 + profile.face.noseSize * 0.44;
  const noseB = 0.8 + profile.face.noseBridge * 0.44;
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, 0.002, 0.114);

  const bridgePts = [
    new THREE.Vector3(0, 0.036, -0.004),
    new THREE.Vector3(0, 0.022, 0.007 * noseB),
    new THREE.Vector3(0, 0.006, 0.014 * noseB),
    new THREE.Vector3(0, -0.006, 0.021 * noseB),
  ];
  const bridgeCurve = new THREE.CatmullRomCurve3(bridgePts);
  const bridgeMesh = new THREE.Mesh(
    new THREE.TubeGeometry(bridgeCurve, 14, 0.0095 * noseW, 12, false),
    skinPlainMat,
  );
  bridgeMesh.scale.set(0.95, 1.0, 1.15);
  bridgeMesh.castShadow = true;
  noseGroup.add(bridgeMesh);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.0135 * noseW, 18, 14), skinPlainMat);
  noseTip.position.set(0, -0.008, 0.021 * noseB);
  noseTip.scale.set(1.12, 0.78, 1.04);
  noseTip.castShadow = true;
  noseGroup.add(noseTip);

  const nostrilHoleMat = new THREE.MeshStandardMaterial({ color: '#261310', roughness: 0.92 });
  [-1, 1].forEach((s) => {
    const ala = new THREE.Mesh(new THREE.SphereGeometry(0.0092 * noseW, 12, 10), skinPlainMat);
    ala.position.set(s * 0.0125 * noseW, -0.012, 0.012 * noseB);
    ala.scale.set(0.92, 0.76, 1.15);
    noseGroup.add(ala);

    const hole = new THREE.Mesh(new THREE.SphereGeometry(0.0042 * noseW, 8, 6), nostrilHoleMat);
    hole.position.set(s * 0.0078 * noseW, -0.016, 0.014 * noseB);
    hole.scale.set(1.1, 0.48, 0.95);
    noseGroup.add(hole);
  });
  head.add(noseGroup);

  // Realistic recessed eyes (sclera + detailed iris + glossy cornea dome + eyelashes + tear duct + blinking eyelids)
  const scleraMat = new THREE.MeshPhysicalMaterial({
    color: '#ebe7e1',
    roughness: 0.16,
    clearcoat: 0.65,
    clearcoatRoughness: 0.1,
  });
  const irisTex = createIrisTexture(profile.face.eyeColor, anisotropy);
  const irisMat = new THREE.MeshPhysicalMaterial({
    map: irisTex,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.48,
  });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.14,
    roughness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.5,
  });
  const lashMat = new THREE.MeshStandardMaterial({ color: '#14110f', roughness: 0.72 });
  const ductMat = new THREE.MeshStandardMaterial({ color: '#b56a62', roughness: 0.35 });

  const eyeScaleY =
    profile.face.eyeShape === 'wide'
      ? 1.14
      : profile.face.eyeShape === 'round'
        ? 1.06
        : profile.face.eyeShape === 'hooded'
          ? 0.8
          : profile.face.eyeShape === 'sharp'
            ? 0.85
            : 0.96;

  let leftEyelid: THREE.Mesh | null = null;
  let rightEyelid: THREE.Mesh | null = null;

  [-1, 1].forEach((side) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.039, 0.027, 0.097);
    eyeGroup.scale.set(1.0, eyeScaleY, 1.0);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0175, 22, 18), scleraMat);
    ball.scale.set(1.14, 0.88, 0.82);
    eyeGroup.add(ball);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.0086, 28), irisMat);
    iris.position.set(0, 0, 0.0143);
    eyeGroup.add(iris);

    // Subtle transparent corneal dome for real catchlight reflections
    const cornea = new THREE.Mesh(new THREE.SphereGeometry(0.0096, 16, 12), corneaMat);
    cornea.scale.set(1.0, 1.0, 0.45);
    cornea.position.set(0, 0, 0.0126);
    eyeGroup.add(cornea);

    // Inner pink tear caruncle
    const duct = new THREE.Mesh(new THREE.SphereGeometry(0.0026, 8, 8), ductMat);
    duct.position.set(-side * 0.0155, -0.001, 0.0075);
    eyeGroup.add(duct);

    // Curved dark upper eyelash line
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.015, 0.002, 0.008),
      new THREE.Vector3(0, 0.0095, 0.0148),
      new THREE.Vector3(side * 0.0175, 0.0015, 0.0068),
    ]);
    const upperLash = new THREE.Mesh(
      new THREE.TubeGeometry(lashCurve, 12, isMale ? 0.0013 : 0.0019, 6, false),
      lashMat,
    );
    eyeGroup.add(upperLash);

    // Soft lower lid crease
    const lowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.013, -0.0055, 0.008),
      new THREE.Vector3(0, -0.0088, 0.0135),
      new THREE.Vector3(side * 0.0145, -0.0045, 0.0068),
    ]);
    const lowerLash = new THREE.Mesh(
      new THREE.TubeGeometry(lowerCurve, 10, 0.00075, 5, false),
      lashMat,
    );
    eyeGroup.add(lowerLash);

    // Eyelid (rotates down smoothly to blink)
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.019, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
      skinPlainMat,
    );
    lid.scale.set(1.14, 0.94, 0.88);
    lid.rotation.x = -0.58;
    eyeGroup.add(lid);
    if (side === -1) leftEyelid = lid;
    else rightEyelid = lid;

    head.add(eyeGroup);
  });

  // Tapered multi-strand realistic eyebrows
  const browCol = blendColors(hairCol.getStyle(), '#181412', 0.25);
  const browMat = new THREE.MeshPhysicalMaterial({
    color: browCol,
    roughness: 0.72,
    sheen: 0.35,
    sheenColor: '#d4c8bc',
  });
  const browBaseThick = (0.0042 + profile.face.eyebrowThickness * 0.0044) *
    (profile.face.eyebrowStyle === 'slender' ? 0.72 : profile.face.eyebrowStyle === 'thick' ? 1.28 : 1.0);
  [-1, 1].forEach((side) => {
    const arch =
      profile.face.eyebrowStyle === 'arched'
        ? 0.011
        : profile.face.eyebrowStyle === 'straight'
          ? 0.001
          : 0.006;
    const strandCount = 3;
    for (let s = 0; s < strandCount; s++) {
      const yOff = (s - 1) * browBaseThick * 0.42;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.018, 0.052 + yOff, 0.111),
        new THREE.Vector3(side * 0.039, 0.058 + arch + yOff * 0.85, 0.109),
        new THREE.Vector3(side * 0.062, 0.049 + yOff * 0.4, 0.094),
      ]);
      const brow = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 12, browBaseThick * (s === 1 ? 0.92 : 0.62), 6, false),
        browMat,
      );
      head.add(brow);
    }
  });

  // Sculpted realistic lips with Cupid's bow, soft satin sheen & natural parted mouth line
  const lipTint = blendColors(profile.skin.tone, isMale ? '#9b5850' : '#b2585c', isMale ? 0.36 : 0.56);
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: lipTint,
    roughness: 0.36,
    metalness: 0.0,
    clearcoat: 0.28,
    clearcoatRoughness: 0.34,
    sheen: 0.25,
    sheenColor: '#f5b5ae',
  });
  const mouthSeamMat = new THREE.MeshStandardMaterial({ color: '#2b1312', roughness: 0.85 });
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.047, 0.111);
  const lipScale = 0.8 + profile.face.lipFullness * 0.48;

  // Cupid's bow upper lip curve
  const upperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.025, 0.0, -0.008),
    new THREE.Vector3(-0.01, 0.0046 * lipScale, 0.005),
    new THREE.Vector3(0, 0.0022 * lipScale, 0.0065),
    new THREE.Vector3(0.01, 0.0046 * lipScale, 0.005),
    new THREE.Vector3(0.025, 0.0, -0.008),
  ]);
  const upperLip = new THREE.Mesh(
    new THREE.TubeGeometry(upperCurve, 16, 0.0058 * lipScale, 8, false),
    lipMat,
  );
  upperLip.scale.set(1.0, 0.88, 0.95);
  mouthGroup.add(upperLip);

  // Full lower lip
  const lowerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.023, -0.001, -0.007),
    new THREE.Vector3(-0.009, -0.0068 * lipScale, 0.0055),
    new THREE.Vector3(0, -0.0076 * lipScale, 0.0068),
    new THREE.Vector3(0.009, -0.0068 * lipScale, 0.0055),
    new THREE.Vector3(0.023, -0.001, -0.007),
  ]);
  const lowerLip = new THREE.Mesh(
    new THREE.TubeGeometry(lowerCurve, 16, 0.0066 * lipScale, 8, false),
    lipMat,
  );
  lowerLip.scale.set(1.0, 0.95, 0.95);
  mouthGroup.add(lowerLip);

  // Subtle dark lip parting line
  const seamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.024, -0.001, -0.006),
    new THREE.Vector3(0, -0.0018, 0.0072),
    new THREE.Vector3(0.024, -0.001, -0.006),
  ]);
  mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(seamCurve, 12, 0.0014, 5, false), mouthSeamMat));
  head.add(mouthGroup);

  // Hairstyle (32 styles!)
  const hairGroup = buildHairStyle(profile.hair.styleId, hairMat, age);
  head.add(hairGroup);

  // Facial hair (only for ages 18+ or if male adult/teen)
  if (isMale && age >= 17 && profile.hair.facialHair !== 'none') {
    const fHair = buildFacialHair(profile.hair.facialHair, hairMat);
    head.add(fHair);
  }

  // Arms
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (shoulderW + 0.022), torsoLen - 0.032, 0);
    chest.add(shoulder);

    const upperMat =
      profile.outfit.category === 'sportswear' || profile.outfit.category === 'casual'
        ? outfitPrimaryMat
        : outfitPrimaryMat;

    const deltoid = new THREE.Mesh(
      new THREE.SphereGeometry(0.056 * (totalHeight / 1.72) * muscleMod, 14, 12),
      upperMat,
    );
    deltoid.castShadow = true;
    shoulder.add(deltoid);

    const upperArm = new THREE.Mesh(
      createLimbGeometry(
        0.048 * (totalHeight / 1.72) * muscleMod * weightMod,
        0.045 * (totalHeight / 1.72) * muscleMod,
        0.039 * (totalHeight / 1.72),
        upperArmLen,
      ),
      upperMat,
    );
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -upperArmLen, 0);
    shoulder.add(elbow);

    const shortSleeve =
      profile.outfit.category === 'sportswear' ||
      profile.outfit.category === 'casual' ||
      (profile.outfit.category === 'school_uniform' && age <= 12);

    const forearm = new THREE.Mesh(
      createLimbGeometry(
        0.038 * (totalHeight / 1.72),
        0.034 * (totalHeight / 1.72),
        0.028 * (totalHeight / 1.72),
        forearmLen,
      ),
      shortSleeve ? skinPlainMat : outfitPrimaryMat,
    );
    forearm.castShadow = true;
    elbow.add(forearm);

    // Refined realistic hand (palm + angled thumb + tapered finger cluster)
    const hScale = totalHeight / 1.72;
    const hand = new THREE.Group();
    hand.position.set(0, -forearmLen - 0.012 * hScale, 0.004);

    const palm = new THREE.Mesh(
      new THREE.SphereGeometry(0.03 * hScale, 14, 12),
      skinPlainMat,
    );
    palm.scale.set(0.76, 1.05, 0.42);
    palm.position.set(0, -0.018 * hScale, 0);
    palm.castShadow = true;
    hand.add(palm);

    // Subtle thumb angled inward
    const thumb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0075 * hScale, 0.028 * hScale, 6, 8),
      skinPlainMat,
    );
    thumb.position.set(-side * 0.02 * hScale, -0.022 * hScale, 0.012 * hScale);
    thumb.rotation.set(0.32, 0, side * 0.48);
    hand.add(thumb);

    // 4 tapered natural fingers
    for (let f = 0; f < 4; f++) {
      const fx = (f - 1.5) * 0.01 * hScale;
      const fLen = (f === 1 || f === 2 ? 0.036 : f === 0 ? 0.03 : 0.026) * hScale;
      const finger = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.0055 * hScale, fLen, 5, 8),
        skinPlainMat,
      );
      finger.position.set(fx, -0.052 * hScale - (f === 1 || f === 2 ? 0.004 * hScale : 0), 0.003 * hScale);
      finger.rotation.x = 0.08;
      hand.add(finger);
    }

    elbow.add(hand);

    return { shoulder, elbow, hand };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * (hipW * 0.56), 0, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(
      createLimbGeometry(
        0.072 * (totalHeight / 1.72) * weightMod,
        0.064 * (totalHeight / 1.72) * weightMod,
        0.052 * (totalHeight / 1.72),
        thighLen,
      ),
      pantsMat,
    );
    thigh.castShadow = true;
    thigh.receiveShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -thighLen, 0);
    hip.add(knee);

    const showShinSkin =
      profile.outfit.category === 'sportswear' ||
      (profile.outfit.category === 'school_uniform' && age <= 12);

    const shin = new THREE.Mesh(
      createLimbGeometry(
        0.05 * (totalHeight / 1.72),
        0.048 * (totalHeight / 1.72) * muscleMod,
        0.034 * (totalHeight / 1.72),
        shinLen,
      ),
      showShinSkin ? skinPlainMat : pantsMat,
    );
    shin.castShadow = true;
    shin.receiveShadow = true;
    knee.add(shin);

    // Grounded shoe sitting strictly flush at y = -shinLen - footH
    const shoe = new THREE.Group();
    shoe.position.set(0, -shinLen, 0);
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.088 * (totalHeight / 1.72), footH * 0.45, 0.21 * (totalHeight / 1.72)),
      new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.9 }),
    );
    sole.position.set(0, -footH + footH * 0.225, 0.04 * (totalHeight / 1.72));
    sole.castShadow = true;
    shoe.add(sole);

    const upper = new THREE.Mesh(
      new THREE.SphereGeometry(0.056 * (totalHeight / 1.72), 14, 10),
      shoeMat,
    );
    upper.scale.set(0.84, 0.56, 1.85);
    upper.position.set(0, -footH * 0.45, 0.042 * (totalHeight / 1.72));
    upper.castShadow = true;
    shoe.add(upper);

    knee.add(shoe);
    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Accessories
  let caneGroup: THREE.Group | null = null;
  if (profile.outfit.accessory !== 'none') {
    caneGroup = addAccessory(
      profile.outfit.accessory,
      head,
      chest,
      leftArm.elbow,
      rightArm.elbow,
      bodyRoot,
      forearmLen,
      torsoLen,
      totalHeight,
      goldMat,
    );
  }
  // Automatically show cane for seniors 62+ when holding 'none' only if user hasn't picked another accessory?
  // Better: respect explicit accessory choice so every button works cleanly, OR include cane in right hand if walking_cane picked.

  return {
    root,
    bodyRoot,
    pelvis,
    spine,
    chest,
    neck,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftEyelid,
    rightEyelid,
    mouthGroup,
    caneGroup,
    cradleGroup: null,
    isNewborn: false,
    basePelvisY: pelvisY,
    baseSpineY: totalHeight * 0.045,
    ageStageId: stage.id,
    walkSpeed: stage.walkSpeed,
    runSpeed: stage.runSpeed,
    dispose: () => disposeGroupResources(root),
  };
}

function getPantsColor(category: OutfitCategory, primary: string, secondary: string): string {
  switch (category) {
    case 'traditional_indian':
    case 'festival':
      return secondary;
    case 'school_uniform':
      return '#222b3a';
    case 'office':
    case 'formal':
      return '#1a1e26';
    case 'sportswear':
      return '#1d222b';
    case 'college':
      return '#2c3d52';
    default:
      return primary === '#262b34' ? '#364559' : '#252f3d';
  }
}

function addOutfitDetails(
  chest: THREE.Group,
  pelvis: THREE.Group,
  profile: CharacterProfile,
  torsoLen: number,
  shoulderW: number,
  chestD: number,
  hipW: number,
  hipD: number,
  totalHeight: number,
  primaryMat: THREE.Material,
  secondaryMat: THREE.Material,
  goldMat: THREE.Material,
) {
  const cat = profile.outfit.category;
  const s = totalHeight / 1.72;

  if (cat === 'formal' || cat === 'office' || cat === 'school_uniform') {
    // Crisp shirt V-front & tie
    const shirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068 * s, 0.048 * s, torsoLen * 0.42, 12),
      new THREE.MeshStandardMaterial({ color: '#ece9e2', roughness: 0.72 }),
    );
    shirt.scale.set(1.0, 1.0, 0.55);
    shirt.position.set(0, torsoLen * 0.82, chestD * 0.78);
    chest.add(shirt);

    const tie = new THREE.Mesh(
      new THREE.BoxGeometry(0.032 * s, torsoLen * 0.46, 0.018 * s),
      cat === 'school_uniform'
        ? new THREE.MeshStandardMaterial({ color: '#8f2228', roughness: 0.65 })
        : secondaryMat,
    );
    tie.position.set(0, torsoLen * 0.7, chestD * 1.04);
    chest.add(tie);

    // Blazer lapels
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(
        new THREE.BoxGeometry(0.042 * s, torsoLen * 0.45, 0.02 * s),
        primaryMat,
      );
      lapel.position.set(side * 0.055 * s, torsoLen * 0.78, chestD * 0.96);
      lapel.rotation.z = side * 0.24;
      chest.add(lapel);
    });
  }

  if (cat === 'traditional_indian' || cat === 'festival') {
    // Nehru / Mandarin collar
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.064 * s, 0.016 * s, 8, 20),
      cat === 'festival' ? goldMat : secondaryMat,
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, torsoLen - 0.004, 0.005);
    chest.add(collar);

    // Long Kurta / Saree lower drape
    const drapeH = profile.gender === 'female' ? totalHeight * 0.42 : totalHeight * 0.22;
    const drape = new THREE.Mesh(
      new THREE.CylinderGeometry(hipW * 1.04, hipW * 1.24, drapeH, 22, 1, true),
      primaryMat,
    );
    drape.scale.set(1, 1, hipD / hipW);
    drape.position.set(0, -drapeH * 0.34, 0);
    drape.material = (primaryMat as THREE.MeshStandardMaterial).clone();
    drape.material.side = THREE.DoubleSide;
    drape.castShadow = true;
    pelvis.add(drape);

    // Embroidered dupatta / saree pallu diagonal sash for female or festival shawl
    if (profile.gender === 'female' || cat === 'festival') {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-shoulderW * 0.72, torsoLen - 0.02, 0.04),
        new THREE.Vector3(0, torsoLen * 0.56, chestD * 1.1),
        new THREE.Vector3(hipW * 0.9, 0.02, 0.05),
      ]);
      const sash = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 16, 0.036 * s, 8, false),
        secondaryMat,
      );
      sash.scale.set(1, 1, 0.45);
      sash.castShadow = true;
      chest.add(sash);
    }

    // Center gold buttons
    for (let i = 0; i < 4; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.009 * s, 8, 8), goldMat);
      btn.position.set(0, torsoLen * (0.88 - i * 0.12), chestD * 1.02);
      chest.add(btn);
    }
  }

  if (cat === 'college') {
    // Hoodie hood around neck
    const hood = new THREE.Mesh(
      new THREE.TorusGeometry(0.082 * s, 0.032 * s, 10, 18, Math.PI * 1.35),
      secondaryMat,
    );
    hood.rotation.set(Math.PI / 2 - 0.3, 0, Math.PI * 0.82);
    hood.position.set(0, torsoLen - 0.02, -0.025);
    chest.add(hood);
  }
}

function addAccessory(
  accessory: CharacterProfile['outfit']['accessory'],
  head: THREE.Group,
  chest: THREE.Group,
  leftElbow: THREE.Group,
  rightElbow: THREE.Group,
  bodyRoot: THREE.Group,
  forearmLen: number,
  torsoLen: number,
  totalHeight: number,
  goldMat: THREE.Material,
): THREE.Group | null {
  const s = totalHeight / 1.72;

  switch (accessory) {
    case 'glasses':
    case 'sunglasses': {
      // Ultra-fine metallic wire-frame glasses with temple arms over ears (matches realistic reference!)
      const frameMat = new THREE.MeshStandardMaterial({
        color: accessory === 'glasses' ? '#24272d' : '#16181c',
        roughness: 0.22,
        metalness: 0.88,
      });
      const glassMat =
        accessory === 'sunglasses'
          ? new THREE.MeshPhysicalMaterial({
              color: '#0e1116',
              roughness: 0.06,
              metalness: 0.88,
              clearcoat: 1.0,
            })
          : new THREE.MeshPhysicalMaterial({
              color: '#dce9f4',
              transparent: true,
              opacity: 0.16,
              roughness: 0.02,
              metalness: 0.05,
              clearcoat: 1.0,
              ior: 1.5,
            });
      const gg = new THREE.Group();
      gg.position.set(0, 0.026, 0.125);
      [-1, 1].forEach((side) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0019, 10, 28), frameMat);
        rim.position.set(side * 0.039, 0, 0);
        rim.scale.set(1.08, 0.86, 1);
        gg.add(rim);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.023, 24), glassMat);
        lens.position.set(side * 0.039, 0, 0.001);
        lens.scale.set(1.06, 0.84, 1);
        gg.add(lens);

        // Delicate temple arm curving back over ear
        const armCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.065, 0.004, -0.001),
          new THREE.Vector3(side * 0.098, 0.005, -0.058),
          new THREE.Vector3(side * 0.106, -0.002, -0.122),
          new THREE.Vector3(side * 0.105, -0.022, -0.145),
        ]);
        gg.add(new THREE.Mesh(new THREE.TubeGeometry(armCurve, 14, 0.0016, 6, false), frameMat));

        // Tiny nose pad stem
        const pad = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 6, 6), frameMat);
        pad.position.set(side * 0.012, -0.004, -0.006);
        gg.add(pad);
      });
      // Arched wire nose bridge
      const bridgeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.014, 0.003, 0),
        new THREE.Vector3(0, 0.0065, 0.003),
        new THREE.Vector3(0.014, 0.003, 0),
      ]);
      gg.add(new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 8, 0.0017, 6, false), frameMat));
      head.add(gg);
      break;
    }
    case 'watch': {
      const watch = new THREE.Mesh(
        new THREE.TorusGeometry(0.032 * s, 0.007 * s, 8, 16),
        goldMat,
      );
      watch.rotation.x = Math.PI / 2;
      watch.position.set(0, -forearmLen + 0.025 * s, 0);
      leftElbow.add(watch);
      break;
    }
    case 'gold_chain': {
      const chain = new THREE.Mesh(
        new THREE.TorusGeometry(0.072 * s, 0.006 * s, 8, 24),
        goldMat,
      );
      chain.rotation.x = Math.PI / 2 + 0.42;
      chain.position.set(0, torsoLen - 0.02, 0.032 * s);
      chest.add(chain);
      break;
    }
    case 'bindi_tilak': {
      const bindi = new THREE.Mesh(
        new THREE.CircleGeometry(0.009, 16),
        new THREE.MeshStandardMaterial({ color: '#b52222', roughness: 0.45 }),
      );
      bindi.position.set(0, 0.068, 0.122);
      head.add(bindi);
      break;
    }
    case 'earrings': {
      [-1, 1].forEach((side) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.003, 8, 14), goldMat);
        ring.position.set(side * 0.117, -0.022, -0.006);
        ring.rotation.y = Math.PI / 2;
        head.add(ring);
      });
      break;
    }
    case 'cap': {
      const capMat = new THREE.MeshStandardMaterial({ color: '#1f2836', roughness: 0.78 });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.128, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
        capMat,
      );
      dome.position.set(0, 0.042, -0.005);
      dome.scale.set(1.02, 0.96, 1.04);
      head.add(dome);
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.098, 0.102, 0.01, 18, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
        capMat,
      );
      brim.position.set(0, 0.048, 0.075);
      brim.scale.set(1.0, 1, 1.25);
      head.add(brim);
      break;
    }
    case 'scarf': {
      const scarfMat = new THREE.MeshStandardMaterial({ color: '#9e3535', roughness: 0.9 });
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.082 * s, 0.026 * s, 10, 22), scarfMat);
      wrap.rotation.x = Math.PI / 2;
      wrap.position.set(0, torsoLen + 0.005, 0.008);
      chest.add(wrap);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.052 * s, 0.24 * s, 0.02 * s), scarfMat);
      tail.position.set(0.045 * s, torsoLen - 0.11 * s, 0.12 * s);
      tail.rotation.z = -0.1;
      chest.add(tail);
      break;
    }
    case 'walking_cane': {
      const caneGroup = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: '#4f311d', roughness: 0.48 });
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.009, 0.86 * s, 10),
        woodMat,
      );
      shaft.position.set(0.32 * s, 0.43 * s, 0.14 * s);
      shaft.castShadow = true;
      caneGroup.add(shaft);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.042 * s, 0.012, 8, 14, Math.PI), goldMat);
      handle.position.set(0.32 * s, 0.86 * s, 0.1 * s);
      handle.rotation.y = Math.PI / 2;
      caneGroup.add(handle);
      bodyRoot.add(caneGroup);
      // Slight right arm reach to cane
      rightElbow.rotation.x = -0.45;
      return caneGroup;
    }
  }
  return null;
}

// Smooth procedural skeletal animations adapted to every age stage
export function updateCharacterAnimation(
  rig: CharacterRig,
  anim: CharacterAnimation,
  elapsed: number,
) {
  if (rig.isNewborn) {
    // Gentle newborn breathing & head nestle inside bassinet
    const breath = Math.sin(elapsed * 2.1);
    rig.spine.position.y = rig.basePelvisY + breath * 0.004;
    if (anim === 'cry') {
      rig.head.rotation.z = Math.sin(elapsed * 10) * 0.08;
      rig.head.rotation.x = -0.06;
      if (rig.mouthGroup) rig.mouthGroup.scale.set(1.2, 2.0, 1.0);
    } else if (anim === 'laugh') {
      rig.head.rotation.z = Math.sin(elapsed * 4.5) * 0.06;
      if (rig.mouthGroup) rig.mouthGroup.scale.set(1.3, 1.35, 1.0);
    } else {
      rig.head.rotation.z = Math.sin(elapsed * 0.8) * 0.04;
      rig.head.rotation.x = 0;
      if (rig.mouthGroup) rig.mouthGroup.scale.set(1, 1, 1);
    }
    return;
  }

  // Natural automatic blink every ~3.8 seconds
  const blinkCycle = elapsed % 3.8;
  const isBlinking = blinkCycle > 3.62;
  const targetLidX =
    anim === 'cry'
      ? -0.08
      : anim === 'laugh'
        ? -0.22
        : isBlinking
          ? -0.02
          : -0.58;
  if (rig.leftEyelid) rig.leftEyelid.rotation.x = targetLidX;
  if (rig.rightEyelid) rig.rightEyelid.rotation.x = targetLidX;

  // Reset base pose defaults
  rig.pelvis.position.y = rig.basePelvisY;
  rig.pelvis.position.z = 0;
  rig.spine.rotation.set(rig.ageStageId === 'senior' ? 0.14 : 0, 0, 0);
  rig.head.rotation.set(rig.ageStageId === 'senior' ? -0.08 : 0, 0, 0);
  rig.leftShoulder.rotation.set(0, 0, 0.09);
  rig.rightShoulder.rotation.set(0, 0, -0.09);
  rig.leftElbow.rotation.set(-0.08, 0, 0);
  rig.rightElbow.rotation.set(-0.08, 0, 0);
  rig.leftHip.rotation.set(0, 0, 0);
  rig.rightHip.rotation.set(0, 0, 0);
  rig.leftKnee.rotation.set(0, 0, 0);
  rig.rightKnee.rotation.set(0, 0, 0);
  if (rig.mouthGroup) rig.mouthGroup.scale.set(1, 1, 1);

  switch (anim) {
    case 'idle': {
      const b = Math.sin(elapsed * 1.9);
      rig.spine.position.y = rig.baseSpineY + b * 0.004;
      rig.leftShoulder.rotation.z = 0.1 + b * 0.02;
      rig.rightShoulder.rotation.z = -0.1 - b * 0.02;
      rig.head.rotation.y = Math.sin(elapsed * 0.6) * 0.09;
      rig.head.rotation.x += Math.sin(elapsed * 0.9) * 0.025;
      break;
    }
    case 'stand': {
      rig.leftShoulder.rotation.z = 0.06;
      rig.rightShoulder.rotation.z = -0.06;
      break;
    }
    case 'walk': {
      const speed = Math.max(0.55, rig.walkSpeed) * 4.4;
      const p = elapsed * speed;
      const stride = rig.ageStageId === 'senior' ? 0.34 : 0.52;
      rig.leftHip.rotation.x = Math.sin(p) * stride;
      rig.rightHip.rotation.x = -Math.sin(p) * stride;
      rig.leftKnee.rotation.x = Math.max(0, -Math.cos(p)) * 0.55;
      rig.rightKnee.rotation.x = Math.max(0, Math.cos(p)) * 0.55;
      rig.leftShoulder.rotation.x = -Math.sin(p) * 0.42;
      rig.rightShoulder.rotation.x = Math.sin(p) * 0.42;
      rig.leftElbow.rotation.x = -0.25 - Math.max(0, Math.sin(p)) * 0.2;
      rig.rightElbow.rotation.x = -0.25 - Math.max(0, -Math.sin(p)) * 0.2;
      rig.pelvis.position.y = rig.basePelvisY + Math.abs(Math.sin(p)) * 0.032;
      rig.spine.rotation.y = Math.sin(p) * 0.08;
      break;
    }
    case 'run': {
      const speed = Math.max(0.8, rig.runSpeed) * 7.2;
      const p = elapsed * speed;
      const stride = rig.ageStageId === 'senior' ? 0.55 : 0.85;
      rig.spine.rotation.x += 0.22;
      rig.leftHip.rotation.x = Math.sin(p) * stride;
      rig.rightHip.rotation.x = -Math.sin(p) * stride;
      rig.leftKnee.rotation.x = Math.max(0, -Math.cos(p)) * 1.1;
      rig.rightKnee.rotation.x = Math.max(0, Math.cos(p)) * 1.1;
      rig.leftShoulder.rotation.x = -Math.sin(p) * 0.88;
      rig.rightShoulder.rotation.x = Math.sin(p) * 0.88;
      rig.leftElbow.rotation.x = -1.15;
      rig.rightElbow.rotation.x = -1.15;
      rig.pelvis.position.y = rig.basePelvisY + Math.abs(Math.sin(p)) * 0.068;
      rig.spine.rotation.y = Math.sin(p) * 0.14;
      break;
    }
    case 'sit': {
      rig.pelvis.position.y = rig.basePelvisY * 0.56;
      rig.leftHip.rotation.x = -1.48;
      rig.rightHip.rotation.x = -1.48;
      rig.leftKnee.rotation.x = 1.48;
      rig.rightKnee.rotation.x = 1.48;
      rig.leftShoulder.rotation.x = -0.35;
      rig.rightShoulder.rotation.x = -0.35;
      rig.leftElbow.rotation.x = -0.58;
      rig.rightElbow.rotation.x = -0.58;
      rig.head.rotation.y = Math.sin(elapsed * 0.7) * 0.08;
      break;
    }
    case 'talk': {
      rig.rightShoulder.rotation.x = -0.45 + Math.sin(elapsed * 4.2) * 0.18;
      rig.rightShoulder.rotation.z = -0.22;
      rig.rightElbow.rotation.x = -0.85 + Math.cos(elapsed * 3.8) * 0.25;
      rig.leftShoulder.rotation.x = -0.25 + Math.cos(elapsed * 3.2) * 0.12;
      rig.leftElbow.rotation.x = -0.6;
      rig.head.rotation.x += Math.sin(elapsed * 5.0) * 0.07;
      rig.head.rotation.y = Math.sin(elapsed * 2.1) * 0.12;
      if (rig.mouthGroup) {
        const talkOpen = 0.9 + Math.abs(Math.sin(elapsed * 9.5)) * 1.1;
        rig.mouthGroup.scale.set(1.05, talkOpen, 1);
      }
      break;
    }
    case 'laugh': {
      const l = Math.sin(elapsed * 11);
      rig.spine.rotation.x += -0.1 + l * 0.07;
      rig.head.rotation.x += -0.18 + l * 0.08;
      rig.leftShoulder.rotation.x = -0.42;
      rig.rightShoulder.rotation.x = -0.42;
      rig.leftElbow.rotation.x = -1.05 + l * 0.12;
      rig.rightElbow.rotation.x = -1.05 + l * 0.12;
      rig.pelvis.position.y = rig.basePelvisY + Math.abs(l) * 0.015;
      if (rig.mouthGroup) rig.mouthGroup.scale.set(1.38, 1.55 + Math.abs(l) * 0.35, 1);
      break;
    }
    case 'cry': {
      const sob = Math.sin(elapsed * 7.5);
      rig.spine.rotation.x += 0.18 + Math.abs(sob) * 0.04;
      rig.head.rotation.x += 0.22;
      rig.leftShoulder.rotation.x = -1.02;
      rig.rightShoulder.rotation.x = -1.02;
      rig.leftShoulder.rotation.z = -0.12;
      rig.rightShoulder.rotation.z = 0.12;
      rig.leftElbow.rotation.x = -1.25 + sob * 0.08;
      rig.rightElbow.rotation.x = -1.25 + sob * 0.08;
      if (rig.mouthGroup) rig.mouthGroup.scale.set(1.15, 1.65, 1);
      break;
    }
    case 'jump': {
      const cyc = (elapsed * 1.4) % 1;
      let air = 0;
      let crouch = 0;
      if (cyc < 0.2) {
        crouch = Math.sin((cyc / 0.2) * Math.PI);
      } else if (cyc < 0.78) {
        const jt = (cyc - 0.2) / 0.58;
        air = Math.sin(jt * Math.PI);
      } else {
        crouch = Math.sin(((cyc - 0.78) / 0.22) * Math.PI) * 0.65;
      }
      rig.pelvis.position.y = rig.basePelvisY + air * 0.52 - crouch * 0.16;
      rig.leftHip.rotation.x = -crouch * 0.6 - air * 0.35;
      rig.rightHip.rotation.x = -crouch * 0.6 - air * 0.35;
      rig.leftKnee.rotation.x = crouch * 1.15 + air * 0.55;
      rig.rightKnee.rotation.x = crouch * 1.15 + air * 0.55;
      rig.leftShoulder.rotation.x = -air * 1.4 + crouch * 0.45;
      rig.rightShoulder.rotation.x = -air * 1.4 + crouch * 0.45;
      rig.leftElbow.rotation.x = -0.3;
      rig.rightElbow.rotation.x = -0.3;
      break;
    }
    case 'crouch': {
      const sway = Math.sin(elapsed * 2.2) * 0.015;
      rig.pelvis.position.y = rig.basePelvisY * 0.68 + sway;
      rig.spine.rotation.x += 0.34;
      rig.head.rotation.x -= 0.24;
      rig.leftHip.rotation.x = -0.95;
      rig.rightHip.rotation.x = -0.95;
      rig.leftKnee.rotation.x = 1.18;
      rig.rightKnee.rotation.x = 1.18;
      rig.leftShoulder.rotation.x = -0.45;
      rig.rightShoulder.rotation.x = -0.45;
      rig.leftElbow.rotation.x = -0.82;
      rig.rightElbow.rotation.x = -0.82;
      break;
    }
    case 'attack': {
      const strike = Math.sin(Math.min(1, (elapsed * 4.5) % 1) * Math.PI);
      rig.spine.rotation.y = -0.52 * strike;
      rig.spine.rotation.x += 0.2 * strike;
      rig.rightShoulder.rotation.x = -1.65 * strike - 0.25;
      rig.rightShoulder.rotation.z = -0.18;
      rig.rightElbow.rotation.x = -0.15 - (1 - strike) * 0.9;
      rig.leftShoulder.rotation.x = -0.55;
      rig.leftElbow.rotation.x = -1.25;
      rig.leftHip.rotation.x = -0.25 * strike;
      rig.rightHip.rotation.x = 0.28 * strike;
      rig.leftKnee.rotation.x = 0.28 * strike;
      rig.pelvis.position.y = rig.basePelvisY - 0.04 * strike;
      break;
    }
  }
}
