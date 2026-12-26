export type JoystickSide = 'left' | 'right';
export type JoystickMode = 'fixed' | 'floating';

export interface MobileControlSettings {
  joystickSide: JoystickSide;
  joystickMode: JoystickMode;
  joystickSize: number; // px diameter (84 - 172)
  joystickOpacity: number; // 0.25 - 1.0
  joystickOffsetX: number; // px from edge (8 - 110)
  joystickOffsetY: number; // px from bottom (8 - 110)
  moveSensitivity: number; // 0.4 - 2.0
  cameraSensitivity: number; // 0.3 - 2.5
  invertCameraY: boolean;
  cameraZoom: number; // 0.65 - 1.65 (higher = zoomed out further)
  buttonSize: number; // px diameter (40 - 72)
}

export interface MobileInputState {
  moveX: number; // -1 (left) to +1 (right)
  moveY: number; // -1 (backward) to +1 (forward)
  magnitude: number; // 0 to 1 analog radius
  sprint: boolean;
  crouch: boolean;
  jumpQueued: boolean;
  attackQueued: boolean;
  cameraDeltaX: number;
  cameraDeltaY: number;
  pinchDelta: number;
}

const STORAGE_KEY = 'dtl_mobile_controls_v1';

export const DEFAULT_MOBILE_CONTROLS: MobileControlSettings = {
  joystickSide: 'left',
  joystickMode: 'fixed',
  joystickSize: 124,
  joystickOpacity: 0.88,
  joystickOffsetX: 28,
  joystickOffsetY: 22,
  moveSensitivity: 1.0,
  cameraSensitivity: 1.0,
  invertCameraY: false,
  cameraZoom: 1.0,
  buttonSize: 52,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function createInitialMobileInput(): MobileInputState {
  return {
    moveX: 0,
    moveY: 0,
    magnitude: 0,
    sprint: false,
    crouch: false,
    jumpQueued: false,
    attackQueued: false,
    cameraDeltaX: 0,
    cameraDeltaY: 0,
    pinchDelta: 0,
  };
}

export function loadMobileControls(): MobileControlSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MOBILE_CONTROLS };
    const parsed = JSON.parse(raw) as Partial<MobileControlSettings>;
    return {
      joystickSide: parsed.joystickSide === 'right' ? 'right' : 'left',
      joystickMode: parsed.joystickMode === 'floating' ? 'floating' : 'fixed',
      joystickSize: clamp(
        typeof parsed.joystickSize === 'number' ? parsed.joystickSize : DEFAULT_MOBILE_CONTROLS.joystickSize,
        84,
        172,
      ),
      joystickOpacity: clamp(
        typeof parsed.joystickOpacity === 'number' ? parsed.joystickOpacity : DEFAULT_MOBILE_CONTROLS.joystickOpacity,
        0.25,
        1.0,
      ),
      joystickOffsetX: clamp(
        typeof parsed.joystickOffsetX === 'number' ? parsed.joystickOffsetX : DEFAULT_MOBILE_CONTROLS.joystickOffsetX,
        8,
        110,
      ),
      joystickOffsetY: clamp(
        typeof parsed.joystickOffsetY === 'number' ? parsed.joystickOffsetY : DEFAULT_MOBILE_CONTROLS.joystickOffsetY,
        8,
        110,
      ),
      moveSensitivity: clamp(
        typeof parsed.moveSensitivity === 'number' ? parsed.moveSensitivity : DEFAULT_MOBILE_CONTROLS.moveSensitivity,
        0.4,
        2.0,
      ),
      cameraSensitivity: clamp(
        typeof parsed.cameraSensitivity === 'number' ? parsed.cameraSensitivity : DEFAULT_MOBILE_CONTROLS.cameraSensitivity,
        0.3,
        2.5,
      ),
      invertCameraY: Boolean(parsed.invertCameraY),
      cameraZoom: clamp(
        typeof parsed.cameraZoom === 'number' ? parsed.cameraZoom : DEFAULT_MOBILE_CONTROLS.cameraZoom,
        0.65,
        1.65,
      ),
      buttonSize: clamp(
        typeof parsed.buttonSize === 'number' ? parsed.buttonSize : DEFAULT_MOBILE_CONTROLS.buttonSize,
        40,
        72,
      ),
    };
  } catch {
    return { ...DEFAULT_MOBILE_CONTROLS };
  }
}

export function saveMobileControls(settings: MobileControlSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
