import React, { useEffect, useState } from 'react';
import { Settings, ShieldCheck, Mail, X, Play, Copy, Check } from 'lucide-react';
import { DEFAULT_SETTINGS, GameSettings } from '../game/settings';
import { ActiveInputDevice, ControlMode, GameDifficulty } from '../game/types';
import { useMenuRemoteNavigation } from '../hooks/useMenuRemoteNavigation';
import { HollowHouseCrest } from './ItemIcons';

interface TitleScreenProps {
  onStart: () => void;
  settings: GameSettings;
  onChangeSettings: (next: GameSettings) => void;
  detectedInput: ActiveInputDevice;
}

type ActiveModal = 'none' | 'settings' | 'privacy' | 'contact';
const CONTACT_EMAIL = 'sumitdal125@gmail.com';
const CONTROL_MODES: { mode: ControlMode; label: string }[] = [
  { mode: 'auto', label: 'Auto' },
  { mode: 'pc', label: 'PC' },
  { mode: 'touch', label: 'Touch' },
  { mode: 'gamepad', label: 'Gamepad' },
  { mode: 'fire_tv', label: 'Fire TV' },
];
const DIFFICULTIES: { mode: GameDifficulty; label: string }[] = [
  { mode: 'easy', label: 'Easy' },
  { mode: 'hard', label: 'Hard' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  settings,
  onChangeSettings,
  detectedInput,
}) => {
  const [modal, setModal] = useState<ActiveModal>('none');
  const [contactSent, setContactSent] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);

  useMenuRemoteNavigation({
    enabled: true,
    onBack: modal !== 'none' ? () => setModal('none') : undefined,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modal !== 'none') {
        if (e.code === 'Escape') {
          e.preventDefault();
          setModal('none');
        }
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      const isFocusedOtherBtn =
        active && active !== document.body && active.dataset.start !== 'true';
      if ((e.code === 'Enter' || e.code === 'Space') && !isFocusedOtherBtn) {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, onStart]);

  const updateSlider = (key: keyof GameSettings, value: number) => {
    onChangeSettings({
      ...settings,
      [key]: value,
    });
  };

  const activeControlHintMode: ActiveInputDevice =
    settings.controlMode === 'auto' ? detectedInput : settings.controlMode;

  const controlsHintText =
    activeControlHintMode === 'touch'
      ? 'Left Stick Move · Right Stick / Drag Look · Sprint Toggle · Use / Hide · Crouch · Drop · Throw'
      : activeControlHintMode === 'gamepad'
        ? 'L-Stick Move · R-Stick Look · LT Sprint · A Use/Hide · B Crouch · X Drop · Y Throw · LB/RB Tranq · RT Fire · Start Pause'
        : activeControlHintMode === 'fire_tv'
          ? 'D-Pad Up/Down Move · Left/Right Turn · Select Interact · Back / Play-Pause Pause · Settings for Mouse/Touch'
          : 'W/A/S/D Move · Shift Sprint · C Crouch · E Interact · G / RMB Throw · 1 / Click Tranquilizer · Q Drop · P Pause';

  return (
    <div
      data-testid="title-screen"
      className="title-screen-shell fixed inset-0 z-20 flex flex-col justify-between pointer-events-auto bg-gradient-to-r from-[#040508]/92 via-[#040508]/58 to-[#040508]/25"
    >
      <div className="flex items-center justify-between gap-3 shrink-0">
        <span className="text-[11px] sm:text-xs tracking-[0.22em] text-[#a49c91] uppercase truncate">
          5-Day Survival Horror
        </span>
      </div>

      <div className="title-main-content my-auto min-h-0">
        <div className="min-w-0">
          <div className="title-crest text-[#c5a36c]">
            <HollowHouseCrest className="w-full h-full" />
          </div>
          <h1 className="title-heading font-display font-semibold tracking-tight text-[#f2ece3] mb-4">
            The 5th Day: Undead Manor
          </h1>
          <p className="title-desc text-[#b8b0a5] max-w-md mb-6 line-clamp-2 sm:line-clamp-3">
            Escape a moonlit manor via the Backyard, Rooftop, or Train Tunnel—stay quiet while the
            zombie stalks the halls.
          </p>
        </div>

        <div className="title-actions-panel">
          <div className="title-difficulty-bar inline-flex items-center gap-1 p-1 rounded-md bg-[#11151d]/92 border border-white/10 mb-5">
            <span className="px-2.5 text-xs text-[#9b948a]">Difficulty</span>
            <div data-testid="title-difficulty" className="flex items-center gap-1">
              {DIFFICULTIES.map((entry) => (
                <button
                  key={entry.mode}
                  type="button"
                  data-title-difficulty={entry.mode}
                  onClick={() =>
                    onChangeSettings({
                      ...settings,
                      difficulty: entry.mode,
                    })
                  }
                  className={`px-3.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                    settings.difficulty === entry.mode
                      ? 'bg-[#8f2622] text-[#f5efe6]'
                      : 'text-[#b5ada2] hover:text-white'
                  }`}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>

          <div className="title-buttons-row flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="title-play-btn flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-semibold tracking-wide text-[#f6f1ea] bg-[#8f2622] hover:bg-[#a82e29] active:scale-[0.99] rounded-md border border-[#c74944]/45 transition-all cursor-pointer shadow-lg whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Play</span>
            </button>

            <button
              type="button"
              onClick={() => setModal('settings')}
              className="title-secondary-btn flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-medium text-[#e4ddd3] bg-[#121721]/92 hover:bg-[#1a2130] border border-white/12 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-4 h-4 text-[#c5a36c] shrink-0" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              onClick={() => setModal('privacy')}
              className="title-secondary-btn flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-medium text-[#cfc7bc] bg-[#121721]/85 hover:bg-[#1a2130] border border-white/10 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-[#9ea7b4] shrink-0" />
              <span>Privacy Policy</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setContactSent(false);
                setEmailCopied(false);
                setModal('contact');
              }}
              className="title-secondary-btn flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-medium text-[#cfc7bc] bg-[#121721]/85 hover:bg-[#1a2130] border border-white/10 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Mail className="w-4 h-4 text-[#9ea7b4] shrink-0" />
              <span>Contact Us</span>
            </button>
          </div>
        </div>
      </div>

      <div
        data-testid="title-controls-hint"
        className="title-controls-footer shrink-0 text-xs text-[#958d82] tracking-wide border-t border-white/10 pt-3"
      >
        {controlsHintText}
      </div>

      {/* Settings Modal */}
      {modal === 'settings' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Settings"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/84 p-3 sm:p-4"
        >
          <div className="w-full max-w-md max-h-[calc(100dvh-24px)] overflow-y-auto bg-[#0d1118] border border-white/14 rounded-lg p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-3xl font-semibold text-[#f2ece3]">Settings</h2>
              <button
                type="button"
                aria-label="Close Settings"
                onClick={() => setModal('none')}
                className="p-1.5 rounded text-[#9c9489] hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-4 mb-6">
              <label className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-[#d6cec3]">
                  <span>Master Volume</span>
                  <span className="font-mono-num">{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.masterVolume * 100)}
                  onChange={(e) => updateSlider('masterVolume', Number(e.target.value) / 100)}
                  className="accent-[#b23631] cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-[#d6cec3]">
                  <span>SFX Volume</span>
                  <span className="font-mono-num">{Math.round(settings.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.sfxVolume * 100)}
                  onChange={(e) => updateSlider('sfxVolume', Number(e.target.value) / 100)}
                  className="accent-[#b23631] cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-[#d6cec3]">
                  <span>Music & Ambience Volume</span>
                  <span className="font-mono-num">{Math.round(settings.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.musicVolume * 100)}
                  onChange={(e) => updateSlider('musicVolume', Number(e.target.value) / 100)}
                  className="accent-[#b23631] cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-[#d6cec3]">
                  <span>Mouse / Look Sensitivity</span>
                  <span className="font-mono-num">{settings.mouseSensitivity.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={250}
                  value={Math.round(settings.mouseSensitivity * 100)}
                  onChange={(e) => updateSlider('mouseSensitivity', Number(e.target.value) / 100)}
                  className="accent-[#c5a36c] cursor-pointer"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-[#d6cec3]">
                  <span>Difficulty</span>
                  <span className="font-mono-num uppercase text-[#c5a36c]">
                    {settings.difficulty}
                  </span>
                </div>
                <div
                  data-testid="settings-difficulty"
                  className="grid grid-cols-2 gap-1 p-1 rounded-md bg-[#141923] border border-white/10"
                >
                  {DIFFICULTIES.map((entry) => (
                    <button
                      key={entry.mode}
                      type="button"
                      data-difficulty={entry.mode}
                      onClick={() =>
                        onChangeSettings({
                          ...settings,
                          difficulty: entry.mode,
                        })
                      }
                      className={`py-1.5 px-2 text-xs font-medium rounded transition-colors cursor-pointer ${
                        settings.difficulty === entry.mode
                          ? 'bg-[#8f2622] text-[#f5efe6]'
                          : 'text-[#b5ada2] hover:text-white'
                      }`}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-[#d6cec3]">
                  <span>Controls Mode</span>
                  <span className="font-mono-num uppercase text-[#c5a36c]">
                    {settings.controlMode.replace('_', ' ')}
                  </span>
                </div>
                <div
                  data-testid="settings-control-mode"
                  className="grid grid-cols-5 gap-1 p-1 rounded-md bg-[#141923] border border-white/10"
                >
                  {CONTROL_MODES.map((entry) => (
                    <button
                      key={entry.mode}
                      type="button"
                      data-control-mode={entry.mode}
                      onClick={() =>
                        onChangeSettings({
                          ...settings,
                          controlMode: entry.mode,
                        })
                      }
                      className={`py-1.5 px-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                        settings.controlMode === entry.mode
                          ? 'bg-[#8f2622] text-[#f5efe6]'
                          : 'text-[#b5ada2] hover:text-white'
                      }`}
                    >
                      {entry.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onChangeSettings({ ...DEFAULT_SETTINGS })}
                className="px-4 py-2 text-xs font-medium text-[#b5ada2] hover:text-white bg-[#171d27] border border-white/10 rounded-md cursor-pointer"
              >
                Reset Defaults
              </button>
              <button
                type="button"
                onClick={() => setModal('none')}
                className="px-6 py-2 text-sm font-semibold text-[#f5efe6] bg-[#8f2622] hover:bg-[#a82e29] rounded-md cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Privacy Policy Modal */}
      {modal === 'privacy' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Privacy Policy"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/84 p-4"
        >
          <div className="w-full max-w-lg max-h-[calc(100dvh-24px)] overflow-y-auto bg-[#0d1118] border border-white/14 rounded-lg p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#c5a36c]">
                  The 5th Day: Undead Manor
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#f2ece3]">Privacy Policy</h2>
              </div>
              <button
                type="button"
                aria-label="Close Privacy Policy"
                onClick={() => setModal('none')}
                className="p-1.5 rounded text-[#9c9489] hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-4 text-sm text-[#bab2a7] leading-relaxed mb-6">
              <section>
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e2c286] mb-1">
                  1. Information We Collect
                </h3>
                <p>
                  <strong className="text-[#f2ece3] font-medium">The 5th Day: Undead Manor</strong>{' '}
                  runs locally in your web browser. We do not require user accounts and do not
                  collect, store, or transmit personal names, passwords, microphone audio, webcam
                  video, gameplay recordings, or sensitive personal information.
                </p>
              </section>

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e2c286] mb-1">
                  2. Local Storage &amp; Game Settings
                </h3>
                <p>
                  Your Master, SFX, and Music volume sliders along with mouse sensitivity settings
                  are saved strictly on your own device via browser{' '}
                  <code className="font-mono-num text-xs text-[#e6dfd4]">localStorage</code>{' '}
                  (<code className="font-mono-num text-xs text-[#e6dfd4]">hollow_house_settings_v1</code>).
                  No tracking cookies or cross-site advertising profiles are used, and you can
                  reset saved settings anytime inside the Settings menu.
                </p>
              </section>

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e2c286] mb-1">
                  3. Audio, 3D Graphics &amp; Hosting Logs
                </h3>
                <p>
                  Real-time 3D rendering (WebGL) and procedural audio (Web Audio API) execute
                  entirely on your device. Standard web hosting infrastructure may temporarily
                  process basic technical request metadata (such as asset requests and browser
                  compatibility errors) solely to serve game files reliably.
                </p>
              </section>

              <section>
                <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e2c286] mb-1">
                  4. Children&rsquo;s Privacy &amp; Policy Updates
                </h3>
                <p>
                  This survival horror title is intended for teen and mature audiences and is not
                  directed at children under 13. We do not knowingly collect personal data from
                  children. Any future updates to this policy will appear in this notice. For
                  privacy questions, contact{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="text-[#e2c286] underline hover:text-white"
                  >
                    {CONTACT_EMAIL}
                  </a>
                  .
                </p>
              </section>
            </div>
            <div className="flex justify-end pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setModal('none')}
                className="px-6 py-2 text-sm font-semibold text-[#f5efe6] bg-[#8f2622] hover:bg-[#a82e29] rounded-md cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact Us Modal */}
      {modal === 'contact' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Contact Us"
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060a]/84 p-4"
        >
          <div className="w-full max-w-md max-h-[calc(100dvh-24px)] overflow-y-auto bg-[#0d1118] border border-white/14 rounded-lg p-5 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#c5a36c]">
                  The 5th Day: Undead Manor
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#f2ece3]">Contact Us</h2>
              </div>
              <button
                type="button"
                aria-label="Close Contact Us"
                onClick={() => setModal('none')}
                className="p-1.5 rounded text-[#9c9489] hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#bab2a7] leading-relaxed mb-3">
              Found a bug inside the Undead Manor or want to share feedback? Reach the developer
              directly at:
            </p>
            <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-md bg-[#141924] border border-white/12 mb-4">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="text-sm font-medium text-[#e2c286] hover:text-white underline truncate"
              >
                {CONTACT_EMAIL}
              </a>
              <button
                type="button"
                data-testid="copy-email-btn"
                onClick={() => {
                  try {
                    if (navigator.clipboard?.writeText) {
                      navigator.clipboard.writeText(CONTACT_EMAIL).catch(() => {
                        // Fallback when clipboard permission is restricted in embedded frames
                      });
                    }
                  } catch {
                    // Ignore clipboard permission errors in restricted contexts
                  }
                  setEmailCopied(true);
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#f2ece3] bg-[#1e2636] hover:bg-[#293347] border border-white/10 rounded cursor-pointer shrink-0"
              >
                {emailCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#6ee79c]" />
                    <span className="text-[#8ef2b4]">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Email</span>
                  </>
                )}
              </button>
            </div>
            {contactSent ? (
              <div className="p-3.5 rounded-md bg-[#122419] border border-[#3e8558]/40 text-xs text-[#a5e0b8] mb-5">
                Message noted locally. Thank you for playing The 5th Day: Undead Manor — for direct
                support, email {CONTACT_EMAIL}.
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setContactSent(true);
                }}
                className="flex flex-col gap-3 mb-5"
              >
                <input
                  type="email"
                  required
                  placeholder="your.email@example.com"
                  className="px-3 py-2 text-sm rounded-md bg-[#141924] border border-white/12 text-[#f2ece3] placeholder:text-[#6f6a62] focus:outline-none focus:border-[#c5a36c]"
                />
                <textarea
                  rows={3}
                  required
                  placeholder="Describe your feedback or bug report..."
                  className="px-3 py-2 text-sm rounded-md bg-[#141924] border border-white/12 text-[#f2ece3] placeholder:text-[#6f6a62] focus:outline-none focus:border-[#c5a36c] resize-none"
                />
                <button
                  type="submit"
                  className="py-2.5 px-4 text-sm font-semibold text-[#f5efe6] bg-[#8f2622] hover:bg-[#a82e29] rounded-md cursor-pointer"
                >
                  Send Feedback
                </button>
              </form>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setModal('none')}
                className="px-5 py-2 text-xs font-medium text-[#cfc7bc] bg-[#171d27] hover:bg-[#202836] border border-white/10 rounded-md cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
