import * as THREE from 'three';
import { OpeningStep, TransportChoice } from '../types/character';
import { createDefaultCharacter } from '../data/presets';
import { buildCharacterRig, CharacterRig, updateCharacterAnimation } from './humanCharacterBuilder';
import {
  createHospitalTileTexture,
  createRoadTexture,
  createWoodFloorTexture,
} from './proceduralTextures';

export interface OpeningSceneController {
  root: THREE.Group;
  update: (step: OpeningStep, transport: TransportChoice, elapsed: number, delta: number) => void;
  getCameraTarget: (step: OpeningStep) => { pos: THREE.Vector3; target: THREE.Vector3 };
  dispose: () => void;
}

function disposeObj(obj: THREE.Object3D) {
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

export function createOpeningSceneController(anisotropy = 4): OpeningSceneController {
  const root = new THREE.Group();

  // ================= SCENE 1: FAMILY HOME =================
  const homeGroup = new THREE.Group();
  root.add(homeGroup);

  const woodTex = createWoodFloorTexture(anisotropy);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 8),
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.62, metalness: 0.05 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  homeGroup.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#3b332c', roughness: 0.9 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#241d17', roughness: 0.72 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 0.25), wallMat);
  backWall.position.set(0, 2.1, -3.2);
  backWall.receiveShadow = true;
  homeGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.2, 8), wallMat);
  leftWall.position.set(-4.5, 2.1, 0.6);
  homeGroup.add(leftWall);

  const baseboard = new THREE.Mesh(new THREE.BoxGeometry(10, 0.16, 0.06), trimMat);
  baseboard.position.set(0, 0.08, -3.06);
  homeGroup.add(baseboard);

  // Rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.025, 2.2),
    new THREE.MeshStandardMaterial({ color: '#5d342c', roughness: 0.96 }),
  );
  rug.position.set(0, 0.013, -0.4);
  rug.receiveShadow = true;
  homeGroup.add(rug);

  // Sofa (composite multi-part)
  const sofaMat = new THREE.MeshStandardMaterial({ color: '#2d3b46', roughness: 0.88 });
  const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.42, 0.92), sofaMat);
  sofaBase.position.set(0, 0.21, -2.15);
  sofaBase.castShadow = true;
  sofaBase.receiveShadow = true;
  homeGroup.add(sofaBase);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.68, 0.22), sofaMat);
  sofaBack.position.set(0, 0.68, -2.52);
  sofaBack.castShadow = true;
  homeGroup.add(sofaBack);
  [-1.2, 1.2].forEach((ax) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.56, 0.92), sofaMat);
    arm.position.set(ax, 0.42, -2.15);
    arm.castShadow = true;
    homeGroup.add(arm);
  });
  [-0.65, 0.65].forEach((cx) => {
    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.34, 0.14),
      new THREE.MeshStandardMaterial({ color: '#c98821', roughness: 0.85 }),
    );
    cushion.position.set(cx, 0.56, -2.3);
    cushion.rotation.z = cx > 0 ? -0.15 : 0.15;
    homeGroup.add(cushion);
  });

  // Coffee Table
  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.07, 0.72),
    new THREE.MeshStandardMaterial({ color: '#4c3221', roughness: 0.46 }),
  );
  tableTop.position.set(0, 0.44, -0.78);
  tableTop.castShadow = true;
  homeGroup.add(tableTop);
  [
    [-0.55, -1.04],
    [0.55, -1.04],
    [-0.55, -0.52],
    [0.55, -0.52],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.44, 8), trimMat);
    leg.position.set(lx, 0.22, lz);
    homeGroup.add(leg);
  });

  // Window with evening night sky
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 0.08), trimMat);
  winFrame.position.set(-2.4, 2.0, -3.05);
  homeGroup.add(winFrame);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 1.3),
    new THREE.MeshBasicMaterial({ color: '#1b2b44' }),
  );
  winGlass.position.set(-2.4, 2.0, -3.0);
  homeGroup.add(winGlass);

  // Framed wall art
  const artFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.8, 0.05),
    new THREE.MeshStandardMaterial({ color: '#b58b3c', roughness: 0.35, metalness: 0.65 }),
  );
  artFrame.position.set(0, 2.15, -3.05);
  homeGroup.add(artFrame);
  const artCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.68),
    new THREE.MeshStandardMaterial({ color: '#2b4752', roughness: 0.8 }),
  );
  artCanvas.position.set(0, 2.15, -3.02);
  homeGroup.add(artCanvas);

  // Warm floor lamp
  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.26, 0.05, 16),
    new THREE.MeshStandardMaterial({ color: '#1d1f24', roughness: 0.4, metalness: 0.6 }),
  );
  lampBase.position.set(2.15, 0.025, -2.05);
  homeGroup.add(lampBase);
  const lampPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.025, 1.75, 10),
    new THREE.MeshStandardMaterial({ color: '#22242a', roughness: 0.35, metalness: 0.7 }),
  );
  lampPole.position.set(2.15, 0.9, -2.05);
  homeGroup.add(lampPole);
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.3, 0.34, 18, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#f2c982',
      emissive: '#d9912b',
      emissiveIntensity: 0.75,
      side: THREE.DoubleSide,
      roughness: 0.9,
    }),
  );
  lampShade.position.set(2.15, 1.72, -2.05);
  homeGroup.add(lampShade);
  const lampLight = new THREE.PointLight('#ffbd6b', 4.5, 9, 1.6);
  lampLight.position.set(2.15, 1.65, -1.85);
  homeGroup.add(lampLight);

  // Father & Pregnant Mother rigs inside Home
  const fatherProfile = createDefaultCharacter('male', 29);
  fatherProfile.outfit = {
    category: 'casual',
    primaryColor: '#2d4663',
    secondaryColor: '#e5dfd3',
    accessory: 'watch',
  };
  fatherProfile.skin.tone = '#b87f54';
  const fatherHomeRig: CharacterRig = buildCharacterRig(fatherProfile, anisotropy);
  fatherHomeRig.root.position.set(-0.72, 0, -0.15);
  fatherHomeRig.root.rotation.y = 0.72;
  homeGroup.add(fatherHomeRig.root);

  const motherProfile = createDefaultCharacter('female', 27);
  motherProfile.outfit = {
    category: 'traditional_indian',
    primaryColor: '#923542',
    secondaryColor: '#e6c274',
    accessory: 'bindi_tilak',
  };
  motherProfile.skin.tone = '#c68d60';
  motherProfile.hair.styleId = 'single_braid';
  const motherHomeRig: CharacterRig = buildCharacterRig(motherProfile, anisotropy);
  motherHomeRig.root.position.set(0.68, 0, -0.18);
  motherHomeRig.root.rotation.y = -0.78;
  // Subtle pregnant belly silhouette
  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 18, 16),
    new THREE.MeshStandardMaterial({ color: '#923542', roughness: 0.65 }),
  );
  belly.scale.set(0.98, 0.92, 1.08);
  belly.position.set(0, 0.14, 0.14);
  motherHomeRig.spine.add(belly);
  homeGroup.add(motherHomeRig.root);

  // ================= TRANSIT: ROAD TO HOSPITAL =================
  const transitGroup = new THREE.Group();
  root.add(transitGroup);

  const roadTex = createRoadTexture(anisotropy);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 70),
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85, metalness: 0.05 }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -14);
  road.receiveShadow = true;
  transitGroup.add(road);

  // Ground apron extending into fog
  const groundApron = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 120),
    new THREE.MeshStandardMaterial({ color: '#141920', roughness: 1.0 }),
  );
  groundApron.rotation.x = -Math.PI / 2;
  groundApron.position.set(0, -0.04, -14);
  transitGroup.add(groundApron);

  // Sidewalks
  const walkMat = new THREE.MeshStandardMaterial({ color: '#39404b', roughness: 0.92 });
  [-6.8, 6.8].forEach((sx) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 70), walkMat);
    sw.position.set(sx, 0.09, -14);
    transitGroup.add(sw);
  });

  // Scrolling streetlights & buildings
  const scrollProps = new THREE.Group();
  transitGroup.add(scrollProps);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#2b323d', roughness: 0.5, metalness: 0.6 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffcb74' });
  const bldgMat = new THREE.MeshStandardMaterial({ color: '#1c2430', roughness: 0.85 });
  const winGlowMat = new THREE.MeshBasicMaterial({ color: '#f0b860' });

  for (let i = 0; i < 6; i++) {
    const z = -i * 11 + 8;
    [-6.1, 6.1].forEach((sx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5.2, 8), poleMat);
      pole.position.set(sx, 2.6, z);
      scrollProps.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), poleMat);
      arm.position.set(sx + (sx < 0 ? 0.65 : -0.65), 5.1, z);
      scrollProps.add(arm);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), bulbMat);
      bulb.position.set(sx + (sx < 0 ? 1.2 : -1.2), 5.02, z);
      scrollProps.add(bulb);
    });

    // Roadside apartment buildings
    [-14, 14].forEach((bx, bi) => {
      const h = 7 + ((i + bi) % 3) * 3.5;
      const b = new THREE.Mesh(new THREE.BoxGeometry(7.5, h, 8.2), bldgMat);
      b.position.set(bx, h / 2, z);
      scrollProps.add(b);
      for (let wy = 2; wy < h - 1; wy += 2.2) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), winGlowMat);
        win.position.set(bx + (bx < 0 ? 3.78 : -3.78), wy, z - 1.5 + (i % 2) * 2.5);
        win.rotation.y = bx < 0 ? Math.PI / 2 : -Math.PI / 2;
        scrollProps.add(win);
      }
    });
  }

  // Ambulance composite model
  const ambulance = new THREE.Group();
  const ambWhite = new THREE.MeshStandardMaterial({ color: '#eceef2', roughness: 0.34, metalness: 0.12 });
  const ambRed = new THREE.MeshStandardMaterial({ color: '#d4332a', roughness: 0.32, metalness: 0.1 });
  const glassDark = new THREE.MeshPhysicalMaterial({ color: '#141e2b', roughness: 0.08, metalness: 0.72, clearcoat: 1.0 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#15171b', roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#b8c0cc', roughness: 0.28, metalness: 0.85 });

  const ambBox = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.9, 3.6), ambWhite);
  ambBox.position.set(0, 1.48, 0.55);
  ambBox.castShadow = true;
  ambulance.add(ambBox);
  const ambStripe = new THREE.Mesh(new THREE.BoxGeometry(2.19, 0.24, 3.64), ambRed);
  ambStripe.position.set(0, 1.15, 0.55);
  ambulance.add(ambStripe);
  const ambCab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.48, 1.5), ambWhite);
  ambCab.position.set(0, 1.24, -1.9);
  ambCab.castShadow = true;
  ambulance.add(ambCab);
  const ambWindshield = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.65, 0.08), glassDark);
  ambWindshield.position.set(0, 1.58, -2.65);
  ambulance.add(ambWindshield);

  // Rear red cross
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 0.06), ambRed);
  crossV.position.set(0, 1.85, 2.36);
  ambulance.add(crossV);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.06), ambRed);
  crossH.position.set(0, 1.85, 2.36);
  ambulance.add(crossH);

  // Flashing red & blue roof beacon
  const beaconRedMat = new THREE.MeshBasicMaterial({ color: '#ff2b2b' });
  const beaconBlueMat = new THREE.MeshBasicMaterial({ color: '#2b7cff' });
  const beaconRed = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.34), beaconRedMat);
  beaconRed.position.set(-0.45, 2.52, -0.5);
  ambulance.add(beaconRed);
  const beaconBlue = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.34), beaconBlueMat);
  beaconBlue.position.set(0.45, 2.52, -0.5);
  ambulance.add(beaconBlue);
  const sirenLight = new THREE.PointLight('#ff3b30', 6, 12, 1.5);
  sirenLight.position.set(0, 2.9, -0.2);
  ambulance.add(sirenLight);

  // Taillights
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ff2e24' });
  [-0.78, 0.78].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), tailMat);
    tl.position.set(tx, 0.92, 2.36);
    ambulance.add(tl);
  });

  // Wheels
  const ambWheels: THREE.Mesh[] = [];
  [
    [-1.08, -1.65],
    [1.08, -1.65],
    [-1.08, 1.55],
    [1.08, 1.55],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.42, wz);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), rimMat);
    r.rotation.z = Math.PI / 2;
    r.position.set(wx, 0.42, wz);
    ambulance.add(w, r);
    ambWheels.push(w);
  });
  transitGroup.add(ambulance);

  // Personal Car Sedan composite model
  const sedan = new THREE.Group();
  const carBodyMat = new THREE.MeshPhysicalMaterial({
    color: '#25394f',
    roughness: 0.22,
    metalness: 0.65,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.68, 4.4), carBodyMat);
  chassis.position.set(0, 0.72, 0);
  chassis.castShadow = true;
  sedan.add(chassis);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.62, 2.2), carBodyMat);
  cabin.position.set(0, 1.32, 0.15);
  cabin.castShadow = true;
  sedan.add(cabin);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.46, 0.08), glassDark);
  rearWin.position.set(0, 1.34, 1.24);
  rearWin.rotation.x = -0.22;
  sedan.add(rearWin);
  [-0.68, 0.68].forEach((tx) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.08), tailMat);
    tl.position.set(tx, 0.82, 2.22);
    sedan.add(tl);
  });
  [
    [-0.98, -1.38],
    [0.98, -1.38],
    [-0.98, 1.38],
    [0.98, 1.38],
  ].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 16), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.36, wz);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12), rimMat);
    r.rotation.z = Math.PI / 2;
    r.position.set(wx, 0.36, wz);
    sedan.add(w, r);
  });
  transitGroup.add(sedan);

  // ================= SCENE 2: HOSPITAL CORRIDOR =================
  const hospitalGroup = new THREE.Group();
  root.add(hospitalGroup);

  const tileTex = createHospitalTileTexture(anisotropy);
  const hFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 8),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.26, metalness: 0.08 }),
  );
  hFloor.rotation.x = -Math.PI / 2;
  hFloor.receiveShadow = true;
  hospitalGroup.add(hFloor);

  const hWallMat = new THREE.MeshStandardMaterial({ color: '#d7dfe6', roughness: 0.72 });
  const hBackWall = new THREE.Mesh(new THREE.BoxGeometry(11, 4.2, 0.25), hWallMat);
  hBackWall.position.set(0, 2.1, -3.1);
  hBackWall.receiveShadow = true;
  hospitalGroup.add(hBackWall);

  // Teal lower wainscot band
  const wainscot = new THREE.Mesh(
    new THREE.BoxGeometry(11, 1.15, 0.06),
    new THREE.MeshStandardMaterial({ color: '#2e636e', roughness: 0.62 }),
  );
  wainscot.position.set(0, 0.575, -2.95);
  hospitalGroup.add(wainscot);

  // Delivery room double doors
  const doorFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 2.55, 0.14),
    new THREE.MeshStandardMaterial({ color: '#45515e', roughness: 0.45, metalness: 0.3 }),
  );
  doorFrame.position.set(0, 1.275, -2.94);
  hospitalGroup.add(doorFrame);

  const doorLeafMat = new THREE.MeshStandardMaterial({ color: '#8697a6', roughness: 0.36, metalness: 0.22 });
  const doorL = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.4, 0.08), doorLeafMat);
  doorL.position.set(-0.54, 1.22, -2.86);
  hospitalGroup.add(doorL);
  const doorR = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.4, 0.08), doorLeafMat);
  doorR.position.set(0.54, 1.22, -2.86);
  hospitalGroup.add(doorR);

  // Frosted door glass portholes
  const portMat = new THREE.MeshStandardMaterial({ color: '#e6f2f5', emissive: '#cde5ea', emissiveIntensity: 0.35, roughness: 0.3 });
  [-0.54, 0.54].forEach((px) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.68), portMat);
    p.position.set(px, 1.68, -2.81);
    hospitalGroup.add(p);
  });

  // Prominent RED EMERGENCY INDICATOR above delivery room door
  const indicatorBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.3, 0.18),
    new THREE.MeshStandardMaterial({ color: '#24272c', roughness: 0.4 }),
  );
  indicatorBox.position.set(0, 2.88, -2.88);
  hospitalGroup.add(indicatorBox);
  const emergencyLightMat = new THREE.MeshBasicMaterial({ color: '#ff2424' });
  const emergencyGlow = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.19, 0.08), emergencyLightMat);
  emergencyGlow.position.set(0, 2.88, -2.79);
  hospitalGroup.add(emergencyGlow);
  const redPointLight = new THREE.PointLight('#ff2e24', 5.0, 8, 1.5);
  redPointLight.position.set(0, 2.85, -2.35);
  hospitalGroup.add(redPointLight);

  // Waiting Bench
  const benchMat = new THREE.MeshStandardMaterial({ color: '#2e3844', roughness: 0.58, metalness: 0.35 });
  const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.55), benchMat);
  benchSeat.position.set(-2.35, 0.46, -2.15);
  benchSeat.castShadow = true;
  hospitalGroup.add(benchSeat);
  const benchBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 0.08), benchMat);
  benchBack.position.set(-2.35, 0.72, -2.4);
  hospitalGroup.add(benchBack);
  [-3.2, -1.5].forEach((bx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.46, 8), benchMat);
    leg.position.set(bx, 0.23, -2.15);
    hospitalGroup.add(leg);
  });

  // Father waiting outside
  const fatherHospRig = buildCharacterRig(fatherProfile, anisotropy);
  fatherHospRig.root.position.set(-1.1, 0, -0.8);
  hospitalGroup.add(fatherHospRig.root);

  // Doctor emerging from delivery room
  const doctorProfile = createDefaultCharacter('female', 38);
  doctorProfile.outfit = {
    category: 'office',
    primaryColor: '#edf1f5',
    secondaryColor: '#2d7a8a',
    accessory: 'glasses',
  };
  doctorProfile.hair.styleId = 'low_bun';
  doctorProfile.hair.color = '#1e1916';
  const doctorRig = buildCharacterRig(doctorProfile, anisotropy);
  doctorRig.root.position.set(0.15, 0, -2.25);
  hospitalGroup.add(doctorRig.root);

  // Swaddled baby bundle in doctor's arms
  const babyBundle = new THREE.Group();
  const swad = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.09, 0.22, 8, 12),
    new THREE.MeshStandardMaterial({ color: '#e6ecee', roughness: 0.85 }),
  );
  swad.rotation.z = Math.PI / 2;
  babyBundle.add(swad);
  const babyHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#c89268', roughness: 0.55 }),
  );
  babyHead.position.set(-0.15, 0.03, 0.03);
  babyBundle.add(babyHead);
  babyBundle.position.set(0, 1.12, 0.3);
  doctorRig.root.add(babyBundle);

  // Warm overhead hospital light
  const hospOverhead = new THREE.PointLight('#e3f0f7', 5.2, 12, 1.3);
  hospOverhead.position.set(0, 3.6, 0.5);
  hospitalGroup.add(hospOverhead);

  return {
    root,
    update: (step, transport, elapsed) => {
      homeGroup.visible = step === 'home_talk' || step === 'home_labour';
      transitGroup.visible = step === 'transit';
      hospitalGroup.visible =
        step === 'hospital_wait' || step === 'hospital_birth' || step === 'select_baby';

      if (homeGroup.visible) {
        if (step === 'home_talk') {
          updateCharacterAnimation(fatherHomeRig, 'talk', elapsed);
          updateCharacterAnimation(motherHomeRig, 'idle', elapsed + 0.4);
          motherHomeRig.root.position.y = 0;
        } else {
          // Labour pain — mother bends slightly holding belly, father steps close worried
          updateCharacterAnimation(motherHomeRig, 'cry', elapsed);
          motherHomeRig.spine.rotation.x = 0.28 + Math.sin(elapsed * 5) * 0.04;
          updateCharacterAnimation(fatherHomeRig, 'talk', elapsed * 1.3);
          fatherHomeRig.root.position.x = THREE.MathUtils.lerp(fatherHomeRig.root.position.x, -0.25, 0.05);
        }
      }

      if (transitGroup.visible) {
        const isAmb = transport === 'ambulance';
        ambulance.visible = isAmb;
        sedan.visible = !isAmb;
        const speed = isAmb ? 24 : 15;
        roadTex.offset.y = (elapsed * speed) / 14;
        scrollProps.position.z = (elapsed * speed) % 11;

        if (isAmb) {
          const flash = Math.sin(elapsed * 16) > 0;
          beaconRedMat.color.set(flash ? '#ff2424' : '#3a0c0c');
          beaconBlueMat.color.set(flash ? '#0b1e3d' : '#2f8cff');
          sirenLight.color.set(flash ? '#ff2c24' : '#2f8cff');
          ambulance.position.y = Math.sin(elapsed * 18) * 0.02;
          ambWheels.forEach((w) => {
            w.rotation.x -= 0.16;
          });
        } else {
          sedan.position.y = Math.sin(elapsed * 12) * 0.014;
        }
      }

      if (hospitalGroup.visible) {
        const pulse = 0.55 + Math.sin(elapsed * 6.0) * 0.45;
        if (step === 'hospital_wait') {
          emergencyLightMat.color.setRGB(1.0, 0.08 + pulse * 0.12, 0.08);
          redPointLight.intensity = 2.8 + pulse * 4.5;
          redPointLight.color.set('#ff2424');
          // Father paces nervously
          const paceX = -0.9 + Math.sin(elapsed * 0.85) * 0.85;
          fatherHospRig.root.position.x = paceX;
          fatherHospRig.root.rotation.y = Math.cos(elapsed * 0.85) > 0 ? Math.PI / 2 : -Math.PI / 2;
          updateCharacterAnimation(fatherHospRig, 'walk', elapsed);
          doorL.position.x = -0.54;
          doorR.position.x = 0.54;
          doctorRig.root.visible = false;
        } else {
          // Birth announced! Light calms to soft emerald/warm white, doors open, doctor steps out holding baby
          emergencyLightMat.color.set('#42c982');
          redPointLight.color.set('#7be0a8');
          redPointLight.intensity = 2.8;
          doorL.position.x = THREE.MathUtils.lerp(doorL.position.x, -1.08, 0.06);
          doorR.position.x = THREE.MathUtils.lerp(doorR.position.x, 1.08, 0.06);
          doctorRig.root.visible = true;
          doctorRig.root.position.z = THREE.MathUtils.lerp(doctorRig.root.position.z, -0.75, 0.05);
          updateCharacterAnimation(doctorRig, 'talk', elapsed);
          fatherHospRig.root.position.x = THREE.MathUtils.lerp(fatherHospRig.root.position.x, -0.72, 0.05);
          fatherHospRig.root.rotation.y = 0.82;
          updateCharacterAnimation(fatherHospRig, 'laugh', elapsed);
        }
      }
    },
    getCameraTarget: (step) => {
      switch (step) {
        case 'home_talk':
          return { pos: new THREE.Vector3(0.0, 1.65, 3.35), target: new THREE.Vector3(0, 1.05, -0.4) };
        case 'home_labour':
          return { pos: new THREE.Vector3(0.85, 1.55, 2.55), target: new THREE.Vector3(0.18, 1.05, -0.2) };
        case 'transit':
          return { pos: new THREE.Vector3(2.4, 2.55, 6.9), target: new THREE.Vector3(0, 1.25, -1.2) };
        case 'hospital_wait':
          return { pos: new THREE.Vector3(0.6, 1.85, 2.8), target: new THREE.Vector3(-0.35, 1.35, -1.6) };
        case 'hospital_birth':
        case 'select_baby':
          return { pos: new THREE.Vector3(0.3, 1.62, 1.95), target: new THREE.Vector3(-0.15, 1.22, -0.8) };
      }
    },
    dispose: () => {
      fatherHomeRig.dispose();
      motherHomeRig.dispose();
      fatherHospRig.dispose();
      doctorRig.dispose();
      disposeObj(root);
    },
  };
}
