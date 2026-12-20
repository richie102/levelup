import { RotateCcw } from 'lucide-react';
import { useLevelup } from '../../store/LevelupContext';
import type {
  AnimationLevel,
  CornerStyle,
  FontChoice,
  ThemeMode,
  TileDensity,
} from '../../types/models';

const ACCENT_SWATCHES = [
  { hex: '#4C8DFF', hue: 217, label: 'Blue' },
  { hex: '#3DDC97', hue: 154, label: 'Green' },
  { hex: '#9B8CFF', hue: 248, label: 'Violet' },
  { hex: '#FF5A4F', hue: 4, label: 'Coral' },
  { hex: '#F5B74C', hue: 38, label: 'Amber' },
  { hex: '#2DD4BF', hue: 172, label: 'Teal' },
  { hex: '#E879F9', hue: 292, label: 'Orchid' },
  { hex: '#38BDF8', hue: 199, label: 'Cyan' },
];

export function AppearanceSection() {
  const { state, updateTheme, resetTheme } = useLevelup();
  const theme = state.settings.theme;

  return (
    <div className="space-y-4">
      {/* Mode */}
      <section className="widget-tile widget-tile-density space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Mode</h2>
          <span className="text-xs text-[var(--text-secondary)] capitalize">{theme.mode}</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {(['dark', 'amoled', 'light'] as ThemeMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => updateTheme({ mode: m })}
              aria-pressed={theme.mode === m}
              className={`rounded-full border py-2.5 text-xs font-medium capitalize transition active:scale-95 ${
                theme.mode === m
                  ? 'primary-pill-btn border-transparent'
                  : 'border-white/10 text-[var(--text-secondary)]'
              }`}
            >
              {m === 'amoled' ? 'AMOLED' : m}
            </button>
          ))}
        </div>
      </section>

      {/* Accent Color: 8 presets + custom hue slider */}
      <section className="widget-tile widget-tile-density space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Accent Color</h2>
          <span
            className="h-4 w-4 rounded-full border border-white/20"
            style={{ backgroundColor: theme.accentHex }}
          />
        </div>

        <div className="grid grid-cols-8 gap-2">
          {ACCENT_SWATCHES.map((sw) => {
            const active = theme.accentHex.toLowerCase() === sw.hex.toLowerCase();
            return (
              <button
                key={sw.hex}
                type="button"
                aria-label={sw.label}
                onClick={() => updateTheme({ accentHex: sw.hex, accentHue: sw.hue })}
                className={`flex h-8 w-8 items-center justify-center rounded-full border transition active:scale-90 ${
                  active ? 'scale-110 border-[var(--text-primary)]' : 'border-white/15 opacity-75'
                }`}
              >
                <span
                  className="h-5 w-5 rounded-full"
                  style={{ backgroundColor: sw.hex }}
                />
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
            <span>Custom hue</span>
            <span>{theme.accentHue}°</span>
          </div>
          <input
            type="range"
            min={0}
            max={360}
            aria-label="Custom accent hue"
            value={theme.accentHue}
            onChange={(e) => {
              const hue = Number(e.target.value);
              updateTheme({
                accentHue: hue,
                accentHex: `hsl(${hue}, 82%, 62%)`,
              });
            }}
            className="h-2 w-full cursor-pointer appearance-none rounded-full"
            style={{
              background:
                'linear-gradient(90deg, #ff4d4d, #ffdb4d, #4dff88, #4dd2ff, #794dff, #ff4dc4, #ff4d4d)',
            }}
          />
        </div>
      </section>

      {/* Glass Intensity */}
      <section className="widget-tile widget-tile-density space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Glass Intensity</h2>
          <span className="text-xs text-[var(--text-secondary)]">{theme.glassIntensity}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          aria-label="Glass intensity"
          value={theme.glassIntensity}
          onChange={(e) => updateTheme({ glassIntensity: Number(e.target.value) })}
          className="w-full cursor-pointer"
          style={{ accentColor: theme.accentHex }}
        />
      </section>

      {/* Corner Style & Density */}
      <section className="widget-tile widget-tile-density space-y-4">
        <div className="space-y-2.5">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Corner Style</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['sharp', 'soft', 'round'] as CornerStyle[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => updateTheme({ cornerStyle: c })}
                aria-pressed={theme.cornerStyle === c}
                className={`rounded-full border py-2 text-xs font-medium capitalize transition active:scale-95 ${
                  theme.cornerStyle === c
                    ? 'primary-pill-btn border-transparent'
                    : 'border-white/10 text-[var(--text-secondary)]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Tile Density</h2>
          <div className="grid grid-cols-2 gap-2">
            {(['cozy', 'compact'] as TileDensity[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => updateTheme({ density: d })}
                aria-pressed={theme.density === d}
                className={`rounded-full border py-2 text-xs font-medium capitalize transition active:scale-95 ${
                  theme.density === d
                    ? 'primary-pill-btn border-transparent'
                    : 'border-white/10 text-[var(--text-secondary)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Font & Animation Level */}
      <section className="widget-tile widget-tile-density space-y-4">
        <div className="space-y-2.5">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Display Font</h2>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'geist', label: 'Geist' },
                { id: 'grotesk', label: 'Grotesk' },
                { id: 'serif', label: 'Serif' },
              ] as { id: FontChoice; label: string }[]
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => updateTheme({ fontChoice: f.id })}
                aria-pressed={theme.fontChoice === f.id}
                className={`rounded-full border py-2 text-xs font-medium transition active:scale-95 ${
                  theme.fontChoice === f.id
                    ? 'primary-pill-btn border-transparent'
                    : 'border-white/10 text-[var(--text-secondary)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-sm font-medium text-[var(--text-primary)]">Animation Level</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['full', 'reduced', 'off'] as AnimationLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => updateTheme({ animationLevel: lvl })}
                aria-pressed={theme.animationLevel === lvl}
                className={`rounded-full border py-2 text-xs font-medium capitalize transition active:scale-95 ${
                  theme.animationLevel === lvl
                    ? 'primary-pill-btn border-transparent'
                    : 'border-white/10 text-[var(--text-secondary)]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={resetTheme}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] active:scale-[0.98]"
      >
        <RotateCcw size={14} strokeWidth={1.5} />
        <span>Reset to default</span>
      </button>
    </div>
  );
}
