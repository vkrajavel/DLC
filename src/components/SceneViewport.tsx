import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AppView,
  CameraPreset,
  CharacterAnimation,
  CharacterProfile,
  OpeningStep,
  TransportChoice,
  VehicleMode,
} from '../types/character';
import {
  CityController,
  createAutoRickshaw,
  createIndianCar,
  createIndianCityController,
} from '../engine/indianCityBuilder';
import { CityLandmark, CITY_HALF_SIZE, OCEAN_START_X } from '../data/cityLayout';
import { getInteriorSpec, InteriorInteractiveObject } from '../data/interiors';
import { buildInteriorScene, InteriorController } from '../engine/interiorBuilder';
import {
  MobileControlSettings,
  MobileInputState,
} from '../data/mobileControls';
import {
  buildCharacterRig,
  CharacterRig,
  updateCharacterAnimation,
} from '../engine/humanCharacterBuilder';
import {
  createOpeningSceneController,
  OpeningSceneController,
} from '../engine/openingScenes';
import {
  createContactShadowTexture,
  createPedestalTexture,
  createStudioBackdropTexture,
} from '../engine/proceduralTextures';

interface SceneViewportProps {
  mode: AppView;
  profile: CharacterProfile;
  animation: CharacterAnimation;
  cameraPreset: CameraPreset;
  cameraPresetTick: number;
  zoomDeltaTick: { delta: number; seq: number };
  openingStep: OpeningStep;
  transportChoice: TransportChoice;
  autoRotate: boolean;
  vehicleMode: VehicleMode;
  teleportTick: { x: number; z: number; seq: number };
  mobileInputRef: React.MutableRefObject<MobileInputState>;
  mobileSettings: MobileControlSettings;
  activeInterior: CityLandmark | null;
  interiorLightsOn: boolean;
  onWorldTelemetry: (data: {
    x: number;
    z: number;
    nearestLandmark: CityLandmark | null;
    nearestObject: InteriorInteractiveObject | null;
    nearExit: boolean;
  }) => void;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function getCreatorCameraPreset(
  preset: CameraPreset,
  isNewborn: boolean,
  age: number,
): { pos: THREE.Vector3; target: THREE.Vector3 } {
  if (isNewborn) {
    switch (preset) {
      case 'face':
        return { pos: new THREE.Vector3(0.0, 1.48, 0.52), target: new THREE.Vector3(0, 0.98, -0.14) };
      case 'side':
        return { pos: new THREE.Vector3(1.55, 1.45, 0.0), target: new THREE.Vector3(0, 0.86, 0) };
      case 'back':
        return { pos: new THREE.Vector3(0.0, 1.48, -1.5), target: new THREE.Vector3(0, 0.86, 0) };
      case 'front':
        return { pos: new THREE.Vector3(0.0, 1.52, 1.52), target: new THREE.Vector3(0, 0.86, 0) };
      default:
        return { pos: new THREE.Vector3(1.18, 1.62, 1.45), target: new THREE.Vector3(0, 0.85, -0.04) };
    }
  }

  const heightScale =
    age <= 5 ? 0.62 : age <= 12 ? 0.8 : age <= 17 ? 0.95 : 1.0;
  const centerY = 0.86 * heightScale;
  const headY = 1.52 * heightScale;
  const dist = 2.95 * (0.76 + heightScale * 0.24);

  switch (preset) {
    case 'face':
      return {
        pos: new THREE.Vector3(0.05, headY + 0.04, 0.86 * (0.85 + heightScale * 0.15)),
        target: new THREE.Vector3(0, headY, 0),
      };
    case 'side':
      return {
        pos: new THREE.Vector3(dist, centerY + 0.12, 0.08),
        target: new THREE.Vector3(0, centerY - 0.04, 0),
      };
    case 'back':
      return {
        pos: new THREE.Vector3(0.15, centerY + 0.18, -dist),
        target: new THREE.Vector3(0, centerY - 0.04, 0),
      };
    case 'front':
      return {
        pos: new THREE.Vector3(0, centerY + 0.14, dist),
        target: new THREE.Vector3(0, centerY - 0.04, 0),
      };
    default: // hero 3/4 view — slightly framed above bottom dock
      return {
        pos: new THREE.Vector3(dist * 0.48, centerY + 0.26, dist * 0.94),
        target: new THREE.Vector3(0, centerY - 0.16, 0),
      };
  }
}

export function SceneViewport({
  mode,
  profile,
  animation,
  cameraPreset,
  cameraPresetTick,
  zoomDeltaTick,
  openingStep,
  transportChoice,
  autoRotate,
  vehicleMode,
  teleportTick,
  mobileInputRef,
  mobileSettings,
  activeInterior,
  interiorLightsOn,
  onWorldTelemetry,
}: SceneViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced from React props without recreating WebGLRenderer
  const stateRef = useRef({
    mode,
    profile,
    animation,
    cameraPreset,
    openingStep,
    transportChoice,
    autoRotate,
    vehicleMode,
    mobileSettings,
    activeInterior,
    interiorLightsOn,
    onWorldTelemetry,
  });
  stateRef.current = {
    mode,
    profile,
    animation,
    cameraPreset,
    openingStep,
    transportChoice,
    autoRotate,
    vehicleMode,
    mobileSettings,
    activeInterior,
    interiorLightsOn,
    onWorldTelemetry,
  };

  const transitionRef = useRef({
    active: false,
    pos: new THREE.Vector3(1.4, 1.15, 2.8),
    target: new THREE.Vector3(0, 0.72, 0),
  });

  const rigRef = useRef<CharacterRig | null>(null);
  const worldPlayerRigRef = useRef<CharacterRig | null>(null);
  const worldPlayerRootRef = useRef<THREE.Group | null>(null);
  const worldAutoRef = useRef<THREE.Group | null>(null);
  const worldCarRef = useRef<THREE.Group | null>(null);
  const cityRef = useRef<CityController | null>(null);
  const interiorMountRef = useRef<THREE.Group | null>(null);
  const interiorCtrlRef = useRef<InteriorController | null>(null);
  const interiorPlayerPosRef = useRef({ x: 0, z: 5, yaw: Math.PI });
  const interiorStartTimeRef = useRef(0);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const studioGroupRef = useRef<THREE.Group | null>(null);
  const openingRef = useRef<OpeningSceneController | null>(null);
  const anisotropyRef = useRef<number>(4);
  const rebuildProfileKeyRef = useRef<string>('');
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const playerPosRef = useRef({ x: -122, z: -50, y: 0, vy: 0, yaw: 0 });
  const camOrbitRef = useRef({ yaw: -0.25, pitch: 0.38, pinchOffset: 1.0 });
  const attackTimerRef = useRef(0);
  const prevModeRef = useRef<AppView>(mode);

  // On-demand interior loader: mounts when entering, disposes cleanly on exit
  useEffect(() => {
    const mount = interiorMountRef.current;
    if (!mount) return;

    if (interiorCtrlRef.current) {
      mount.remove(interiorCtrlRef.current.root);
      interiorCtrlRef.current.dispose();
      interiorCtrlRef.current = null;
    }

    if (activeInterior) {
      const spec = getInteriorSpec(activeInterior);
      const ctrl = buildInteriorScene(activeInterior, spec, anisotropyRef.current);
      mount.add(ctrl.root);
      interiorCtrlRef.current = ctrl;
      interiorStartTimeRef.current = -1;

      const startZ = spec.depth / 2 - 2.4;
      interiorPlayerPosRef.current = { x: 0, z: startZ, yaw: Math.PI };

      if (worldPlayerRootRef.current) {
        mount.add(worldPlayerRootRef.current);
        worldPlayerRootRef.current.position.set(0, 0, startZ);
        worldPlayerRootRef.current.rotation.y = Math.PI;
      }

      camOrbitRef.current.yaw = 0;
      camOrbitRef.current.pitch = 0.48;
      if (controlsRef.current && cameraRef.current) {
        controlsRef.current.target.set(0, 1.4, -0.5);
        cameraRef.current.position.set(0, 6.2, spec.depth / 2 + 8.5);
        transitionRef.current.active = false;
      }
    } else if (cityRef.current && worldPlayerRootRef.current) {
      cityRef.current.root.add(worldPlayerRootRef.current);
      worldPlayerRootRef.current.position.set(
        playerPosRef.current.x,
        0,
        playerPosRef.current.z,
      );
      if (controlsRef.current && cameraRef.current) {
        controlsRef.current.target.set(
          playerPosRef.current.x,
          1.4,
          playerPosRef.current.z,
        );
        cameraRef.current.position.set(
          playerPosRef.current.x - 5,
          8.0,
          playerPosRef.current.z + 15,
        );
      }
    }
  }, [activeInterior]);

  // Handle fast-travel teleport from City Map
  useEffect(() => {
    if (teleportTick.seq === 0) return;
    playerPosRef.current.x = teleportTick.x;
    playerPosRef.current.z = teleportTick.z;
    if (worldPlayerRootRef.current) {
      worldPlayerRootRef.current.position.set(teleportTick.x, 0, teleportTick.z);
    }
    if (controlsRef.current && cameraRef.current) {
      controlsRef.current.target.set(teleportTick.x, 1.4, teleportTick.z);
      cameraRef.current.position.set(teleportTick.x, 8.5, teleportTick.z + 17);
    }
  }, [teleportTick]);

  // Trigger smooth camera preset transition
  useEffect(() => {
    const prevMode = prevModeRef.current;
    prevModeRef.current = mode;

    if (mode === 'world') {
      if (prevMode !== 'world' && controlsRef.current && cameraRef.current) {
        const px = playerPosRef.current.x;
        const pz = playerPosRef.current.z;
        controlsRef.current.target.set(px, 1.4, pz);
        cameraRef.current.position.set(px - 6, 8.2, pz + 16);
        transitionRef.current.active = false;
      }
      return;
    }

    const isOpening = mode === 'opening';
    if (isOpening && openingRef.current) {
      const t = openingRef.current.getCameraTarget(openingStep);
      transitionRef.current.pos.copy(t.pos);
      transitionRef.current.target.copy(t.target);
      transitionRef.current.active = true;
    } else {
      const isNewborn = profile.age <= 1;
      const t = getCreatorCameraPreset(cameraPreset, isNewborn, profile.age);
      transitionRef.current.pos.copy(t.pos);
      transitionRef.current.target.copy(t.target);
      transitionRef.current.active = true;
    }
  }, [mode, openingStep, cameraPreset, cameraPresetTick, profile.age <= 1]);

  // Zoom button handler
  useEffect(() => {
    if (!controlsRef.current || !cameraRef.current || zoomDeltaTick.seq === 0) return;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const offset = cam.position.clone().sub(ctrl.target);
    const len = offset.length();
    const nextLen = THREE.MathUtils.clamp(len + zoomDeltaTick.delta, ctrl.minDistance, ctrl.maxDistance);
    offset.setLength(nextLen);
    transitionRef.current.pos.copy(ctrl.target).add(offset);
    transitionRef.current.target.copy(ctrl.target);
    transitionRef.current.active = true;
  }, [zoomDeltaTick]);

  // Rebuild 3D character mesh whenever appearance/age/outfit changes
  useEffect(() => {
    if (!studioGroupRef.current) return;
    const key = JSON.stringify({
      g: profile.gender,
      a: profile.age,
      f: profile.face,
      s: profile.skin,
      h: profile.hair,
      b: profile.body,
      o: profile.outfit,
    });
    if (key === rebuildProfileKeyRef.current && rigRef.current) return;
    rebuildProfileKeyRef.current = key;

    const studio = studioGroupRef.current;
    if (rigRef.current) {
      studio.remove(rigRef.current.root);
      rigRef.current.dispose();
      rigRef.current = null;
    }

    const nextRig = buildCharacterRig(profile, anisotropyRef.current);
    studio.add(nextRig.root);
    rigRef.current = nextRig;

    // Also update player avatar inside the Open World city (force walking age >= 6 if newborn so exploration works)
    if (worldPlayerRootRef.current) {
      if (worldPlayerRigRef.current) {
        worldPlayerRootRef.current.remove(worldPlayerRigRef.current.root);
        worldPlayerRigRef.current.dispose();
      }
      const worldProfile = profile.age <= 1 ? { ...profile, age: 24 } : profile;
      const wRig = buildCharacterRig(worldProfile, anisotropyRef.current);
      worldPlayerRootRef.current.add(wRig.root);
      worldPlayerRigRef.current = wRig;
    }
  }, [profile]);

  // One-time WebGL setup & loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    anisotropyRef.current = renderer.capabilities.getMaxAnisotropy();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color('#0f141c');
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2('#0f141c', 0.042);
    sceneRef.current = scene;

    // Zero-dependency procedural studio environment reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      460,
    );
    camera.position.set(1.4, 1.15, 2.8);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: null as unknown as THREE.MOUSE,
      RIGHT: null as unknown as THREE.MOUSE,
    };
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    controls.minDistance = 0.52;
    controls.maxDistance = 8.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 0.72, 0);
    controls.addEventListener('start', () => {
      transitionRef.current.active = false;
    });
    controlsRef.current = controls;

    // 3-point warm/cool studio lighting rig
    const hemi = new THREE.HemisphereLight('#c8daf0', '#2a221c', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#ffecd2', 2.15);
    keyLight.position.set(3.2, 5.2, 3.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    const d = 3.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#7ea7d9', 0.75);
    fillLight.position.set(-4.0, 2.4, 2.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#f2bc6b', 1.15);
    rimLight.position.set(-1.5, 3.5, -4.0);
    scene.add(rimLight);

    // ===== Character Studio Stage Group =====
    const studioGroup = new THREE.Group();
    scene.add(studioGroup);
    studioGroupRef.current = studioGroup;

    // Clean photographic studio backdrop texture for creator mode (inZOI-style silver-slate)
    const studioBackdropTex = createStudioBackdropTexture();

    // Subtle light studio floor blending seamlessly into cyclorama
    const studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: '#8f9aa5', roughness: 0.92, metalness: 0.04 }),
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.y = -0.08;
    studioFloor.receiveShadow = true;
    studioGroup.add(studioFloor);

    // Sculpted cylindrical studio turntable pedestal
    const pedTex = createPedestalTexture(anisotropyRef.current);
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.14, 0.08, 48),
      [
        new THREE.MeshStandardMaterial({ color: '#6b7580', roughness: 0.42, metalness: 0.48 }),
        new THREE.MeshStandardMaterial({ map: pedTex, roughness: 0.55, metalness: 0.2 }),
        new THREE.MeshStandardMaterial({ color: '#58616c', roughness: 0.9 }),
      ],
    );
    pedestal.position.y = -0.04;
    pedestal.receiveShadow = true;
    studioGroup.add(pedestal);

    // Brushed brass trim ring around pedestal edge
    const trimRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.07, 0.012, 10, 64),
      new THREE.MeshStandardMaterial({ color: '#c99738', roughness: 0.3, metalness: 0.88 }),
    );
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = -0.002;
    studioGroup.add(trimRing);

    // Soft contact shadow directly under character feet
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 1.3),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.004;
    studioGroup.add(contactShadow);

    // Build initial character
    const initialRig = buildCharacterRig(stateRef.current.profile, anisotropyRef.current);
    studioGroup.add(initialRig.root);
    rigRef.current = initialRig;
    rebuildProfileKeyRef.current = JSON.stringify({
      g: stateRef.current.profile.gender,
      a: stateRef.current.profile.age,
      f: stateRef.current.profile.face,
      s: stateRef.current.profile.skin,
      h: stateRef.current.profile.hair,
      b: stateRef.current.profile.body,
      o: stateRef.current.profile.outfit,
    });

    // Build Opening Story scenes
    const openingCtrl = createOpeningSceneController(anisotropyRef.current);
    openingCtrl.root.visible = false;
    scene.add(openingCtrl.root);
    openingRef.current = openingCtrl;

    // Build 4 km x 4 km South Indian Coastal Open-World City
    const cityCtrl = createIndianCityController(anisotropyRef.current);
    cityCtrl.root.visible = false;
    scene.add(cityCtrl.root);
    cityRef.current = cityCtrl;

    // On-demand Interior container group
    const interiorMount = new THREE.Group();
    interiorMount.visible = false;
    scene.add(interiorMount);
    interiorMountRef.current = interiorMount;

    // Playable player root in Open World (switches between character avatar, Auto-Rickshaw, and Car)
    const worldPlayerRoot = new THREE.Group();
    worldPlayerRoot.position.set(playerPosRef.current.x, 0, playerPosRef.current.z);
    cityCtrl.root.add(worldPlayerRoot);
    worldPlayerRootRef.current = worldPlayerRoot;

    const worldProfile =
      stateRef.current.profile.age <= 1
        ? { ...stateRef.current.profile, age: 24 }
        : stateRef.current.profile;
    const initialWorldRig = buildCharacterRig(worldProfile, anisotropyRef.current);
    worldPlayerRoot.add(initialWorldRig.root);
    worldPlayerRigRef.current = initialWorldRig;

    const playerAuto = createAutoRickshaw();
    playerAuto.visible = false;
    worldPlayerRoot.add(playerAuto);
    worldAutoRef.current = playerAuto;

    const playerCar = createIndianCar('#c98821');
    playerCar.visible = false;
    worldPlayerRoot.add(playerCar);
    worldCarRef.current = playerCar;

    // Strictly touchscreen-only: no keyboard listeners registered

    // Position camera right away for initial mode
    if (stateRef.current.mode === 'opening') {
      const t = openingCtrl.getCameraTarget(stateRef.current.openingStep);
      camera.position.copy(t.pos);
      controls.target.copy(t.target);
    } else {
      const t = getCreatorCameraPreset(
        stateRef.current.cameraPreset,
        stateRef.current.profile.age <= 1,
        stateRef.current.profile.age,
      );
      camera.position.copy(t.pos);
      controls.target.copy(t.target);
    }
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Render loop (paced via afterDraw on software WebGL)
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync && gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const st = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    let lastTelemetry = 0;

    function tick() {
      if (disposed) return;
      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      const isOpening = st.mode === 'opening';
      const isWorld = st.mode === 'world';
      const inInterior = isWorld && st.activeInterior !== null && interiorCtrlRef.current !== null;

      studioGroup.visible = !isOpening && !isWorld;
      openingCtrl.root.visible = isOpening;
      cityCtrl.root.visible = isWorld && !inInterior;
      interiorMount.visible = inInterior;

      if (inInterior && interiorCtrlRef.current) {
        const ic = interiorCtrlRef.current;
        if (interiorStartTimeRef.current < 0) interiorStartTimeRef.current = elapsed;
        const insideElapsed = elapsed - interiorStartTimeRef.current;

        controls.enabled = false;
        controls.autoRotate = false;
        scene.background = bgColor.set('#12161f');
        (scene.fog as THREE.FogExp2).color.set('#12161f');
        (scene.fog as THREE.FogExp2).density = 0.015;
        hemi.color.set('#e8eef5');
        hemi.groundColor.set('#2a241e');
        hemi.intensity = st.interiorLightsOn ? 0.92 : 0.35;
        keyLight.intensity = st.interiorLightsOn ? 1.45 : 0.38;
        fillLight.color.set('#7ea7d9');
        fillLight.intensity = 0.55;
        rimLight.color.set('#f2bc6b');
        rimLight.intensity = 0.65;

        const wRig = worldPlayerRigRef.current;
        if (wRig) wRig.root.visible = true;
        if (worldAutoRef.current) worldAutoRef.current.visible = false;
        if (worldCarRef.current) worldCarRef.current.visible = false;

        const input = mobileInputRef.current;
        // Consume touch camera orbit & pinch zoom deltas
        camOrbitRef.current.yaw = THREE.MathUtils.clamp(
          camOrbitRef.current.yaw - input.cameraDeltaX * 0.0055,
          -0.95,
          0.95,
        );
        camOrbitRef.current.pitch = THREE.MathUtils.clamp(
          camOrbitRef.current.pitch + input.cameraDeltaY * 0.0045,
          0.22,
          1.05,
        );
        camOrbitRef.current.pinchOffset = THREE.MathUtils.clamp(
          camOrbitRef.current.pinchOffset - input.pinchDelta,
          0.65,
          1.6,
        );
        input.cameraDeltaX = 0;
        input.cameraDeltaY = 0;
        input.pinchDelta = 0;

        const isMoving = input.magnitude > 0.04;
        const isCrouching = input.crouch;
        const isSprinting = input.sprint && !isCrouching;

        if (input.jumpQueued && playerPosRef.current.y <= 0.01) {
          playerPosRef.current.vy = 6.4;
          input.jumpQueued = false;
        } else {
          input.jumpQueued = false;
        }
        if (input.attackQueued) {
          attackTimerRef.current = 0.34;
          input.attackQueued = false;
        }
        if (attackTimerRef.current > 0) {
          attackTimerRef.current = Math.max(0, attackTimerRef.current - delta);
        }

        // Simple gravity jump physics
        if (playerPosRef.current.y > 0 || playerPosRef.current.vy > 0) {
          playerPosRef.current.vy -= 18.5 * delta;
          playerPosRef.current.y += playerPosRef.current.vy * delta;
          if (playerPosRef.current.y <= 0) {
            playerPosRef.current.y = 0;
            playerPosRef.current.vy = 0;
          }
        }

        if (isMoving) {
          const sinY = Math.sin(camOrbitRef.current.yaw);
          const cosY = Math.cos(camOrbitRef.current.yaw);
          const fwdX = -sinY;
          const fwdZ = -cosY;
          const rightX = cosY;
          const rightZ = -sinY;
          let mx = fwdX * input.moveY + rightX * input.moveX;
          let mz = fwdZ * input.moveY + rightZ * input.moveX;
          const mLen = Math.hypot(mx, mz) || 1;
          mx /= mLen;
          mz /= mLen;
          const spd = (isSprinting ? 7.8 : isCrouching ? 3.1 : 5.4) * input.magnitude;
          const halfW = ic.spec.width / 2 - 1.1;
          const halfD = ic.spec.depth / 2 - 1.1;
          interiorPlayerPosRef.current.x = THREE.MathUtils.clamp(
            interiorPlayerPosRef.current.x + mx * spd * delta,
            -halfW,
            halfW,
          );
          interiorPlayerPosRef.current.z = THREE.MathUtils.clamp(
            interiorPlayerPosRef.current.z + mz * spd * delta,
            -halfD + 0.6,
            halfD,
          );
          const targetYaw = Math.atan2(mx, mz);
          let diff = targetYaw - interiorPlayerPosRef.current.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          interiorPlayerPosRef.current.yaw += diff * Math.min(1, delta * 12);
        }

        worldPlayerRoot.position.set(
          interiorPlayerPosRef.current.x,
          playerPosRef.current.y,
          interiorPlayerPosRef.current.z,
        );
        worldPlayerRoot.rotation.y = interiorPlayerPosRef.current.yaw;

        // Smooth interior spherical orbit camera
        const zoomFactor = st.mobileSettings.cameraZoom * camOrbitRef.current.pinchOffset;
        const camDist = THREE.MathUtils.clamp((ic.spec.depth * 0.62 + 5.5) * zoomFactor, 5.5, 22);
        const horiz = Math.cos(camOrbitRef.current.pitch) * camDist;
        const camX = interiorPlayerPosRef.current.x * 0.45 + Math.sin(camOrbitRef.current.yaw) * horiz;
        const camZ = Math.max(
          interiorPlayerPosRef.current.z * 0.35 + Math.cos(camOrbitRef.current.yaw) * horiz,
          ic.spec.depth / 2 + 1.2,
        );
        const camY = THREE.MathUtils.clamp(
          1.4 + Math.sin(camOrbitRef.current.pitch) * camDist,
          2.6,
          12.5,
        );
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camX, 8, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camY, 8, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camZ, 8, delta);
        controls.target.set(
          interiorPlayerPosRef.current.x * 0.45,
          1.4,
          interiorPlayerPosRef.current.z * 0.25,
        );
        camera.lookAt(controls.target);

        if (wRig) {
          const anim: CharacterAnimation =
            attackTimerRef.current > 0
              ? 'attack'
              : playerPosRef.current.y > 0.06
                ? 'jump'
                : isCrouching
                  ? 'crouch'
                  : isMoving
                    ? isSprinting
                      ? 'run'
                      : 'walk'
                    : 'idle';
          updateCharacterAnimation(wRig, anim, elapsed);
        }

        const { nearestObject, nearExit } = ic.update(
          insideElapsed,
          delta,
          interiorPlayerPosRef.current.x,
          interiorPlayerPosRef.current.z,
          st.interiorLightsOn,
        );

        if (elapsed - lastTelemetry > 0.14) {
          lastTelemetry = elapsed;
          st.onWorldTelemetry({
            x: playerPosRef.current.x,
            z: playerPosRef.current.z,
            nearestLandmark: st.activeInterior,
            nearestObject,
            nearExit,
          });
        }
      } else if (isWorld) {
        controls.enabled = false;
        controls.autoRotate = false;

        // Bright warm South Indian coastal daylight
        scene.background = bgColor.set('#89bddc');
        (scene.fog as THREE.FogExp2).color.set('#b8d4e3');
        (scene.fog as THREE.FogExp2).density = 0.0046;
        hemi.color.set('#dff0ff');
        hemi.groundColor.set('#807358');
        hemi.intensity = 1.05;
        keyLight.color.set('#fff1d4');
        keyLight.intensity = 2.0;
        fillLight.color.set('#89b4db');
        fillLight.intensity = 0.65;
        rimLight.color.set('#ffe4b5');
        rimLight.intensity = 0.75;

        // Toggle active player mesh between On Foot / Auto-Rickshaw / Car
        const wRig = worldPlayerRigRef.current;
        if (wRig) wRig.root.visible = st.vehicleMode === 'foot';
        if (worldAutoRef.current) worldAutoRef.current.visible = st.vehicleMode === 'auto';
        if (worldCarRef.current) worldCarRef.current.visible = st.vehicleMode === 'car';

        const input = mobileInputRef.current;
        // Consume touch camera orbit & pinch-zoom deltas exclusively from MobileControlsHUD
        camOrbitRef.current.yaw -= input.cameraDeltaX * 0.0065;
        camOrbitRef.current.pitch = THREE.MathUtils.clamp(
          camOrbitRef.current.pitch + input.cameraDeltaY * 0.005,
          0.14,
          1.12,
        );
        camOrbitRef.current.pinchOffset = THREE.MathUtils.clamp(
          camOrbitRef.current.pinchOffset - input.pinchDelta,
          0.55,
          1.8,
        );
        input.cameraDeltaX = 0;
        input.cameraDeltaY = 0;
        input.pinchDelta = 0;

        const isMoving = input.magnitude > 0.04;
        const isCrouching = st.vehicleMode === 'foot' && input.crouch;
        const isSprinting = input.sprint && !isCrouching;

        // Consume queued actions
        if (input.jumpQueued && st.vehicleMode === 'foot' && playerPosRef.current.y <= 0.01) {
          playerPosRef.current.vy = 7.2;
        }
        input.jumpQueued = false;

        if (input.attackQueued && st.vehicleMode === 'foot') {
          attackTimerRef.current = 0.34;
        }
        input.attackQueued = false;

        if (attackTimerRef.current > 0) {
          attackTimerRef.current = Math.max(0, attackTimerRef.current - delta);
        }

        // Jump vertical physics
        if (playerPosRef.current.y > 0 || playerPosRef.current.vy > 0) {
          playerPosRef.current.vy -= 18.5 * delta;
          playerPosRef.current.y += playerPosRef.current.vy * delta;
          if (playerPosRef.current.y <= 0) {
            playerPosRef.current.y = 0;
            playerPosRef.current.vy = 0;
          }
        }

        const prevX = playerPosRef.current.x;
        const prevZ = playerPosRef.current.z;

        const sinY = Math.sin(camOrbitRef.current.yaw);
        const cosY = Math.cos(camOrbitRef.current.yaw);
        const fwdX = -sinY;
        const fwdZ = -cosY;
        const rightX = cosY;
        const rightZ = -sinY;

        if (isMoving) {
          let moveX = fwdX * input.moveY + rightX * input.moveX;
          let moveZ = fwdZ * input.moveY + rightZ * input.moveX;
          const len = Math.hypot(moveX, moveZ) || 1;
          moveX /= len;
          moveZ /= len;

          const maxSpeed =
            st.vehicleMode === 'car'
              ? isSprinting
                ? 30
                : 22
              : st.vehicleMode === 'auto'
                ? isSprinting
                  ? 21
                  : 16
                : isSprinting
                  ? 12
                  : isCrouching
                    ? 3.4
                    : 6.8;
          const speed = maxSpeed * input.magnitude;

          playerPosRef.current.x = THREE.MathUtils.clamp(
            prevX + moveX * speed * delta,
            -CITY_HALF_SIZE + 12,
            OCEAN_START_X - 4,
          );
          playerPosRef.current.z = THREE.MathUtils.clamp(
            prevZ + moveZ * speed * delta,
            -CITY_HALF_SIZE + 12,
            CITY_HALF_SIZE - 12,
          );

          // Smooth character/vehicle rotation toward movement heading
          const moveYaw = Math.atan2(moveX, moveZ);
          const targetYaw = st.vehicleMode === 'foot' ? moveYaw : moveYaw + Math.PI;
          let diff = targetYaw - playerPosRef.current.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          playerPosRef.current.yaw += diff * Math.min(1, delta * (st.vehicleMode === 'foot' ? 12 : 7));
        }

        // Subtle forward lunge during melee attack
        if (attackTimerRef.current > 0.14 && st.vehicleMode === 'foot') {
          const lungeX = Math.sin(playerPosRef.current.yaw);
          const lungeZ = Math.cos(playerPosRef.current.yaw);
          playerPosRef.current.x = THREE.MathUtils.clamp(
            playerPosRef.current.x + lungeX * 3.8 * delta,
            -CITY_HALF_SIZE + 12,
            OCEAN_START_X - 4,
          );
          playerPosRef.current.z = THREE.MathUtils.clamp(
            playerPosRef.current.z + lungeZ * 3.8 * delta,
            -CITY_HALF_SIZE + 12,
            CITY_HALF_SIZE - 12,
          );
        }

        worldPlayerRoot.position.set(
          playerPosRef.current.x,
          st.vehicleMode === 'foot' ? playerPosRef.current.y : 0,
          playerPosRef.current.z,
        );
        worldPlayerRoot.rotation.y = playerPosRef.current.yaw;

        // Smooth third-person spherical follow camera driven by mobileSettings + touch drag/pinch
        const baseDist = st.vehicleMode === 'car' ? 21 : st.vehicleMode === 'auto' ? 17.5 : 14.5;
        const camDist = THREE.MathUtils.clamp(
          baseDist * st.mobileSettings.cameraZoom * camOrbitRef.current.pinchOffset,
          6.2,
          44,
        );
        const horizDist = Math.cos(camOrbitRef.current.pitch) * camDist;
        const desiredCamX = playerPosRef.current.x + Math.sin(camOrbitRef.current.yaw) * horizDist;
        const desiredCamZ = playerPosRef.current.z + Math.cos(camOrbitRef.current.yaw) * horizDist;
        const desiredCamY = THREE.MathUtils.clamp(
          1.8 + Math.sin(camOrbitRef.current.pitch) * camDist,
          2.2,
          28,
        );
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamX, 10, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamY, 10, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamZ, 10, delta);
        controls.target.set(
          playerPosRef.current.x,
          1.6 + (st.vehicleMode === 'foot' ? playerPosRef.current.y * 0.4 : 0.3),
          playerPosRef.current.z,
        );
        camera.lookAt(controls.target);

        if (wRig && st.vehicleMode === 'foot') {
          const anim: CharacterAnimation =
            attackTimerRef.current > 0
              ? 'attack'
              : playerPosRef.current.y > 0.06
                ? 'jump'
                : isCrouching
                  ? 'crouch'
                  : isMoving
                    ? isSprinting
                      ? 'run'
                      : 'walk'
                    : 'idle';
          updateCharacterAnimation(wRig, anim, elapsed);
        }

        const { nearestLandmark } = cityCtrl.update(
          elapsed,
          delta,
          playerPosRef.current.x,
          playerPosRef.current.z,
        );

        if (elapsed - lastTelemetry > 0.14) {
          lastTelemetry = elapsed;
          st.onWorldTelemetry({
            x: playerPosRef.current.x,
            z: playerPosRef.current.z,
            nearestLandmark,
            nearestObject: null,
            nearExit: false,
          });
        }
      } else if (isOpening) {
        controls.enabled = true;
        controls.autoRotate = false;
        controls.maxDistance = 12;
        controls.minDistance = 0.8;
        (scene.fog as THREE.FogExp2).density = 0.042;
        hemi.color.set('#c8daf0');
        hemi.groundColor.set('#2a221c');
        hemi.intensity = 0.85;
        keyLight.color.set('#ffecd2');
        keyLight.intensity = 2.15;
        fillLight.color.set('#7ea7d9');
        fillLight.intensity = 0.75;
        rimLight.color.set('#f2bc6b');
        rimLight.intensity = 1.15;
        openingCtrl.update(st.openingStep, st.transportChoice, elapsed, delta);
        if (st.openingStep === 'hospital_wait' || st.openingStep === 'hospital_birth' || st.openingStep === 'select_baby') {
          scene.background = bgColor.set('#1e262e');
          (scene.fog as THREE.FogExp2).color.set('#1e262e');
        } else if (st.openingStep === 'transit') {
          scene.background = bgColor.set('#0b111b');
          (scene.fog as THREE.FogExp2).color.set('#0b111b');
        } else {
          scene.background = bgColor.set('#1b1613');
          (scene.fog as THREE.FogExp2).color.set('#1b1613');
        }
      } else {
        controls.enabled = true;
        controls.maxDistance = 8.5;
        controls.minDistance = 0.52;
        controls.maxPolarAngle = Math.PI * 0.49;
        scene.background = studioBackdropTex;
        (scene.fog as THREE.FogExp2).color.set('#aeb8c2');
        (scene.fog as THREE.FogExp2).density = 0.022;
        hemi.color.set('#eef4fa');
        hemi.groundColor.set('#7a7d82');
        hemi.intensity = 1.05;
        keyLight.color.set('#fff5ea');
        keyLight.intensity = 1.85;
        fillLight.color.set('#b9d0ea');
        fillLight.intensity = 0.95;
        rimLight.color.set('#ffffff');
        rimLight.intensity = 1.25;
        controls.autoRotate = st.autoRotate && st.mode === 'creator';
        controls.autoRotateSpeed = 1.1;
        if (rigRef.current) {
          updateCharacterAnimation(rigRef.current, st.animation, elapsed);
        }
      }

      if (transitionRef.current.active) {
        _targetPos.copy(transitionRef.current.pos);
        _targetLook.copy(transitionRef.current.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 6.0, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 6.0, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 6.0, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 6.0, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 6.0, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 6.0, delta);
        if (
          camera.position.distanceTo(_targetPos) < 0.015 &&
          controls.target.distanceTo(_targetLook) < 0.015
        ) {
          transitionRef.current.active = false;
        }
      }

      if (controls.enabled) {
        controls.update();
      }
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      if (rigRef.current) rigRef.current.dispose();
      if (worldPlayerRigRef.current) worldPlayerRigRef.current.dispose();
      if (interiorCtrlRef.current) interiorCtrlRef.current.dispose();
      openingCtrl.dispose();
      cityCtrl.dispose();
      envTex.dispose();
      pedTex.dispose();
      studioBackdropTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full touch-none" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0a0d12]/95 text-[#f2efe9] z-20">
          <div className="text-center max-w-sm px-6">
            <h2 className="dtl-display text-xl font-semibold mb-2">Graphics Context Paused</h2>
            <p className="text-sm text-white/70">
              WebGL rendering was interrupted. Refresh the page to restore the 3D studio.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
