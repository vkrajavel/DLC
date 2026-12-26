import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  DEFAULT_MOBILE_CONTROLS,
  MobileControlSettings,
} from '../data/mobileControls';
import { soundEngine } from '../engine/soundEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface MobileControlsSettingsProps {
  settings: MobileControlSettings;
  onChange: (next: MobileControlSettings) => void;
  onClose: () => void;
}

function SettingSlider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-white/80">{label}</span>
        <span className="dtl-mono text-[#e5be63]">{display}</span>
      </div>
      <input
        type="range"
        className="dtl-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  );
}

export function MobileControlsSettings({
  settings,
  onChange,
  onClose,
}: MobileControlsSettingsProps) {
  const update = <K extends keyof MobileControlSettings>(
    key: K,
    val: MobileControlSettings[K],
  ) => {
    onChange({ ...settings, [key]: val });
  };

  const isLeft = settings.joystickSide === 'left';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070a0f]/86 p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#0f141c] border border-white/14 rounded-xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-4 h-4 text-[#d99b26]" />
            <div>
              <h2 className="dtl-display text-base sm:text-lg font-semibold text-[#f2efe9] leading-tight">
                Mobile Control Settings
              </h2>
              <p className="text-[11px] text-white/55">
                Touchscreen-only virtual joystick, camera sensitivity, and action layout
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onChange({ ...DEFAULT_MOBILE_CONTROLS });
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-white/14 text-white/80 hover:text-white hover:border-white/28 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              aria-label="Close control settings"
              className="p-1.5 text-white/65 hover:text-white rounded-md hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 dtl-scroll">
          {/* Live Layout Preview */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="text-xs font-semibold text-white/80">
              Live Layout Preview
            </div>
            <div className="relative aspect-[16/9] w-full rounded-lg border border-white/15 bg-[#0a0d12] overflow-hidden">
              {/* Horizon cue */}
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/8" />
              <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[10px] text-white/35">
                {isLeft ? 'Move Left · Look Right' : 'Look Left · Move Right'}
              </div>

              {/* Camera touch area shade */}
              <div
                className="absolute top-6 bottom-0 border-white/10 flex items-center justify-center"
                style={{
                  [isLeft ? 'right' : 'left']: 0,
                  [isLeft ? 'left' : 'right']: '46%',
                }}
              >
                <span className="text-[10px] text-white/30 uppercase tracking-wider">
                  Touch Look
                </span>
              </div>

              {/* Joystick preview */}
              <div
                className={`absolute rounded-full border-2 flex items-center justify-center ${
                  settings.joystickMode === 'floating'
                    ? 'border-dashed border-[#d99b26]/75 bg-[#d99b26]/10'
                    : 'border-[#d99b26] bg-white/8'
                }`}
                style={{
                  width: `${Math.round(settings.joystickSize * 0.42)}px`,
                  height: `${Math.round(settings.joystickSize * 0.42)}px`,
                  opacity: settings.joystickOpacity,
                  [isLeft ? 'left' : 'right']: `${Math.round(settings.joystickOffsetX * 0.36)}px`,
                  bottom: `${Math.round(settings.joystickOffsetY * 0.36)}px`,
                }}
              >
                <div className="w-4 h-4 rounded-full bg-[#d99b26]/85" />
              </div>

              {/* Action buttons preview */}
              <div
                className="absolute flex flex-col items-end gap-1"
                style={{
                  opacity: settings.joystickOpacity,
                  [isLeft ? 'right' : 'left']: `${Math.round(settings.joystickOffsetX * 0.36)}px`,
                  bottom: `${Math.round(settings.joystickOffsetY * 0.36)}px`,
                }}
              >
                <div className="flex gap-1">
                  <div
                    className="rounded-full bg-[#d99b26]/80"
                    style={{ width: `${Math.round(settings.buttonSize * 0.3)}px`, height: `${Math.round(settings.buttonSize * 0.3)}px` }}
                  />
                  <div
                    className="rounded-full bg-white/25"
                    style={{ width: `${Math.round(settings.buttonSize * 0.3)}px`, height: `${Math.round(settings.buttonSize * 0.3)}px` }}
                  />
                </div>
                <div className="flex gap-1">
                  <div
                    className="rounded-full bg-[#8f2e28]/90"
                    style={{ width: `${Math.round(settings.buttonSize * 0.36)}px`, height: `${Math.round(settings.buttonSize * 0.36)}px` }}
                  />
                  <div
                    className="rounded-full border border-[#d99b26] bg-[#1a2230]"
                    style={{ width: `${Math.round(settings.buttonSize * 0.36)}px`, height: `${Math.round(settings.buttonSize * 0.36)}px` }}
                  />
                </div>
              </div>
            </div>

            {/* Side & Mode Toggles */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs text-white/70">Joystick Side</span>
                <div className="flex p-1 gap-1 rounded-md bg-white/6">
                  {(['left', 'right'] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        update('joystickSide', side);
                      }}
                      className={`flex-1 py-1.5 text-xs font-medium rounded capitalize cursor-pointer ${
                        settings.joystickSide === side
                          ? 'bg-[#d99b26] text-[#0a0d12] font-semibold'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      {side}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs text-white/70">Joystick Mode</span>
                <div className="flex p-1 gap-1 rounded-md bg-white/6">
                  {(['fixed', 'floating'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        update('joystickMode', mode);
                      }}
                      className={`flex-1 py-1.5 text-xs font-medium rounded capitalize cursor-pointer ${
                        settings.joystickMode === mode
                          ? 'bg-[#d99b26] text-[#0a0d12] font-semibold'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Sliders & Camera Options */}
          <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
            <SettingSlider
              label="Joystick Size"
              value={settings.joystickSize}
              min={84}
              max={172}
              step={2}
              display={`${settings.joystickSize} px`}
              onChange={(v) => update('joystickSize', v)}
            />
            <SettingSlider
              label="Joystick Opacity"
              value={settings.joystickOpacity}
              min={0.25}
              max={1.0}
              step={0.05}
              display={`${Math.round(settings.joystickOpacity * 100)}%`}
              onChange={(v) => update('joystickOpacity', v)}
            />
            <SettingSlider
              label="Horizontal Edge Offset"
              value={settings.joystickOffsetX}
              min={8}
              max={110}
              step={2}
              display={`${settings.joystickOffsetX} px`}
              onChange={(v) => update('joystickOffsetX', v)}
            />
            <SettingSlider
              label="Vertical Bottom Offset"
              value={settings.joystickOffsetY}
              min={8}
              max={110}
              step={2}
              display={`${settings.joystickOffsetY} px`}
              onChange={(v) => update('joystickOffsetY', v)}
            />
            <SettingSlider
              label="Movement Sensitivity"
              value={settings.moveSensitivity}
              min={0.4}
              max={2.0}
              step={0.05}
              display={`${settings.moveSensitivity.toFixed(2)}×`}
              onChange={(v) => update('moveSensitivity', v)}
            />
            <SettingSlider
              label="Camera Sensitivity"
              value={settings.cameraSensitivity}
              min={0.3}
              max={2.5}
              step={0.05}
              display={`${settings.cameraSensitivity.toFixed(2)}×`}
              onChange={(v) => update('cameraSensitivity', v)}
            />
            <SettingSlider
              label="Camera Zoom"
              value={settings.cameraZoom}
              min={0.65}
              max={1.65}
              step={0.05}
              display={`${settings.cameraZoom.toFixed(2)}×`}
              onChange={(v) => update('cameraZoom', v)}
            />
            <SettingSlider
              label="Action Button Size"
              value={settings.buttonSize}
              min={40}
              max={72}
              step={2}
              display={`${settings.buttonSize} px`}
              onChange={(v) => update('buttonSize', v)}
            />

            <div className="sm:col-span-2 flex items-center justify-between pt-2 border-t border-white/10">
              <div>
                <div className="text-xs font-medium text-[#f2efe9]">
                  Invert Vertical Camera (Y-Axis)
                </div>
                <div className="text-[11px] text-white/55">
                  Reverses upward and downward camera drag direction
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  update('invertCameraY', !settings.invertCameraY);
                }}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                  settings.invertCameraY
                    ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12]'
                    : 'bg-white/6 border-white/16 text-white/80 hover:text-white'
                }`}
              >
                {settings.invertCameraY ? 'Inverted' : 'Normal'}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-white/10 bg-[#0b0f16]">
          <span className="text-xs text-white/50 truncate">
            Preferences save automatically on this device
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="panel" />
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              className="px-5 py-1.5 text-xs font-semibold rounded-md bg-[#d99b26] text-[#0a0d12] hover:bg-[#e5ab3c] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
