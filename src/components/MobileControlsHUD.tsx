import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Car,
  Compass,
  DoorClosed,
  DoorOpen,
  Hand,
  LogOut,
  Minus,
  Plus,
  Swords,
  Zap,
} from 'lucide-react';
import {
  MobileControlSettings,
  MobileInputState,
} from '../data/mobileControls';
import { VehicleMode } from '../types/character';
import { CityLandmark } from '../data/cityLayout';
import { InteriorInteractiveObject } from '../data/interiors';

interface MobileControlsHUDProps {
  settings: MobileControlSettings;
  inputRef: React.MutableRefObject<MobileInputState>;
  vehicleMode: VehicleMode;
  activeInterior: CityLandmark | null;
  nearestLandmark: CityLandmark | null;
  nearestObject: InteriorInteractiveObject | null;
  nearExit: boolean;
  onJump: () => void;
  onAttack: () => void;
  onInteract: () => void;
  onEnterVehicle: (mode: 'auto' | 'car') => void;
  onExitVehicle: () => void;
  onAdjustZoom: (delta: number) => void;
}

const DEADZONE = 0.08;

export function MobileControlsHUD({
  settings,
  inputRef,
  vehicleMode,
  activeInterior,
  nearestLandmark,
  nearestObject,
  nearExit,
  onJump,
  onAttack,
  onInteract,
  onEnterVehicle,
  onExitVehicle,
  onAdjustZoom,
}: MobileControlsHUDProps) {
  const {
    joystickSide,
    joystickMode,
    joystickSize,
    joystickOpacity,
    joystickOffsetX,
    joystickOffsetY,
    moveSensitivity,
    cameraSensitivity,
    invertCameraY,
    buttonSize,
  } = settings;

  const isLeft = joystickSide === 'left';
  const radius = joystickSize / 2;
  const knobSize = Math.round(joystickSize * 0.42);
  const maxTravel = Math.max(18, radius - knobSize / 2 + 4);

  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [joyActive, setJoyActive] = useState(false);
  const [floatingCenter, setFloatingCenter] = useState<{ x: number; y: number } | null>(null);
  const [sprintActive, setSprintActive] = useState(false);
  const [crouchActive, setCrouchActive] = useState(false);
  const [vehiclePickerOpen, setVehiclePickerOpen] = useState(false);

  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const fixedBaseRef = useRef<HTMLDivElement | null>(null);
  const camPointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastPinchDistRef = useRef<number | null>(null);

  // Clear crouch when entering a vehicle or sprint when entering interior
  useEffect(() => {
    if (vehicleMode !== 'foot' && crouchActive) {
      setCrouchActive(false);
      inputRef.current.crouch = false;
    }
    if (vehicleMode !== 'foot') {
      setVehiclePickerOpen(false);
    }
  }, [vehicleMode, crouchActive, inputRef]);

  // Reset analog vector if unmounted
  useEffect(() => {
    return () => {
      inputRef.current.moveX = 0;
      inputRef.current.moveY = 0;
      inputRef.current.magnitude = 0;
      inputRef.current.cameraDeltaX = 0;
      inputRef.current.cameraDeltaY = 0;
      inputRef.current.pinchDelta = 0;
    };
  }, [inputRef]);

  const updateJoystickVector = (clientX: number, clientY: number) => {
    const ox = joyOriginRef.current.x;
    const oy = joyOriginRef.current.y;
    const rawDx = clientX - ox;
    const rawDy = clientY - oy;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(dist, maxTravel);
    const angle = Math.atan2(rawDy, rawDx);
    const dx = Math.cos(angle) * clampedDist;
    const dy = Math.sin(angle) * clampedDist;

    setKnobOffset({ x: dx, y: dy });

    const normMag = Math.min(1, (clampedDist / maxTravel) * moveSensitivity);
    if (normMag < DEADZONE) {
      inputRef.current.moveX = 0;
      inputRef.current.moveY = 0;
      inputRef.current.magnitude = 0;
      return;
    }

    const scaledX = (dx / maxTravel) * moveSensitivity;
    const scaledY = (-dy / maxTravel) * moveSensitivity;
    const vecLen = Math.hypot(scaledX, scaledY);
    if (vecLen > 1) {
      inputRef.current.moveX = scaledX / vecLen;
      inputRef.current.moveY = scaledY / vecLen;
      inputRef.current.magnitude = 1;
    } else {
      inputRef.current.moveX = scaledX;
      inputRef.current.moveY = scaledY;
      inputRef.current.magnitude = vecLen;
    }
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    setJoyActive(false);
    setKnobOffset({ x: 0, y: 0 });
    setFloatingCenter(null);
    inputRef.current.moveX = 0;
    inputRef.current.moveY = 0;
    inputRef.current.magnitude = 0;
  };

  const handleFixedJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = fixedBaseRef.current?.getBoundingClientRect();
    if (!rect) return;
    joyPointerIdRef.current = e.pointerId;
    joyOriginRef.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    setJoyActive(true);
    updateJoystickVector(e.clientX, e.clientY);
  };

  const handleFloatingZoneDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerIdRef.current = e.pointerId;
    joyOriginRef.current = { x: e.clientX, y: e.clientY };
    setFloatingCenter({ x: e.clientX, y: e.clientY });
    setJoyActive(true);
    setKnobOffset({ x: 0, y: 0 });
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystickVector(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    resetJoystick();
  };

  // Dedicated touch camera rotation + 2-finger pinch zoom pad
  const handleCamDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    camPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (camPointersRef.current.size === 2) {
      const pts = Array.from(camPointersRef.current.values());
      lastPinchDistRef.current = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
  };

  const handleCamMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const prev = camPointersRef.current.get(e.pointerId);
    if (!prev) return;
    e.stopPropagation();
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    camPointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (camPointersRef.current.size === 1) {
      const ySign = invertCameraY ? -1 : 1;
      inputRef.current.cameraDeltaX += dx * cameraSensitivity;
      inputRef.current.cameraDeltaY += dy * cameraSensitivity * ySign;
    } else if (camPointersRef.current.size === 2) {
      const pts = Array.from(camPointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDistRef.current !== null) {
        const diff = dist - lastPinchDistRef.current;
        inputRef.current.pinchDelta += diff * 0.003;
      }
      lastPinchDistRef.current = dist;
    }
  };

  const handleCamUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!camPointersRef.current.has(e.pointerId)) return;
    e.stopPropagation();
    camPointersRef.current.delete(e.pointerId);
    if (camPointersRef.current.size < 2) {
      lastPinchDistRef.current = null;
    }
  };

  const toggleSprint = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const next = !sprintActive;
    setSprintActive(next);
    inputRef.current.sprint = next;
    if (next && crouchActive) {
      setCrouchActive(false);
      inputRef.current.crouch = false;
    }
  };

  const toggleCrouch = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (vehicleMode !== 'foot') return;
    const next = !crouchActive;
    setCrouchActive(next);
    inputRef.current.crouch = next;
    if (next && sprintActive) {
      setSprintActive(false);
      inputRef.current.sprint = false;
    }
  };

  const triggerJump = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (vehicleMode !== 'foot') return;
    if (crouchActive) {
      setCrouchActive(false);
      inputRef.current.crouch = false;
    }
    inputRef.current.jumpQueued = true;
    onJump();
  };

  const triggerAttack = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (vehicleMode !== 'foot') return;
    inputRef.current.attackQueued = true;
    onAttack();
  };

  const canInteract = Boolean(
    activeInterior ? nearestObject || nearExit : nearestLandmark,
  );
  const interactLabel = activeInterior
    ? nearestObject
      ? nearestObject.label.split(' ')[0]
      : nearExit
        ? 'Exit'
        : 'Exit'
    : nearestLandmark
      ? 'Enter'
      : 'Interact';

  const InteractIcon = activeInterior
    ? nearestObject
      ? Hand
      : DoorClosed
    : nearestLandmark
      ? DoorOpen
      : Hand;

  const btnStyle: React.CSSProperties = {
    width: `${buttonSize}px`,
    height: `${buttonSize}px`,
  };

  const smallBtnSize = Math.round(buttonSize * 0.84);
  const smallBtnStyle: React.CSSProperties = {
    width: `${smallBtnSize}px`,
    height: `${smallBtnSize}px`,
  };

  const renderJoystickRing = (xStyle?: React.CSSProperties) => (
    <div
      ref={joystickMode === 'fixed' ? fixedBaseRef : undefined}
      style={{
        width: `${joystickSize}px`,
        height: `${joystickSize}px`,
        opacity: joyActive ? Math.min(1, joystickOpacity + 0.1) : joystickOpacity,
        ...xStyle,
      }}
      className={`dtl-touch-surface rounded-full border-2 flex items-center justify-center relative transition-colors ${
        joyActive
          ? sprintActive
            ? 'border-[#f5c049] bg-[#0e131b]/70 shadow-[0_0_24px_rgba(217,155,38,0.45)]'
            : 'border-[#d99b26] bg-[#0e131b]/65'
          : 'border-white/28 bg-[#0e131b]/48'
      }`}
    >
      {/* Inner deadzone guide ring */}
      <div
        className="rounded-full border border-white/14 pointer-events-none"
        style={{
          width: `${Math.round(joystickSize * 0.56)}px`,
          height: `${Math.round(joystickSize * 0.56)}px`,
        }}
      />
      {/* Directional notches */}
      <span className="absolute top-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />
      <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />
      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />
      <span className="absolute right-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-white/35 pointer-events-none" />

      {/* Movable thumb puck */}
      <div
        style={{
          width: `${knobSize}px`,
          height: `${knobSize}px`,
          transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
        }}
        className={`absolute rounded-full border-2 pointer-events-none flex items-center justify-center ${
          joyActive
            ? 'bg-[#d99b26] border-[#fff0c4] shadow-lg'
            : 'bg-white/24 border-white/60 shadow'
        }`}
      >
        <div
          className={`w-2.5 h-2.5 rounded-full ${
            joyActive ? 'bg-[#0a0d12]/70' : 'bg-white/60'
          }`}
        />
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-10 pointer-events-none dtl-touch-surface">
      {/* Camera Touch Orbit + Pinch-Zoom Zone (opposite half from joystick) */}
      <div
        onPointerDown={handleCamDown}
        onPointerMove={handleCamMove}
        onPointerUp={handleCamUp}
        onPointerCancel={handleCamUp}
        style={{
          [isLeft ? 'right' : 'left']: 0,
          [isLeft ? 'left' : 'right']: '44%',
        }}
        className="fixed top-[56px] bottom-0 pointer-events-auto dtl-touch-surface"
        aria-label="Touch camera look area"
      />

      {/* Floating Joystick Capture Zone (joystick half of screen) */}
      {joystickMode === 'floating' && (
        <div
          onPointerDown={handleFloatingZoneDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          style={{
            [isLeft ? 'left' : 'right']: 0,
            [isLeft ? 'right' : 'left']: '56%',
          }}
          className="fixed top-[56px] bottom-0 pointer-events-auto dtl-touch-surface z-20"
          aria-label="Floating movement joystick area"
        >
          {floatingCenter ? (
            <div
              className="fixed pointer-events-none"
              style={{
                left: `${floatingCenter.x - radius}px`,
                top: `${floatingCenter.y - radius}px`,
              }}
            >
              {renderJoystickRing()}
            </div>
          ) : (
            <div
              className="fixed pointer-events-none flex flex-col items-center gap-1"
              style={{
                [isLeft ? 'left' : 'right']: `${joystickOffsetX}px`,
                bottom: `${joystickOffsetY}px`,
                opacity: Math.max(0.28, joystickOpacity * 0.55),
              }}
            >
              <div
                style={{ width: `${joystickSize * 0.72}px`, height: `${joystickSize * 0.72}px` }}
                className="rounded-full border border-dashed border-white/45 flex items-center justify-center"
              >
                <span className="text-[10px] font-medium text-white/75 tracking-wide">
                  Touch Move
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Fixed Virtual Circular Joystick */}
      {joystickMode === 'fixed' && (
        <div
          onPointerDown={handleFixedJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          style={{
            [isLeft ? 'left' : 'right']: `${joystickOffsetX}px`,
            bottom: `${joystickOffsetY}px`,
            padding: '18px',
            margin: '-18px',
          }}
          className="fixed z-20 pointer-events-auto dtl-touch-surface flex items-center justify-center"
          aria-label="Virtual movement joystick"
        >
          {renderJoystickRing()}
        </div>
      )}

      {/* Quick Camera Zoom Buttons (placed near action edge below minimap) */}
      <div
        className="fixed z-20 pointer-events-auto flex flex-col gap-1.5 dtl-touch-surface"
        style={{
          [isLeft ? 'right' : 'left']: `${joystickOffsetX}px`,
          top: '186px',
          opacity: Math.max(0.45, joystickOpacity),
        }}
      >
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onAdjustZoom(-0.15);
          }}
          aria-label="Zoom camera in"
          className="w-9 h-9 rounded-full bg-[#0e131b]/88 border border-white/22 text-[#f2efe9] flex items-center justify-center active:bg-[#d99b26] active:text-[#0a0d12] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onAdjustZoom(0.15);
          }}
          aria-label="Zoom camera out"
          className="w-9 h-9 rounded-full bg-[#0e131b]/88 border border-white/22 text-[#f2efe9] flex items-center justify-center active:bg-[#d99b26] active:text-[#0a0d12] cursor-pointer"
        >
          <Minus className="w-4 h-4" />
        </button>
      </div>

      {/* Action Buttons Cluster (opposite side from joystick) */}
      <div
        style={{
          [isLeft ? 'right' : 'left']: `${joystickOffsetX}px`,
          bottom: `${joystickOffsetY}px`,
          opacity: joystickOpacity,
        }}
        className="fixed z-20 pointer-events-auto flex flex-col items-end gap-2 dtl-touch-surface"
      >
        {/* Optional Auto / Car selection strip when tapping Enter Vehicle */}
        {vehiclePickerOpen && vehicleMode === 'foot' && !activeInterior && (
          <div className="flex items-center gap-1.5 p-1 rounded-full bg-[#0e131b]/95 border border-[#d99b26]/65 shadow-xl">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onEnterVehicle('auto');
                setVehiclePickerOpen(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#d99b26] text-[#0a0d12] active:scale-95 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              Auto
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onEnterVehicle('car');
                setVehiclePickerOpen(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/14 text-[#f2efe9] active:bg-[#d99b26] active:text-[#0a0d12] cursor-pointer"
            >
              <Car className="w-3.5 h-3.5" />
              Car
            </button>
          </div>
        )}

        {/* Top Row: Interact + Vehicle Enter/Exit + Sprint */}
        <div className="flex items-center gap-2">
          {/* Context-sensitive Interact Button (Doors / Objects / Exit) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            style={smallBtnStyle}
            aria-label={interactLabel}
            className={`rounded-full border-2 flex flex-col items-center justify-center active:scale-92 transition-transform cursor-pointer ${
              canInteract
                ? 'bg-[#d99b26] border-[#fff0c4] text-[#0a0d12] shadow-lg'
                : 'bg-[#0e131b]/82 border-white/24 text-white/60'
            }`}
          >
            <InteractIcon className="w-4 h-4" />
            <span className="text-[9px] font-bold leading-none mt-0.5 truncate max-w-[90%]">
              {interactLabel}
            </span>
          </button>

          {/* Enter / Exit Vehicle (hidden only inside interiors) */}
          {!activeInterior && (
            vehicleMode === 'foot' ? (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setVehiclePickerOpen((open) => !open);
                }}
                style={smallBtnStyle}
                aria-label="Enter vehicle"
                className={`rounded-full border-2 flex flex-col items-center justify-center active:scale-92 transition-transform cursor-pointer ${
                  vehiclePickerOpen
                    ? 'bg-[#d99b26] border-[#fff0c4] text-[#0a0d12]'
                    : 'bg-[#0e131b]/85 border-white/26 text-[#f2efe9]'
                }`}
              >
                <Car className="w-4 h-4" />
                <span className="text-[9px] font-semibold leading-none mt-0.5">
                  Drive
                </span>
              </button>
            ) : (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onExitVehicle();
                }}
                style={smallBtnStyle}
                aria-label="Exit vehicle"
                className="rounded-full border-2 bg-[#8f2e28] border-[#f2a39e] text-[#f2efe9] flex flex-col items-center justify-center active:scale-92 transition-transform cursor-pointer shadow-lg"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-[9px] font-semibold leading-none mt-0.5">
                  Exit
                </span>
              </button>
            )
          )}

          {/* Sprint / Boost Toggle */}
          <button
            type="button"
            onPointerDown={toggleSprint}
            style={smallBtnStyle}
            aria-label="Toggle sprint"
            className={`rounded-full border-2 flex flex-col items-center justify-center active:scale-92 transition-transform cursor-pointer ${
              sprintActive
                ? 'bg-[#d99b26] border-[#fff0c4] text-[#0a0d12] shadow-lg'
                : 'bg-[#0e131b]/85 border-white/26 text-[#f2efe9]'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span className="text-[9px] font-semibold leading-none mt-0.5">
              Sprint
            </span>
          </button>
        </div>

        {/* Bottom Primary Row: Crouch + Attack + Jump */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onPointerDown={toggleCrouch}
            disabled={vehicleMode !== 'foot'}
            style={smallBtnStyle}
            aria-label="Toggle crouch"
            className={`rounded-full border-2 flex flex-col items-center justify-center active:scale-92 transition-transform ${
              vehicleMode !== 'foot'
                ? 'opacity-35 bg-[#0e131b]/60 border-white/15 text-white/40 cursor-not-allowed'
                : crouchActive
                  ? 'bg-[#d99b26] border-[#fff0c4] text-[#0a0d12] cursor-pointer shadow-lg'
                  : 'bg-[#0e131b]/85 border-white/26 text-[#f2efe9] cursor-pointer'
            }`}
          >
            <ArrowDown className="w-4 h-4" />
            <span className="text-[9px] font-semibold leading-none mt-0.5">
              Crouch
            </span>
          </button>

          <button
            type="button"
            onPointerDown={triggerAttack}
            disabled={vehicleMode !== 'foot'}
            style={btnStyle}
            aria-label="Attack"
            className={`rounded-full border-2 flex flex-col items-center justify-center active:scale-90 transition-transform ${
              vehicleMode !== 'foot'
                ? 'opacity-35 bg-[#0e131b]/60 border-white/15 text-white/40 cursor-not-allowed'
                : 'bg-[#7d2c26]/92 border-[#f29f96] text-[#f2efe9] cursor-pointer shadow-lg'
            }`}
          >
            <Swords className="w-5 h-5" />
            <span className="text-[9px] font-bold leading-none mt-0.5">
              Attack
            </span>
          </button>

          <button
            type="button"
            onPointerDown={triggerJump}
            disabled={vehicleMode !== 'foot'}
            style={btnStyle}
            aria-label="Jump"
            className={`rounded-full border-2 flex flex-col items-center justify-center active:scale-90 transition-transform ${
              vehicleMode !== 'foot'
                ? 'opacity-35 bg-[#0e131b]/60 border-white/15 text-white/40 cursor-not-allowed'
                : 'bg-[#0e131b]/90 border-[#d99b26] text-[#f5d07a] cursor-pointer shadow-lg'
            }`}
          >
            <ArrowUp className="w-5 h-5" />
            <span className="text-[9px] font-bold leading-none mt-0.5">
              Jump
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
