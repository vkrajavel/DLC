import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  RotateCw,
  Shuffle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CameraPreset,
  CharacterAnimation,
  CharacterProfile,
} from '../types/character';
import {
  ACCESSORIES,
  AGE_STAGES,
  EYE_COLORS,
  EYE_SHAPES,
  EYEBROW_STYLES,
  FACE_SHAPES,
  FACIAL_HAIR_STYLES,
  getAgeStage,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_CATEGORIES,
  OUTFIT_COLORS,
  PERSONALITIES,
  SCAR_TYPES,
  SKIN_TONES,
} from '../data/presets';
import { soundEngine } from '../engine/soundEngine';

type DockTab =
  | 'identity'
  | 'face'
  | 'skin'
  | 'hair'
  | 'body'
  | 'style'
  | 'motion';

interface CreatorDockProps {
  profile: CharacterProfile;
  onChange: (updater: (prev: CharacterProfile) => CharacterProfile) => void;
  animation: CharacterAnimation;
  onAnimationChange: (anim: CharacterAnimation) => void;
  cameraPreset: CameraPreset;
  onCameraPreset: (preset: CameraPreset) => void;
  onZoom: (delta: number) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  autoAgePlaying: boolean;
  onToggleAutoAge: () => void;
  onRandomize: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const ANIMATION_LIST: { id: CharacterAnimation; label: string }[] = [
  { id: 'idle', label: 'Idle' },
  { id: 'walk', label: 'Walk' },
  { id: 'run', label: 'Run' },
  { id: 'sit', label: 'Sit' },
  { id: 'stand', label: 'Stand' },
  { id: 'talk', label: 'Talk' },
  { id: 'laugh', label: 'Laugh' },
  { id: 'cry', label: 'Cry' },
  { id: 'jump', label: 'Jump' },
];

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'hero', label: '3/4 View' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'back', label: 'Back' },
  { id: 'face', label: 'Face' },
];

function SliderField({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  display?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 min-w-[140px]">
      <div className="flex items-center justify-between text-xs">
        <span className="text-white/75">{label}</span>
        <span className="dtl-mono text-white/95">
          {display ?? `${Math.round(value * 100)}%`}
        </span>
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

export function CreatorDock({
  profile,
  onChange,
  animation,
  onAnimationChange,
  cameraPreset,
  onCameraPreset,
  onZoom,
  autoRotate,
  onToggleAutoRotate,
  autoAgePlaying,
  onToggleAutoAge,
  onRandomize,
  collapsed,
  onToggleCollapse,
}: CreatorDockProps) {
  const [tab, setTab] = useState<DockTab>('identity');
  const [hairGroup, setHairGroup] = useState<'all' | 'short' | 'medium' | 'long' | 'curly'>('all');

  const stage = getAgeStage(profile.age);
  const filteredHair =
    hairGroup === 'all'
      ? HAIR_STYLES
      : HAIR_STYLES.filter((h) => h.group === hairGroup);

  const click = () => soundEngine.playClick();

  const tabs: { id: DockTab; label: string }[] = [
    { id: 'identity', label: 'Identity' },
    { id: 'face', label: 'Face' },
    { id: 'skin', label: 'Skin' },
    { id: 'hair', label: 'Hair' },
    { id: 'body', label: 'Body' },
    { id: 'style', label: 'Clothing' },
    { id: 'motion', label: 'Animations' },
  ];

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none transition-transform duration-200"
      style={{ width: 'min(960px, 95vw)' }}
    >
      {/* Top dock handle: Collapse + quick camera/randomize strip */}
      <div className="pointer-events-auto flex items-center gap-1.5 mb-2">
        <button
          onClick={() => {
            click();
            onToggleCollapse();
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#f2efe9] bg-[#0f141c]/95 border border-white/12 rounded-md hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {collapsed ? 'Show Controls' : 'Hide Controls'}
        </button>

        <div className="hidden sm:flex items-center gap-1 p-1 bg-[#0f141c]/95 border border-white/12 rounded-md">
          {CAMERA_PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                click();
                onCameraPreset(p.id);
              }}
              className={`px-2.5 py-1 text-xs rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cameraPreset === p.id
                  ? 'bg-[#d99b26] text-[#0a0d12] font-semibold'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            click();
            onZoom(-0.55);
          }}
          title="Zoom in"
          className="p-1.5 bg-[#0f141c]/95 border border-white/12 rounded-md text-white/80 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            click();
            onZoom(0.55);
          }}
          title="Zoom out"
          className="p-1.5 bg-[#0f141c]/95 border border-white/12 rounded-md text-white/80 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            click();
            onToggleAutoRotate();
          }}
          title="Toggle 360° turntable rotation"
          className={`p-1.5 border rounded-md transition-colors cursor-pointer ${
            autoRotate
              ? 'bg-[#d99b26] text-[#0a0d12] border-[#d99b26]'
              : 'bg-[#0f141c]/95 text-white/80 border-white/12 hover:text-white'
          }`}
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            click();
            onRandomize();
          }}
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-[#0f141c]/95 border border-white/12 rounded-md text-white/85 hover:text-white hover:border-white/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5" />
          Randomize
        </button>
      </div>

      {/* Main Dock Panel */}
      {!collapsed && (
        <div className="pointer-events-auto w-full bg-[#0e131b]/95 border border-white/12 rounded-xl overflow-hidden shadow-2xl">
          {/* Category Tab Bar */}
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10 overflow-x-auto dtl-scroll">
            <div className="flex items-center gap-1">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    click();
                    setTab(t.id);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    tab === t.id
                      ? 'bg-white/12 text-[#f2efe9]'
                      : 'text-white/60 hover:text-white/90'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="hidden md:flex items-center gap-2 text-xs text-white/60 whitespace-nowrap shrink-0">
              <span>{stage.label}</span>
              <span aria-hidden="true">·</span>
              <span className="dtl-mono text-[#d99b26]">Age {profile.age}</span>
            </div>
          </div>

          {/* Active Tab Content */}
          <div className="p-3 sm:p-4 max-h-[min(215px,34vh)] overflow-y-auto dtl-scroll">
            {tab === 'identity' && (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-4 flex flex-col gap-1.5">
                    <label className="text-xs text-white/70">Character Name</label>
                    <input
                      type="text"
                      value={profile.name}
                      maxLength={28}
                      onChange={(e) =>
                        onChange((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="w-full px-3 py-1.5 text-sm bg-white/6 border border-white/14 rounded-md text-[#f2efe9] focus:outline-none focus:border-[#d99b26]"
                    />
                  </div>

                  <div className="md:col-span-3 flex flex-col gap-1.5">
                    <span className="text-xs text-white/70">Gender</span>
                    <div className="flex gap-1 p-1 bg-white/6 rounded-md">
                      {(['male', 'female'] as const).map((g) => (
                        <button
                          key={g}
                          onClick={() => {
                            click();
                            onChange((prev) => ({
                              ...prev,
                              gender: g,
                              hair: {
                                ...prev.hair,
                                styleId: g === 'male' ? 'undercut' : 'long_waves',
                                facialHair: g === 'female' ? 'none' : prev.hair.facialHair,
                              },
                            }));
                          }}
                          className={`flex-1 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                            profile.gender === g
                              ? 'bg-[#d99b26] text-[#0a0d12]'
                              : 'text-white/70 hover:text-white'
                          }`}
                        >
                          {g === 'male' ? 'Boy / Male' : 'Girl / Female'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-5 flex items-end gap-3">
                    <div className="flex-1">
                      <SliderField
                        label={`Age Progression · ${stage.label}`}
                        value={profile.age}
                        min={0}
                        max={70}
                        step={1}
                        display={`${profile.age} yrs`}
                        onChange={(v) =>
                          onChange((prev) => ({ ...prev, age: Math.round(v) }))
                        }
                      />
                    </div>
                    <button
                      onClick={() => {
                        click();
                        onToggleAutoAge();
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        autoAgePlaying
                          ? 'bg-[#d99b26] text-[#0a0d12] border-[#d99b26]'
                          : 'bg-white/6 text-[#f2efe9] border-white/14 hover:border-white/30'
                      }`}
                    >
                      {autoAgePlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          Watch 0→70
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Quick Age Stage Jumps */}
                <div className="flex flex-wrap gap-1.5">
                  {AGE_STAGES.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => {
                        click();
                        const jumpAge = st.id === 'newborn' ? 0 : Math.round((st.minAge + st.maxAge) / 2);
                        onChange((prev) => ({ ...prev, age: jumpAge }));
                      }}
                      className={`px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        stage.id === st.id
                          ? 'bg-white/14 border-[#d99b26] text-[#f2efe9]'
                          : 'bg-white/4 border-white/10 text-white/65 hover:text-white'
                      }`}
                    >
                      {st.label} ({st.minAge}–{st.maxAge})
                    </button>
                  ))}
                </div>

                {/* Personality */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white/70">Personality</span>
                    <span className="text-white/55 truncate max-w-[60%]">
                      {PERSONALITIES.find((p) => p.id === profile.personality)?.effect}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                    {PERSONALITIES.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          click();
                          onChange((prev) => ({ ...prev, personality: p.id }));
                        }}
                        className={`px-2 py-1.5 text-xs rounded border transition-colors cursor-pointer truncate ${
                          profile.personality === p.id
                            ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12] font-semibold'
                            : 'bg-white/4 border-white/10 text-white/75 hover:text-white'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'face' && (
              <div className="flex flex-col gap-3.5">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-white/70">Face Shape</span>
                    <div className="flex gap-1">
                      {FACE_SHAPES.map((fs) => (
                        <button
                          key={fs.id}
                          onClick={() => {
                            click();
                            onChange((p) => ({ ...p, face: { ...p.face, shape: fs.id } }));
                          }}
                          className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                            profile.face.shape === fs.id
                              ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12] font-semibold'
                              : 'bg-white/4 border-white/10 text-white/75'
                          }`}
                        >
                          {fs.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-white/70">Eye Shape</span>
                    <div className="flex gap-1">
                      {EYE_SHAPES.map((es) => (
                        <button
                          key={es.id}
                          onClick={() => {
                            click();
                            onChange((p) => ({ ...p, face: { ...p.face, eyeShape: es.id } }));
                          }}
                          className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                            profile.face.eyeShape === es.id
                              ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12] font-semibold'
                              : 'bg-white/4 border-white/10 text-white/75'
                          }`}
                        >
                          {es.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-white/70">Eye Color</span>
                    <div className="flex gap-1.5">
                      {EYE_COLORS.map((ec) => (
                        <button
                          key={ec.hex}
                          title={ec.label}
                          onClick={() => {
                            click();
                            onChange((p) => ({ ...p, face: { ...p.face, eyeColor: ec.hex } }));
                          }}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                            profile.face.eyeColor === ec.hex
                              ? 'border-[#d99b26]'
                              : 'border-white/20'
                          }`}
                          style={{ backgroundColor: ec.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-white/70">Eyebrows</span>
                    <div className="flex gap-1">
                      {EYEBROW_STYLES.map((eb) => (
                        <button
                          key={eb.id}
                          onClick={() => {
                            click();
                            onChange((p) => ({ ...p, face: { ...p.face, eyebrowStyle: eb.id } }));
                          }}
                          className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                            profile.face.eyebrowStyle === eb.id
                              ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12] font-semibold'
                              : 'bg-white/4 border-white/10 text-white/75'
                          }`}
                        >
                          {eb.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  <SliderField
                    label="Forehead"
                    value={profile.face.foreheadHeight}
                    onChange={(v) => onChange((p) => ({ ...p, face: { ...p.face, foreheadHeight: v } }))}
                  />
                  <SliderField
                    label="Jawline"
                    value={profile.face.jawWidth}
                    onChange={(v) => onChange((p) => ({ ...p, face: { ...p.face, jawWidth: v } }))}
                  />
                  <SliderField
                    label="Nose Size"
                    value={profile.face.noseSize}
                    onChange={(v) => onChange((p) => ({ ...p, face: { ...p.face, noseSize: v } }))}
                  />
                  <SliderField
                    label="Nose Bridge"
                    value={profile.face.noseBridge}
                    onChange={(v) => onChange((p) => ({ ...p, face: { ...p.face, noseBridge: v } }))}
                  />
                  <SliderField
                    label="Lips"
                    value={profile.face.lipFullness}
                    onChange={(v) => onChange((p) => ({ ...p, face: { ...p.face, lipFullness: v } }))}
                  />
                  <SliderField
                    label="Ears"
                    value={profile.face.earSize}
                    onChange={(v) => onChange((p) => ({ ...p, face: { ...p.face, earSize: v } }))}
                  />
                </div>
              </div>
            )}

            {tab === 'skin' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-6">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs text-white/70">Skin Tone</span>
                    <div className="flex gap-2">
                      {SKIN_TONES.map((st) => (
                        <button
                          key={st.hex}
                          title={st.label}
                          onClick={() => {
                            click();
                            onChange((p) => ({ ...p, skin: { ...p.skin, tone: st.hex } }));
                          }}
                          className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer ${
                            profile.skin.tone === st.hex
                              ? 'border-[#d99b26] scale-105'
                              : 'border-white/20'
                          }`}
                          style={{ backgroundColor: st.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs text-white/70">Facial Scars</span>
                    <div className="flex gap-1.5">
                      {SCAR_TYPES.map((sc) => (
                        <button
                          key={sc.id}
                          onClick={() => {
                            click();
                            onChange((p) => ({ ...p, skin: { ...p.skin, scar: sc.id } }));
                          }}
                          className={`px-3 py-1 text-xs rounded border cursor-pointer ${
                            profile.skin.scar === sc.id
                              ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12] font-semibold'
                              : 'bg-white/4 border-white/10 text-white/75'
                          }`}
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <SliderField
                    label="Skin Smoothness"
                    value={profile.skin.smoothness}
                    onChange={(v) => onChange((p) => ({ ...p, skin: { ...p.skin, smoothness: v } }))}
                  />
                  <SliderField
                    label="Freckles"
                    value={profile.skin.freckles}
                    onChange={(v) => onChange((p) => ({ ...p, skin: { ...p.skin, freckles: v } }))}
                  />
                  <div className="flex items-end gap-3">
                    <button
                      onClick={() => {
                        click();
                        onChange((p) => ({
                          ...p,
                          skin: { ...p.skin, autoAging: !p.skin.autoAging },
                        }));
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded border whitespace-nowrap shrink-0 cursor-pointer ${
                        profile.skin.autoAging
                          ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12]'
                          : 'bg-white/6 border-white/14 text-white/80'
                      }`}
                    >
                      {profile.skin.autoAging ? 'Auto Aging: On' : 'Auto Aging: Off'}
                    </button>
                    {!profile.skin.autoAging && (
                      <div className="flex-1">
                        <SliderField
                          label="Wrinkles"
                          value={profile.skin.manualWrinkles}
                          onChange={(v) =>
                            onChange((p) => ({
                              ...p,
                              skin: { ...p.skin, manualWrinkles: v },
                            }))
                          }
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {tab === 'hair' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1 p-1 bg-white/6 rounded-md">
                    {(['all', 'short', 'medium', 'long', 'curly'] as const).map((g) => (
                      <button
                        key={g}
                        onClick={() => {
                          click();
                          setHairGroup(g);
                        }}
                        className={`px-2.5 py-1 text-xs rounded capitalize cursor-pointer ${
                          hairGroup === g
                            ? 'bg-white/16 text-[#f2efe9] font-medium'
                            : 'text-white/60 hover:text-white'
                        }`}
                      >
                        {g === 'all' ? `All (${HAIR_STYLES.length})` : g}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-white/65">Color</span>
                    {HAIR_COLORS.map((hc) => (
                      <button
                        key={hc.hex}
                        title={hc.label}
                        onClick={() => {
                          click();
                          onChange((p) => ({ ...p, hair: { ...p.hair, color: hc.hex } }));
                        }}
                        className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                          profile.hair.color === hc.hex
                            ? 'border-[#d99b26] scale-110'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: hc.hex }}
                      />
                    ))}
                    <button
                      onClick={() => {
                        click();
                        onChange((p) => ({
                          ...p,
                          hair: { ...p.hair, autoGreying: !p.hair.autoGreying },
                        }));
                      }}
                      className={`px-2 py-1 text-xs rounded border whitespace-nowrap cursor-pointer ${
                        profile.hair.autoGreying
                          ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12] font-medium'
                          : 'bg-white/4 border-white/12 text-white/75'
                      }`}
                    >
                      {profile.hair.autoGreying ? 'Auto Grey' : 'Manual Color'}
                    </button>
                  </div>
                </div>

                {/* 32 Hairstyles Grid */}
                <div className="flex flex-wrap gap-1.5">
                  {filteredHair.map((hs) => (
                    <button
                      key={hs.id}
                      onClick={() => {
                        click();
                        onChange((p) => ({ ...p, hair: { ...p.hair, styleId: hs.id } }));
                      }}
                      className={`px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        profile.hair.styleId === hs.id
                          ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12] font-semibold'
                          : 'bg-white/4 border-white/10 text-white/75 hover:text-white'
                      }`}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>

                {/* Facial Hair (for Male ages 17+) */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                  <span className="text-xs text-white/60 mr-2">Beard & Moustache:</span>
                  {FACIAL_HAIR_STYLES.map((fh) => (
                    <button
                      key={fh.id}
                      onClick={() => {
                        click();
                        onChange((p) => ({
                          ...p,
                          hair: { ...p.hair, facialHair: fh.id },
                        }));
                      }}
                      className={`px-2 py-1 text-xs rounded border cursor-pointer whitespace-nowrap ${
                        profile.hair.facialHair === fh.id
                          ? 'bg-white/16 border-[#d99b26] text-[#f2efe9]'
                          : 'bg-white/4 border-white/10 text-white/65 hover:text-white'
                      }`}
                    >
                      {fh.label}
                    </button>
                  ))}
                  {profile.gender === 'female' || profile.age < 17 ? (
                    <span className="text-xs text-white/45 ml-2">
                      (Visible on Male characters age 17+)
                    </span>
                  ) : null}
                </div>
              </div>
            )}

            {tab === 'body' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 py-2">
                <SliderField
                  label="Height"
                  value={profile.body.height}
                  onChange={(v) => onChange((p) => ({ ...p, body: { ...p.body, height: v } }))}
                />
                <SliderField
                  label="Weight / Build"
                  value={profile.body.weight}
                  onChange={(v) => onChange((p) => ({ ...p, body: { ...p.body, weight: v } }))}
                />
                <SliderField
                  label="Muscularity"
                  value={profile.body.muscularity}
                  onChange={(v) => onChange((p) => ({ ...p, body: { ...p.body, muscularity: v } }))}
                />
                <SliderField
                  label="Shoulder Frame"
                  value={profile.body.proportions}
                  onChange={(v) => onChange((p) => ({ ...p, body: { ...p.body, proportions: v } }))}
                />
                <div className="sm:col-span-2 md:col-span-4 text-xs text-white/55 pt-1 border-t border-white/10">
                  Current stage proportions: <span className="text-white/85">{stage.label}</span> · {stage.description} · Voice: {stage.voiceProfile}
                </div>
              </div>
            )}

            {tab === 'style' && (
              <div className="flex flex-col gap-3.5">
                <div className="flex flex-wrap gap-1.5">
                  {OUTFIT_CATEGORIES.map((oc) => (
                    <button
                      key={oc.id}
                      onClick={() => {
                        click();
                        onChange((p) => ({
                          ...p,
                          outfit: { ...p.outfit, category: oc.id },
                        }));
                      }}
                      className={`px-3 py-1.5 text-xs rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        profile.outfit.category === oc.id
                          ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12] font-semibold'
                          : 'bg-white/4 border-white/10 text-white/75 hover:text-white'
                      }`}
                    >
                      {oc.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-white/65 mr-1">Primary:</span>
                    {OUTFIT_COLORS.map((c) => (
                      <button
                        key={`p-${c.hex}`}
                        title={c.label}
                        onClick={() => {
                          click();
                          onChange((p) => ({
                            ...p,
                            outfit: { ...p.outfit, primaryColor: c.hex },
                          }));
                        }}
                        className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                          profile.outfit.primaryColor === c.hex
                            ? 'border-[#d99b26] scale-110'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-white/65 mr-1">Accent:</span>
                    {OUTFIT_COLORS.map((c) => (
                      <button
                        key={`s-${c.hex}`}
                        title={c.label}
                        onClick={() => {
                          click();
                          onChange((p) => ({
                            ...p,
                            outfit: { ...p.outfit, secondaryColor: c.hex },
                          }));
                        }}
                        className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                          profile.outfit.secondaryColor === c.hex
                            ? 'border-[#d99b26] scale-110'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/10">
                  <span className="text-xs text-white/60 mr-2">Accessories:</span>
                  {ACCESSORIES.map((acc) => (
                    <button
                      key={acc.id}
                      onClick={() => {
                        click();
                        onChange((p) => ({
                          ...p,
                          outfit: { ...p.outfit, accessory: acc.id },
                        }));
                      }}
                      className={`px-2.5 py-1 text-xs rounded border cursor-pointer whitespace-nowrap ${
                        profile.outfit.accessory === acc.id
                          ? 'bg-white/16 border-[#d99b26] text-[#f2efe9]'
                          : 'bg-white/4 border-white/10 text-white/70 hover:text-white'
                      }`}
                    >
                      {acc.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'motion' && (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-3 sm:grid-cols-9 gap-1.5">
                  {ANIMATION_LIST.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        click();
                        onAnimationChange(a.id);
                      }}
                      className={`px-3 py-2 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
                        animation === a.id
                          ? 'bg-[#d99b26] border-[#d99b26] text-[#0a0d12] font-semibold'
                          : 'bg-white/4 border-white/10 text-white/80 hover:text-white'
                      }`}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-white/60 pt-1">
                  <span>Age-tuned speed: <strong className="dtl-mono text-white/90">Walk {stage.walkSpeed.toFixed(2)}×</strong> · <strong className="dtl-mono text-white/90">Run {stage.runSpeed.toFixed(2)}×</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>Voice profile: <strong className="text-white/90">{stage.voiceProfile}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>Tap <strong className="text-white/90">Hide Controls</strong> for full view</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
