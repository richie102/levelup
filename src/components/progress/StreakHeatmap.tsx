import { useState } from 'react';
import { Snowflake } from 'lucide-react';
import { formatDisplayDate, parseLocalDateKey } from '../../utils/date';
import type { HeatmapCell } from '../../utils/stats';

interface StreakHeatmapProps {
  cells: HeatmapCell[];
}

export function StreakHeatmap({ cells }: StreakHeatmapProps) {
  const [selected, setSelected] = useState<HeatmapCell | null>(
    cells[cells.length - 1] ?? null
  );

  const firstWeekday = cells.length > 0 ? parseLocalDateKey(cells[0].date).getDay() : 0;
  const paddedCells: (HeatmapCell | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...cells,
  ];
  const weeks: (HeatmapCell | null)[][] = [];
  for (let i = 0; i < paddedCells.length; i += 7) {
    weeks.push(paddedCells.slice(i, i + 7));
  }

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto no-scrollbar pb-1">
        <div className="flex min-w-max justify-between gap-1.5">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((cell, dIdx) => {
                if (!cell) {
                  return <div key={`empty-${wIdx}-${dIdx}`} className="h-4 w-4" />;
                }
                const isSelected = selected?.date === cell.date;
                const intensity =
                  cell.scheduledCount === 0 || cell.ratePct === 0
                    ? 0
                    : cell.ratePct < 50
                      ? 0.35
                      : cell.ratePct < 100
                        ? 0.68
                        : 1;

                if (cell.frozen) {
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      onClick={() => setSelected(cell)}
                      aria-label={`${formatDisplayDate(cell.date)}: Frozen`}
                      className={`flex h-4 w-4 items-center justify-center rounded-full border border-[#4C8DFF]/50 bg-[#4C8DFF]/25 text-[#4C8DFF] transition ${
                        isSelected ? 'ring-2 ring-white/80' : ''
                      }`}
                    >
                      <Snowflake size={9} strokeWidth={1.75} />
                    </button>
                  );
                }

                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => setSelected(cell)}
                    aria-label={`${formatDisplayDate(cell.date)}: ${cell.ratePct}%`}
                    className={`h-4 w-4 rounded-full transition ${
                      isSelected ? 'ring-2 ring-white/80' : ''
                    }`}
                    style={{
                      backgroundColor:
                        intensity > 0
                          ? `rgba(61, 220, 151, ${intensity})`
                          : cell.restDay
                            ? 'transparent'
                            : 'rgba(255, 255, 255, 0.07)',
                      border:
                        cell.restDay && intensity === 0
                          ? '1px solid rgba(255,255,255,0.22)'
                          : 'none',
                      boxShadow:
                        intensity >= 0.7 ? '0 0 8px rgba(61, 220, 151, 0.35)' : 'none',
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {selected && (
        <p className="text-xs text-white/45">
          {formatDisplayDate(selected.date)} ·{' '}
          {selected.frozen
            ? 'Frozen (streak saved)'
            : selected.restDay && selected.completedCount === 0
              ? 'Planned rest day'
              : `${selected.completedCount}/${selected.scheduledCount} (${selected.ratePct}%) · +${selected.xp} XP`}
        </p>
      )}
    </div>
  );
}
