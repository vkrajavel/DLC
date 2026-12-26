import * as THREE from 'three';
import {
  CITY_HALF_SIZE,
  CITY_LANDMARKS,
  CityLandmark,
  OCEAN_START_X,
  ROAD_CENTERS,
} from '../data/cityLayout';
import {
  createBeachSandTexture,
  createFacadeTexture,
  createGopuramTexture,
  createIndianRoadTexture,
  createOceanTexture,
  createTamilSignTexture,
} from './indianCityTextures';

export interface CityController {
  root: THREE.Group;
  update: (elapsed: number, delta: number, playerX: number, playerZ: number) => {
    activeTiles: number;
    nearestLandmark: CityLandmark | null;
  };
  dispose: () => void;
}

interface TrafficAgent {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  dir: 1 | -1;
  laneCoord: number; // fixed road coordinate including left-hand offset
  pos: number; // moving coordinate along axis
  speed: number;
}

function disposeCityObj(obj: THREE.Object3D) {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  const texs = new Set<THREE.Texture>();
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      const m = c as THREE.Mesh;
      if (m.geometry) geos.add(m.geometry);
      const list = Array.isArray(m.material) ? m.material : [m.material];
      list.forEach((mat) => {
        if (!mat) return;
        mats.add(mat);
        const s = mat as THREE.MeshStandardMaterial;
        if (s.map) texs.add(s.map);
      });
    }
  });
  geos.forEach((g) => g.dispose());
  texs.forEach((t) => t.dispose());
  mats.forEach((m) => m.dispose());
}

// Reusable composite Indian Auto-Rickshaw (yellow canopy + green body)
export function createAutoRickshaw(): THREE.Group {
  const g = new THREE.Group();
  const greenMat = new THREE.MeshStandardMaterial({ color: '#1b6e42', roughness: 0.42, metalness: 0.25 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: '#f0b929', roughness: 0.48, metalness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1d2026', roughness: 0.78 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#1e2f42', roughness: 0.1, metalness: 0.65 });

  // Lower chassis
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 2.38), greenMat);
  base.position.set(0, 0.54, 0);
  base.castShadow = true;
  g.add(base);

  // Yellow upper passenger cabin + canopy
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.72, 1.55), yellowMat);
  hood.position.set(0, 1.18, 0.25);
  hood.castShadow = true;
  g.add(hood);

  // Roof arch
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 1.98), yellowMat);
  roof.position.set(0, 1.58, 0.04);
  g.add(roof);

  // Windshield
  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.48, 0.06), glassMat);
  shield.position.set(0, 1.18, -0.82);
  shield.rotation.x = 0.22;
  g.add(shield);

  // Headlight (front is -Z)
  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10),
    new THREE.MeshBasicMaterial({ color: '#fff3c4' }),
  );
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, 0.62, -1.2);
  g.add(lamp);

  // 3 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  [
    [0, -0.95],
    [-0.68, 0.78],
    [0.68, 0.78],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(wx, 0.24, wz);
    g.add(w);
  });

  return g;
}

// Composite South Indian town sedan / hatchback
export function createIndianCar(colorHex = '#b3332c'): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.26,
    metalness: 0.58,
    clearcoat: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#1b2838', roughness: 0.08, metalness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#17191d', roughness: 0.85 });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.58, 3.85), bodyMat);
  chassis.position.set(0, 0.58, 0);
  chassis.castShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.56, 2.02), bodyMat);
  cabin.position.set(0, 1.12, 0.12);
  cabin.castShadow = true;
  g.add(cabin);

  const winFront = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.4, 0.08), glassMat);
  winFront.position.set(0, 1.12, -0.88);
  winFront.rotation.x = 0.25;
  g.add(winFront);

  const headLightMat = new THREE.MeshBasicMaterial({ color: '#fff3cf' });
  [-0.58, 0.58].forEach((hx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headLightMat);
    hl.position.set(hx, 0.64, -1.94);
    g.add(hl);
  });

  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wGeo.rotateZ(Math.PI / 2);
  [
    [-0.86, -1.18],
    [0.86, -1.18],
    [-0.86, 1.18],
    [0.86, 1.18],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wGeo, darkMat);
    w.position.set(wx, 0.32, wz);
    g.add(w);
  });

  return g;
}

// South Indian Town Bus (inspired by Tamil Nadu TNSTC green/white livery)
function createTownBus(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#1f6a48', roughness: 0.45, metalness: 0.2 });
  const creamMat = new THREE.MeshStandardMaterial({ color: '#ece7d5', roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1d2d3c', roughness: 0.15, metalness: 0.6 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.85 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.4, 8.2), bodyMat);
  lower.position.set(0, 1.15, 0);
  lower.castShadow = true;
  g.add(lower);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(2.32, 1.25, 8.15), creamMat);
  upper.position.set(0, 2.45, 0);
  upper.castShadow = true;
  g.add(upper);

  const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.72, 7.2), glassMat);
  winBand.position.set(0, 2.42, 0.1);
  g.add(winBand);

  const wGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.28, 12);
  wGeo.rotateZ(Math.PI / 2);
  [
    [-1.18, -2.5],
    [1.18, -2.5],
    [-1.18, 2.5],
    [1.18, 2.5],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wGeo, darkMat);
    w.position.set(wx, 0.46, wz);
    g.add(w);
  });

  return g;
}

// Iconic curved coconut palm tree
function createCoconutTree(height = 9.5): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#705136', roughness: 0.92 });
  const frondMat = new THREE.MeshStandardMaterial({
    color: '#2e6b36',
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.45, height * 0.4, 0.2),
    new THREE.Vector3(0.9, height * 0.78, 0.05),
    new THREE.Vector3(1.1, height, 0),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.24, 6, false), trunkMat);
  trunk.castShadow = true;
  g.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(1.1, height, 0);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 3.8), frondMat);
    frond.position.set(Math.sin(a) * 1.7, -0.35, Math.cos(a) * 1.7);
    frond.rotation.y = a;
    frond.rotation.x = 0.36;
    crown.add(frond);
  }
  g.add(crown);
  return g;
}

function addTamilSignboard(
  parent: THREE.Group,
  lm: CityLandmark,
  y: number,
  z: number,
  width: number,
  anisotropy: number,
) {
  const tex = createTamilSignTexture(lm.tamilSign, lm.name, lm.signColor, anisotropy);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(width, width * 0.28, 0.32),
    [
      new THREE.MeshStandardMaterial({ color: '#2b2219', roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: '#2b2219', roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: '#2b2219', roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ color: '#2b2219', roughness: 0.6 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48 }),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48 }),
    ],
  );
  board.position.set(0, y, z);
  parent.add(board);
}

function buildLandmarkMesh(
  lm: CityLandmark,
  gopuramTex: THREE.Texture,
  anisotropy: number,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(lm.wx, 0, lm.wz);
  g.rotation.y = lm.rotY;

  const goldMat = new THREE.MeshStandardMaterial({ color: '#e0a938', roughness: 0.25, metalness: 0.82 });
  const whiteWall = new THREE.MeshStandardMaterial({ color: '#efe9de', roughness: 0.78 });
  const roofTerracotta = new THREE.MeshStandardMaterial({ color: '#a84f36', roughness: 0.82 });

  switch (lm.kind) {
    case 'family_home':
    case 'house':
    case 'villa': {
      const isFamily = lm.kind === 'family_home';
      const w = lm.kind === 'villa' ? 16 : 12;
      const d = lm.kind === 'villa' ? 14 : 10;
      const h = lm.kind === 'villa' ? 7.2 : 4.8;
      const paint = new THREE.MeshStandardMaterial({
        color: isFamily ? '#e8c474' : lm.kind === 'villa' ? '#f0e7d8' : '#c9d7d4',
        roughness: 0.78,
      });

      // Compound wall around yard
      const yardWall = new THREE.Mesh(
        new THREE.BoxGeometry(w + 5, 1.15, d + 5),
        new THREE.MeshStandardMaterial({ color: '#d6c8b2', roughness: 0.88 }),
      );
      yardWall.position.set(0, 0.575, 0);
      // Hollow look achieved by keeping house higher + gate cut
      const baseFloor = new THREE.Mesh(new THREE.BoxGeometry(w + 4.8, 0.16, d + 4.8), new THREE.MeshStandardMaterial({ color: '#c4b6a0', roughness: 0.9 }));
      baseFloor.position.set(0, 0.08, 0);
      g.add(baseFloor);

      // Front compound pillars
      [-3.5, 3.5].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.65, 0.65), paint);
        pillar.position.set(px, 0.825, (d + 4.5) / 2);
        g.add(pillar);
      });
      void yardWall;

      const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paint);
      main.position.set(0, h / 2, -0.5);
      main.castShadow = true;
      main.receiveShadow = true;
      g.add(main);

      // Parapet terrace rim
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.65, d + 0.5), whiteWall);
      parapet.position.set(0, h + 0.3, -0.5);
      g.add(parapet);

      // Blue overhead Sintex-style water tank on roof
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 1.6, 12),
        new THREE.MeshStandardMaterial({ color: '#1b649c', roughness: 0.4 }),
      );
      tank.position.set(-w * 0.25, h + 1.35, -1.5);
      g.add(tank);

      // Portico entrance
      const portico = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.42, 3.6), whiteWall);
      portico.position.set(0, 3.1, d / 2 + 0.9);
      g.add(portico);
      [-2.2, 2.2].forEach((px) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 3.1, 10), whiteWall);
        p.position.set(px, 1.55, d / 2 + 2.3);
        g.add(p);
      });

      // Door
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 2.6, 0.16),
        new THREE.MeshStandardMaterial({ color: '#5c3821', roughness: 0.62 }),
      );
      door.position.set(0, 1.3, d / 2 - 0.44);
      g.add(door);

      addTamilSignboard(g, lm, 3.9, d / 2 + 2.7, isFamily ? 6.4 : 5.2, anisotropy);
      break;
    }

    case 'apartment':
    case 'hotel':
    case 'mall':
    case 'bank': {
      const h = lm.kind === 'hotel' ? 24 : lm.kind === 'apartment' ? 19 : lm.kind === 'mall' ? 14 : 11;
      const w = lm.kind === 'mall' ? 26 : lm.kind === 'hotel' ? 20 : 16;
      const d = lm.kind === 'mall' ? 18 : 13;
      const color =
        lm.kind === 'hotel'
          ? '#efe2c6'
          : lm.kind === 'mall'
            ? '#dce4ec'
            : lm.kind === 'bank'
              ? '#cfd9e3'
              : '#d9c5b2';
      const facTex = createFacadeTexture(color, Math.round(h / 3.8), Math.round(w / 3.8), anisotropy);
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ map: facTex, roughness: 0.65 }),
      );
      b.position.set(0, h / 2, 0);
      b.castShadow = true;
      b.receiveShadow = true;
      g.add(b);
      addTamilSignboard(g, lm, Math.min(h - 1.5, 7.5), d / 2 + 0.35, Math.min(w * 0.72, 12), anisotropy);
      break;
    }

    case 'hospital': {
      const facTex = createFacadeTexture('#f0f4f7', 3, 5, anisotropy);
      const main = new THREE.Mesh(
        new THREE.BoxGeometry(24, 13, 14),
        new THREE.MeshStandardMaterial({ map: facTex, roughness: 0.5 }),
      );
      main.position.set(0, 6.5, 0);
      main.castShadow = true;
      main.receiveShadow = true;
      g.add(main);

      // Teal hospital awning
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(10, 0.55, 5),
        new THREE.MeshStandardMaterial({ color: '#276b78', roughness: 0.45 }),
      );
      awning.position.set(0, 3.8, 9.2);
      g.add(awning);

      // Iconic Red Cross + Emergency Indicator
      const redMat = new THREE.MeshBasicMaterial({ color: '#e62c27' });
      const cV = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.1, 0.35), redMat);
      cV.position.set(0, 10.6, 7.18);
      const cH = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.95, 0.35), redMat);
      cH.position.set(0, 10.6, 7.18);
      g.add(cV, cH);

      addTamilSignboard(g, lm, 5.2, 11.75, 11.5, anisotropy);
      break;
    }

    case 'school':
    case 'college': {
      const isCol = lm.kind === 'college';
      const w = isCol ? 28 : 22;
      const h = isCol ? 12 : 8.5;
      const d = 14;
      const wall = new THREE.MeshStandardMaterial({ color: isCol ? '#d9b58d' : '#de9c72', roughness: 0.78 });
      const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall);
      main.position.set(0, h / 2, 0);
      main.castShadow = true;
      main.receiveShadow = true;
      g.add(main);

      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.7, d + 0.8), roofTerracotta);
      roof.position.set(0, h + 0.35, 0);
      g.add(roof);

      // Flagpole with tricolor pennant
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.1, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#c4ccd4', roughness: 0.3, metalness: 0.8 }),
      );
      pole.position.set(-w * 0.38, 5, d / 2 + 4.5);
      g.add(pole);
      ['#f28024', '#ffffff', '#198744'].forEach((fc, idx) => {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(1.9, 0.36, 0.06),
          new THREE.MeshBasicMaterial({ color: fc }),
        );
        stripe.position.set(-w * 0.38 + 0.98, 9.6 - idx * 0.36, d / 2 + 4.5);
        g.add(stripe);
      });

      addTamilSignboard(g, lm, h - 1.2, d / 2 + 0.4, 12.5, anisotropy);
      break;
    }

    case 'temple': {
      // Dravidian stepped Gopuram tower!
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(18, 5.2, 16),
        new THREE.MeshStandardMaterial({ color: '#d9c5a3', roughness: 0.88 }),
      );
      base.position.set(0, 2.6, 0);
      base.castShadow = true;
      g.add(base);

      const gopMat = new THREE.MeshStandardMaterial({ map: gopuramTex, roughness: 0.65 });
      for (let tier = 0; tier < 6; tier++) {
        const tw = 11.5 - tier * 1.35;
        const td = 7.8 - tier * 0.88;
        const th = 2.6;
        const box = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), gopMat);
        box.position.set(0, 6.2 + tier * th, 2.8);
        box.castShadow = true;
        g.add(box);
      }
      // Golden kalasam finials across ridge
      for (let k = -2; k <= 2; k++) {
        const kalasam = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.35, 8), goldMat);
        kalasam.position.set(k * 0.95, 22.1, 2.8);
        g.add(kalasam);
      }
      addTamilSignboard(g, lm, 5.8, 8.3, 10.5, anisotropy);
      break;
    }

    case 'church': {
      const main = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 20), whiteWall);
      main.position.set(0, 4.5, 0);
      main.castShadow = true;
      g.add(main);
      [-5.5, 5.5].forEach((tx) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(3.8, 17, 3.8), whiteWall);
        tower.position.set(tx, 8.5, 8.2);
        g.add(tower);
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(2.8, 5.5, 4),
          new THREE.MeshStandardMaterial({ color: '#395575', roughness: 0.6 }),
        );
        spire.position.set(tx, 19.75, 8.2);
        spire.rotation.y = Math.PI / 4;
        g.add(spire);
      });
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, 0.45), goldMat);
      crossV.position.set(0, 12.2, 9.8);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.45), goldMat);
      crossH.position.set(0, 12.9, 9.8);
      g.add(crossV, crossH);
      addTamilSignboard(g, lm, 5.2, 10.35, 9.5, anisotropy);
      break;
    }

    case 'mosque': {
      const greenTrim = new THREE.MeshStandardMaterial({ color: '#1e754c', roughness: 0.55 });
      const main = new THREE.Mesh(new THREE.BoxGeometry(18, 7.5, 16), whiteWall);
      main.position.set(0, 3.75, 0);
      main.castShadow = true;
      g.add(main);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), whiteWall);
      dome.position.set(0, 7.5, 0);
      g.add(dome);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 8), goldMat);
      finial.position.set(0, 13.6, 0);
      g.add(finial);
      [-8.5, 8.5].forEach((mx) => {
        const min = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 19, 12), whiteWall);
        min.position.set(mx, 9.5, 7.5);
        g.add(min);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.4, 12), greenTrim);
        cap.position.set(mx, 20.5, 7.5);
        g.add(cap);
      });
      addTamilSignboard(g, lm, 5.2, 8.35, 9.0, anisotropy);
      break;
    }

    case 'marriage_mahal': {
      const main = new THREE.Mesh(
        new THREE.BoxGeometry(22, 10.5, 16),
        new THREE.MeshStandardMaterial({ color: '#f2dcc2', roughness: 0.72 }),
      );
      main.position.set(0, 5.25, 0);
      main.castShadow = true;
      g.add(main);
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(22.6, 1.4, 16.6),
        new THREE.MeshStandardMaterial({ color: '#8f2238', roughness: 0.55 }),
      );
      trim.position.set(0, 10.6, 0);
      g.add(trim);
      [-6, -2, 2, 6].forEach((px) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 7.5, 10), goldMat);
        col.position.set(px, 3.75, 8.9);
        g.add(col);
      });
      addTamilSignboard(g, lm, 8.4, 9.1, 13, anisotropy);
      break;
    }

    case 'tea_stall':
    case 'beach_stall':
    case 'market': {
      const w = lm.kind === 'market' ? 20 : 8.5;
      const d = lm.kind === 'market' ? 12 : 5.5;
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(w, 3.6, d),
        new THREE.MeshStandardMaterial({ color: lm.kind === 'market' ? '#c9d9cc' : '#3a71a3', roughness: 0.75 }),
      );
      base.position.set(0, 1.8, 0);
      base.castShadow = true;
      g.add(base);
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(w + 1.2, 0.25, d + 2.8),
        new THREE.MeshStandardMaterial({ color: '#e67e22', roughness: 0.65 }),
      );
      awning.position.set(0, 3.7, 0.8);
      awning.rotation.x = 0.14;
      g.add(awning);
      addTamilSignboard(g, lm, 4.9, d / 2 + 0.5, Math.min(w, 9.0), anisotropy);
      break;
    }

    case 'petrol_bunk': {
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(18, 1.1, 12),
        new THREE.MeshStandardMaterial({ color: '#d4332a', roughness: 0.4 }),
      );
      canopy.position.set(0, 6.2, 0);
      canopy.castShadow = true;
      g.add(canopy);
      const blueTrim = new THREE.Mesh(
        new THREE.BoxGeometry(18.2, 0.45, 12.2),
        new THREE.MeshStandardMaterial({ color: '#1b559c', roughness: 0.4 }),
      );
      blueTrim.position.set(0, 5.45, 0);
      g.add(blueTrim);
      [
        [-6.5, -3.5],
        [6.5, -3.5],
        [-6.5, 3.5],
        [6.5, 3.5],
      ].forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.4, 10), whiteWall);
        col.position.set(px, 2.7, pz);
        g.add(col);
      });
      [-3, 3].forEach((ix) => {
        const pump = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 2.1, 0.9),
          new THREE.MeshStandardMaterial({ color: '#f0b929', roughness: 0.45 }),
        );
        pump.position.set(ix, 1.05, 0);
        g.add(pump);
      });
      addTamilSignboard(g, lm, 7.6, 6.1, 11.5, anisotropy);
      break;
    }

    case 'bus_stand':
    case 'railway': {
      const isRail = lm.kind === 'railway';
      const w = 28;
      const d = 14;
      const hall = new THREE.Mesh(
        new THREE.BoxGeometry(w, isRail ? 9.5 : 6.2, d),
        new THREE.MeshStandardMaterial({ color: isRail ? '#b8543d' : '#d6e3dc', roughness: 0.72 }),
      );
      hall.position.set(0, isRail ? 4.75 : 3.1, 0);
      hall.castShadow = true;
      g.add(hall);
      if (!isRail) {
        const parkedBus = createTownBus();
        parkedBus.position.set(-6, 0, 10.5);
        parkedBus.rotation.y = Math.PI / 2;
        g.add(parkedBus);
      } else {
        // Steel rail tracks
        const railMat = new THREE.MeshStandardMaterial({ color: '#454a52', roughness: 0.4, metalness: 0.8 });
        [-11.5, -9.8].forEach((rz) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(46, 0.16, 0.22), railMat);
          rail.position.set(0, 0.08, rz);
          g.add(rail);
        });
      }
      addTamilSignboard(g, lm, isRail ? 8.2 : 5.4, d / 2 + 0.4, 13.5, anisotropy);
      break;
    }

    case 'stadium': {
      const field = new THREE.Mesh(
        new THREE.CircleGeometry(18, 28),
        new THREE.MeshStandardMaterial({ color: '#2d7a43', roughness: 0.92 }),
      );
      field.rotation.x = -Math.PI / 2;
      field.position.y = 0.06;
      g.add(field);
      const stand = new THREE.Mesh(
        new THREE.TorusGeometry(19.5, 3.2, 8, 28),
        new THREE.MeshStandardMaterial({ color: '#d6d0c4', roughness: 0.8 }),
      );
      stand.rotation.x = Math.PI / 2;
      stand.position.y = 2.6;
      g.add(stand);
      addTamilSignboard(g, lm, 7.2, 20.5, 11, anisotropy);
      break;
    }

    case 'park': {
      const lawn = new THREE.Mesh(
        new THREE.BoxGeometry(22, 0.2, 18),
        new THREE.MeshStandardMaterial({ color: '#3b8247', roughness: 0.95 }),
      );
      lawn.position.y = 0.1;
      g.add(lawn);
      const gazebo = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.4, 8), roofTerracotta);
      gazebo.position.set(0, 3.5, 0);
      g.add(gazebo);
      const t1 = createCoconutTree(7.5);
      t1.position.set(-7, 0, -5);
      g.add(t1);
      addTamilSignboard(g, lm, 4.2, 9.2, 8.5, anisotropy);
      break;
    }

    case 'lighthouse': {
      for (let i = 0; i < 6; i++) {
        const band = new THREE.Mesh(
          new THREE.CylinderGeometry(1.9 - i * 0.14, 2.1 - i * 0.14, 4.2, 16),
          new THREE.MeshStandardMaterial({
            color: i % 2 === 0 ? '#f2efe9' : '#c9322c',
            roughness: 0.55,
          }),
        );
        band.position.y = 2.1 + i * 4.2;
        band.castShadow = true;
        g.add(band);
      }
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(1.3, 1.3, 2.8, 12),
        new THREE.MeshBasicMaterial({ color: '#fff2b0' }),
      );
      lantern.position.y = 26.6;
      g.add(lantern);
      addTamilSignboard(g, lm, 5.2, 2.8, 8.5, anisotropy);
      break;
    }

    default: {
      // Shops, Cinema, Showroom, Garage, Police, Restaurant, Bakery
      const facTex = createFacadeTexture(lm.signColor, 2, 4, anisotropy);
      const w = lm.kind === 'cinema' || lm.kind === 'showroom' ? 20 : 14;
      const h = lm.kind === 'cinema' ? 11.5 : 7.5;
      const d = 12;
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ map: facTex, roughness: 0.65 }),
      );
      b.position.y = h / 2;
      b.castShadow = true;
      b.receiveShadow = true;
      g.add(b);
      addTamilSignboard(g, lm, h - 1.2, d / 2 + 0.35, Math.min(w * 0.78, 11.5), anisotropy);
    }
  }

  return g;
}

export function createIndianCityController(anisotropy = 4): CityController {
  const root = new THREE.Group();

  // Base terrain spanning beyond the playable 400m x 400m world into horizon fog
  const land = new THREE.Mesh(
    new THREE.PlaneGeometry(CITY_HALF_SIZE * 3, CITY_HALF_SIZE * 3),
    new THREE.MeshStandardMaterial({ color: '#6b7c54', roughness: 0.98 }),
  );
  land.rotation.x = -Math.PI / 2;
  land.position.set(-40, -0.05, 0);
  land.receiveShadow = true;
  root.add(land);

  // Golden East Coast Beach Strip
  const beachTex = createBeachSandTexture(anisotropy);
  const beach = new THREE.Mesh(
    new THREE.PlaneGeometry(78, CITY_HALF_SIZE * 2.6),
    new THREE.MeshStandardMaterial({ map: beachTex, roughness: 0.94 }),
  );
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(145, 0.02, 0);
  beach.receiveShadow = true;
  root.add(beach);

  // Animated Bay of Bengal Ocean along eastern edge (x >= OCEAN_START_X)
  const oceanTex = createOceanTexture(anisotropy);
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(260, CITY_HALF_SIZE * 3.2),
    new THREE.MeshPhysicalMaterial({
      map: oceanTex,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 0.85,
    }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(OCEAN_START_X + 130, 0.1, 0);
  root.add(ocean);

  // Wooden fishing catamarans along the shoreline
  const boatMat = new THREE.MeshStandardMaterial({ color: '#6e4526', roughness: 0.82 });
  [-130, -35, 65, 160].forEach((bz) => {
    const boat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 6.2), boatMat);
    boat.position.set(154, 0.4, bz);
    boat.rotation.y = 0.25;
    root.add(boat);
  });

  // Left-hand traffic arterial roads along X and Z centers (-150, -50, 50, 150)
  // Stop eastmost N-S road at 112 so the coastline stays pure beach & promenade!
  const roadTex = createIndianRoadTexture(anisotropy);
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88 });
  const roadCentersNS = [-150, -50, 50, 112];
  roadCentersNS.forEach((rx) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 410), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(rx, 0.04, 0);
    r.receiveShadow = true;
    root.add(r);
  });
  ROAD_CENTERS.forEach((rz) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 326), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.rotation.z = Math.PI / 2;
    r.position.set(-40, 0.05, rz);
    r.receiveShadow = true;
    root.add(r);
  });

  // All 30+ Landmarks with Tamil + English Signboards
  const gopuramTex = createGopuramTexture(anisotropy);
  CITY_LANDMARKS.forEach((lm) => {
    const m = buildLandmarkMesh(lm, gopuramTex, anisotropy);
    root.add(m);
  });

  // Coconut Palm Trees lining beaches & residential avenues
  const palmPositions: [number, number][] = [];
  for (let z = -180; z <= 180; z += 26) {
    palmPositions.push([126 + (Math.abs(z) % 10), z]);
  }
  [
    [-136, -60],
    [-108, -74],
    [-138, -110],
    [-142, 115],
    [-106, 134],
    [-58, -108],
    [-38, -96],
    [14, 14],
    [62, -16],
    [-10, 42],
  ].forEach((p) => palmPositions.push([p[0], p[1]]));

  palmPositions.forEach(([px, pz], i) => {
    const tree = createCoconutTree(8.5 + (i % 4) * 1.4);
    tree.position.set(px, 0, pz);
    tree.rotation.y = (i * 1.7) % (Math.PI * 2);
    root.add(tree);
  });

  // Ambient Left-Hand Traffic (Auto-Rickshaws, Town Buses, Indian Cars)
  const traffic: TrafficAgent[] = [];
  const LANE_OFFSET = 3.2; // Left-hand drive in India!

  const addTraffic = (
    axis: 'x' | 'z',
    roadCoord: number,
    dir: 1 | -1,
    pos: number,
    kind: 'auto' | 'car' | 'bus',
    colorHex?: string,
  ) => {
    const mesh =
      kind === 'auto'
        ? createAutoRickshaw()
        : kind === 'bus'
          ? createTownBus()
          : createIndianCar(colorHex);
    // In left-hand traffic:
    // Moving +Z (South): left side is +X -> laneCoord = roadCoord + LANE_OFFSET
    // Moving -Z (North): left side is -X -> laneCoord = roadCoord - LANE_OFFSET
    // Moving +X (East): left side is -Z -> laneCoord = roadCoord - LANE_OFFSET
    // Moving -X (West): left side is +Z -> laneCoord = roadCoord + LANE_OFFSET
    let laneCoord = roadCoord;
    if (axis === 'z') {
      laneCoord = dir === 1 ? roadCoord + LANE_OFFSET : roadCoord - LANE_OFFSET;
      mesh.rotation.y = dir === 1 ? Math.PI : 0; // front is -Z
    } else {
      laneCoord = dir === 1 ? roadCoord - LANE_OFFSET : roadCoord + LANE_OFFSET;
      mesh.rotation.y = dir === 1 ? -Math.PI / 2 : Math.PI / 2;
    }
    const speed = kind === 'bus' ? 9.5 : kind === 'auto' ? 11.5 : 14.5;
    root.add(mesh);
    traffic.push({ mesh, axis, dir, laneCoord, pos, speed });
  };

  addTraffic('z', -150, 1, -120, 'auto');
  addTraffic('z', -150, -1, 60, 'car', '#2a5680');
  addTraffic('z', -50, 1, -40, 'bus');
  addTraffic('z', -50, -1, 100, 'auto');
  addTraffic('z', 50, 1, -110, 'car', '#d4d8de');
  addTraffic('z', 50, -1, 20, 'bus');
  addTraffic('z', 112, 1, -80, 'auto');
  addTraffic('x', -50, 1, -90, 'car', '#b8372e');
  addTraffic('x', -50, -1, 40, 'auto');
  addTraffic('x', 50, 1, -60, 'bus');
  addTraffic('x', 50, -1, 70, 'car', '#3b7052');
  addTraffic('x', -150, 1, -80, 'auto');
  addTraffic('x', 150, -1, 60, 'car', '#d9a441');

  return {
    root,
    update: (elapsed, delta, playerX, playerZ) => {
      // Gently roll Bay of Bengal ocean foam waves
      oceanTex.offset.x = elapsed * 0.06;
      oceanTex.offset.y = Math.sin(elapsed * 0.35) * 0.04;

      // Update left-hand traffic vehicles
      for (const agent of traffic) {
        agent.pos += agent.dir * agent.speed * delta;
        const limit = agent.axis === 'z' ? 190 : 112;
        const minLimit = agent.axis === 'z' ? -190 : -190;
        if (agent.pos > limit) agent.pos = minLimit;
        if (agent.pos < minLimit) agent.pos = limit;

        if (agent.axis === 'z') {
          agent.mesh.position.set(agent.laneCoord, 0, agent.pos);
        } else {
          agent.mesh.position.set(agent.pos, 0, agent.laneCoord);
        }
      }

      // Compute nearest landmark for interaction prompt
      let nearest: CityLandmark | null = null;
      let bestDistSq = 28 * 28;
      for (const lm of CITY_LANDMARKS) {
        const dx = lm.wx - playerX;
        const dz = lm.wz - playerZ;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          nearest = lm;
        }
      }

      // Simulated active tile streaming count around player (3x3 neighbourhood = up to 9 of 16 tiles loaded)
      const activeTiles = 9;
      return { activeTiles, nearestLandmark: nearest };
    },
    dispose: () => {
      disposeCityObj(root);
    },
  };
}
