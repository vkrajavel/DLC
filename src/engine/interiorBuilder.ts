import * as THREE from 'three';
import { CityLandmark } from '../data/cityLayout';
import { BuildingInteriorSpec, InteriorInteractiveObject } from '../data/interiors';
import { createDefaultCharacter } from '../data/presets';
import {
  buildCharacterRig,
  CharacterRig,
  updateCharacterAnimation,
} from './humanCharacterBuilder';
import { createIndianCar } from './indianCityBuilder';
import { createTamilSignTexture } from './indianCityTextures';

export interface InteriorController {
  root: THREE.Group;
  spec: BuildingInteriorSpec;
  landmark: CityLandmark;
  doorProgress: number; // 0 closed -> 1 open
  update: (
    elapsed: number,
    delta: number,
    playerX: number,
    playerZ: number,
    lightsOn: boolean,
  ) => {
    nearestObject: InteriorInteractiveObject | null;
    nearExit: boolean;
  };
  dispose: () => void;
}

function disposeGroup(obj: THREE.Object3D) {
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

export function buildInteriorScene(
  landmark: CityLandmark,
  spec: BuildingInteriorSpec,
  anisotropy = 4,
): InteriorController {
  const root = new THREE.Group();
  const { width: W, depth: D, height: H } = spec;

  // Floor
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, D),
    new THREE.MeshStandardMaterial({ color: spec.floorColor, roughness: 0.65, metalness: 0.05 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: spec.wallColor, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#3b322b', roughness: 0.65 });

  // Back (-Z), Left (-X), Right (+X) walls
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.3), wallMat);
  backWall.position.set(0, H / 2, -D / 2);
  backWall.receiveShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, H, D), wallMat);
  leftWall.position.set(-W / 2, H / 2, 0);
  root.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, H, D), wallMat);
  rightWall.position.set(W / 2, H / 2, 0);
  root.add(rightWall);

  // Tamil + English welcome signboard inside back wall
  const signTex = createTamilSignTexture(landmark.tamilSign, landmark.name, landmark.signColor, anisotropy);
  const insideSign = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(7.5, W * 0.45), 1.9),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }),
  );
  insideSign.position.set(0, H - 1.25, -D / 2 + 0.18);
  root.add(insideSign);

  // Hinged double entrance doors at the South (+Z) entry edge (low walls so camera stays clear)
  const doorPivotL = new THREE.Group();
  doorPivotL.position.set(-1.35, 0, D / 2 - 0.1);
  const doorLeafL = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 2.5, 0.12),
    new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.55 }),
  );
  doorLeafL.position.set(0.65, 1.25, 0);
  doorPivotL.add(doorLeafL);
  root.add(doorPivotL);

  const doorPivotR = new THREE.Group();
  doorPivotR.position.set(1.35, 0, D / 2 - 0.1);
  const doorLeafR = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 2.5, 0.12),
    new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.55 }),
  );
  doorLeafR.position.set(-0.65, 1.25, 0);
  doorPivotR.add(doorLeafR);
  root.add(doorPivotR);

  // Exit floor mat
  const matMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 1.4),
    new THREE.MeshStandardMaterial({ color: '#b54338', roughness: 0.9 }),
  );
  matMesh.rotation.x = -Math.PI / 2;
  matMesh.position.set(0, 0.02, D / 2 - 1.1);
  root.add(matMesh);

  // Interior overhead practical lights (toggleable ON/OFF)
  const roomLightA = new THREE.PointLight(
    spec.templateId === 'cinema' ? '#6d82b5' : '#ffecd2',
    spec.templateId === 'cinema' ? 1.8 : 4.2,
    24,
    1.1,
  );
  roomLightA.position.set(-W * 0.22, H - 0.4, -D * 0.18);
  root.add(roomLightA);

  const roomLightB = new THREE.PointLight(
    spec.templateId === 'cinema' ? '#b57488' : '#ffe6ba',
    spec.templateId === 'cinema' ? 1.4 : 3.6,
    24,
    1.1,
  );
  roomLightB.position.set(W * 0.22, H - 0.4, D * 0.15);
  root.add(roomLightB);

  // Template-specific 3D furniture & architecture
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5a3a24', roughness: 0.65 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: '#2e4559', roughness: 0.88 });
  const counterMat = new THREE.MeshStandardMaterial({ color: '#454e57', roughness: 0.48 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e0ab3c', roughness: 0.25, metalness: 0.85 });

  let cinemaScreenMat: THREE.MeshBasicMaterial | null = null;

  switch (spec.templateId) {
    case 'home': {
      // Sofa + Coffee Table + TV
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 1.1), fabricMat);
      sofa.position.set(-3.2, 0.425, -1.2);
      sofa.castShadow = true;
      root.add(sofa);
      const coffee = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.48, 0.9), woodMat);
      coffee.position.set(-3.2, 0.24, 0.35);
      root.add(coffee);

      // Kitchen Granite Counter
      const counter = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.05, 1.1), counterMat);
      counter.position.set(5.2, 0.525, -5.6);
      root.add(counter);
      const fridge = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 2.2, 0.95),
        new THREE.MeshStandardMaterial({ color: '#dce4ea', roughness: 0.35, metalness: 0.2 }),
      );
      fridge.position.set(7.8, 1.1, -5.6);
      root.add(fridge);

      // Bedroom Bed
      const bed = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.62, 3.0),
        new THREE.MeshStandardMaterial({ color: '#9c4e55', roughness: 0.85 }),
      );
      bed.position.set(-5.8, 0.31, -5.6);
      root.add(bed);
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.25, 0.65),
        new THREE.MeshStandardMaterial({ color: '#f2ece1', roughness: 0.8 }),
      );
      pillow.position.set(-5.8, 0.72, -6.6);
      root.add(pillow);

      // Pooja Shelf + Glowing Brass Lamp
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 0.7), woodMat);
      shelf.position.set(0.2, 0.9, -7.2);
      root.add(shelf);
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.42, 10), goldMat);
      lamp.position.set(0.2, 2.0, -7.0);
      root.add(lamp);
      break;
    }

    case 'hospital': {
      // Reception Desk
      const desk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 1.2), counterMat);
      desk.position.set(0, 0.575, 1.2);
      root.add(desk);
      // Maternity Bassinet
      const crib = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.0, 2.1),
        new THREE.MeshStandardMaterial({ color: '#e6f0f5', roughness: 0.45 }),
      );
      crib.position.set(-6.2, 0.5, -4.6);
      root.add(crib);
      // Pharmacy counter & shelves
      const pharm = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.1), new THREE.MeshStandardMaterial({ color: '#276b78', roughness: 0.5 }));
      pharm.position.set(6.4, 0.55, -4.2);
      root.add(pharm);
      break;
    }

    case 'school': {
      // Green Blackboard
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, 2.1, 0.16),
        new THREE.MeshStandardMaterial({ color: '#1d4732', roughness: 0.8 }),
      );
      board.position.set(-4.2, 2.1, -D / 2 + 0.22);
      root.add(board);
      // Student benches
      for (let r = 0; r < 2; r++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.82, 0.72), woodMat);
        b.position.set(-4.5, 0.41, -3.2 + r * 2.4);
        root.add(b);
      }
      // Library Bookshelf
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 0.8), woodMat);
      shelf.position.set(6.2, 1.3, -5.6);
      root.add(shelf);
      // Computer Lab desks
      const labDesk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, 1.0), counterMat);
      labDesk.position.set(5.5, 0.425, 1.2);
      root.add(labDesk);
      break;
    }

    case 'store': {
      // Billing Counter
      const desk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.1, 1.2), counterMat);
      desk.position.set(0, 0.55, -3.4);
      root.add(desk);
      // Stocked colourful shelves
      const colors = ['#c9553b', '#387a53', '#d49a2a', '#2e5d8c'];
      [-5.6, 5.6].forEach((sx, si) => {
        const rack = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 2.4, 5.8),
          new THREE.MeshStandardMaterial({ color: colors[si % colors.length], roughness: 0.7 }),
        );
        rack.position.set(sx, 1.2, -0.8);
        root.add(rack);
      });
      break;
    }

    case 'cafe': {
      // Tea / Food Service Counter + Boiler
      const counter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 1.3), counterMat);
      counter.position.set(0, 0.575, -3.2);
      root.add(counter);
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.95, 14), goldMat);
      boiler.position.set(-1.6, 1.62, -3.2);
      root.add(boiler);
      // Dining Tables
      [-4.2, 4.2].forEach((tx) => {
        const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.82, 1.3), woodMat);
        tbl.position.set(tx, 0.41, 1.4);
        root.add(tbl);
      });
      break;
    }

    case 'garage': {
      // Featured Showroom / Service Car right inside the building!
      const car = createIndianCar('#c9382c');
      car.position.set(-3.2, 0, -2.0);
      car.rotation.y = 0.55;
      root.add(car);
      // Tool rack wall
      const rack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.5, 0.45), new THREE.MeshStandardMaterial({ color: '#b53a2e', roughness: 0.55 }));
      rack.position.set(6.8, 1.25, -5.8);
      root.add(rack);
      break;
    }

    case 'cinema': {
      // Giant Glowing Movie Screen
      cinemaScreenMat = new THREE.MeshBasicMaterial({ color: '#7ea8d8' });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 4.6), cinemaScreenMat);
      screen.position.set(0, 3.1, -D / 2 + 0.25);
      root.add(screen);
      // Tiered Red Seats
      const seatMat = new THREE.MeshStandardMaterial({ color: '#8f222c', roughness: 0.85 });
      for (let r = 0; r < 3; r++) {
        const row = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.95, 1.2), seatMat);
        row.position.set(0, 0.48 + r * 0.25, 0.5 + r * 2.2);
        root.add(row);
      }
      break;
    }

    case 'mahal': {
      // Grand Wedding Stage
      const stage = new THREE.Mesh(
        new THREE.BoxGeometry(12, 0.85, 5.2),
        new THREE.MeshStandardMaterial({ color: '#8f2238', roughness: 0.65 }),
      );
      stage.position.set(0, 0.425, -6.2);
      root.add(stage);
      [-4.2, 4.2].forEach((px) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 4.6, 12), goldMat);
        col.position.set(px, 2.3, -4.1);
        root.add(col);
      });
      break;
    }

    case 'temple': {
      // Inner sanctum & brass bell
      const sanctum = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 3.8, 4.2),
        new THREE.MeshStandardMaterial({ color: '#786858', roughness: 0.85 }),
      );
      sanctum.position.set(0, 1.9, -7.1);
      root.add(sanctum);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.85, 14), goldMat);
      bell.position.set(0, 3.4, -3.5);
      root.add(bell);
      break;
    }

    case 'church': {
      const altar = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.2, 1.8), new THREE.MeshStandardMaterial({ color: '#ebe6dc', roughness: 0.6 }));
      altar.position.set(0, 0.6, -5.8);
      root.add(altar);
      const cV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.6, 0.25), goldMat);
      cV.position.set(0, 3.1, -6.8);
      const cH = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 0.25), goldMat);
      cH.position.set(0, 3.5, -6.8);
      root.add(cV, cH);
      [-3.8, 3.8].forEach((px) => {
        for (let r = 0; r < 3; r++) {
          const pew = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 0.65), woodMat);
          pew.position.set(px, 0.45, -1.5 + r * 2.4);
          root.add(pew);
        }
      });
      break;
    }

    case 'mosque': {
      const mihrab = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3.6, 16, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#1f6e49', roughness: 0.55 }));
      mihrab.rotation.y = Math.PI;
      mihrab.position.set(0, 1.8, -D / 2 + 0.35);
      root.add(mihrab);
      for (let i = -1; i <= 1; i++) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), goldMat);
        lamp.position.set(i * 4.5, 3.6, -2.5);
        root.add(lamp);
      }
      break;
    }

    default: {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 1.2), counterMat);
      desk.position.set(0, 0.575, -2.8);
      root.add(desk);
      [-5.2, 5.2].forEach((bx) => {
        const bench = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.55, 0.9), woodMat);
        bench.position.set(bx, 0.275, 2.2);
        root.add(bench);
      });
    }
  }

  // Interactive object floor marker rings
  const ringGeo = new THREE.RingGeometry(0.68, 0.86, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#d99b26',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  });
  const rings: THREE.Mesh[] = [];
  spec.objects.forEach((obj) => {
    const r = new THREE.Mesh(ringGeo, ringMat);
    r.position.set(obj.x, 0.04, obj.z);
    root.add(r);
    rings.push(r);
  });

  // Resident / Staff NPC inside the building
  const npcProfile = createDefaultCharacter(
    spec.npcRole === 'Duty Doctor' || spec.npcRole === 'Family' ? 'female' : 'male',
    36,
  );
  npcProfile.outfit.primaryColor = spec.npcOutfitColor;
  const npcRig: CharacterRig = buildCharacterRig(npcProfile, anisotropy);
  npcRig.root.position.set(spec.npcX, 0, spec.npcZ);
  root.add(npcRig.root);

  void trimMat;

  let doorProgress = 0;

  return {
    root,
    spec,
    landmark,
    get doorProgress() {
      return doorProgress;
    },
    update: (elapsed, delta, playerX, playerZ, lightsOn) => {
      // Smoothly animate double doors open on entry and near exit
      const distExit = Math.hypot(playerX - 0, playerZ - (D / 2 - 1.5));
      const targetDoor = elapsed < 1.8 || distExit < 3.4 ? 1 : 0;
      doorProgress = THREE.MathUtils.damp(doorProgress, targetDoor, 5.5, delta);
      doorPivotL.rotation.y = -doorProgress * 1.45;
      doorPivotR.rotation.y = doorProgress * 1.45;

      // Toggle interior lights
      roomLightA.intensity = lightsOn ? (spec.templateId === 'cinema' ? 1.8 : 4.2) : 0.35;
      roomLightB.intensity = lightsOn ? (spec.templateId === 'cinema' ? 1.4 : 3.6) : 0.25;

      // Gentle shimmer on cinema screen
      if (cinemaScreenMat) {
        const hue = (0.55 + Math.sin(elapsed * 0.6) * 0.08) % 1;
        cinemaScreenMat.color.setHSL(hue, 0.45, 0.58);
      }

      // Pulse interactive rings subtly
      const s = 1 + Math.sin(elapsed * 3.0) * 0.06;
      rings.forEach((r) => r.scale.set(s, s, s));

      // Idle NPC
      updateCharacterAnimation(npcRig, 'talk', elapsed);

      // Find nearest interactive object inside
      let nearestObject: InteriorInteractiveObject | null = null;
      let best = 3.2 * 3.2;
      for (const obj of spec.objects) {
        const dSq = (obj.x - playerX) ** 2 + (obj.z - playerZ) ** 2;
        if (dSq < best) {
          best = dSq;
          nearestObject = obj;
        }
      }

      return { nearestObject, nearExit: distExit < 3.2 };
    },
    dispose: () => {
      npcRig.dispose();
      disposeGroup(root);
    },
  };
}
