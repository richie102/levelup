import { useState } from 'react';
import { motion } from 'framer-motion';
import type { XpTimelineItem } from '../../utils/stats';

interface XpChartProps {
  data: XpTimelineItem[];
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export function XpChart({ data }: XpChartProps) {
  const [selectedIdx, setSelectedIdx] = useState(Math.max(0, data.length - 1));
  const width = 320;
  const height = 110;
  const padY = 16;
  const maxXp = Math.max(25, ...data.map((d) => d.xp));

  const points = data.map((item, i) => {
    const x = data.length <= 1 ? width / 2 : (i / (data.length - 1)) * width;
    const y = height - padY - (item.xp / maxXp) * (height - padY * 2);
    return { x, y, item };
  });

  // Baseline comparison wave (soft red) for visual continuity with reference wave tile
  const baselinePoints = data.map((_, i) => {
    const x = data.length <= 1 ? width / 2 : (i / (data.length - 1)) * width;
    const wave = Math.sin(i * 0.9) * 14 + height * 0.62;
    return { x, y: wave };
  });

  const mainPath = buildSmoothPath(points);
  const baselinePath = buildSmoothPath(baselinePoints);
  const activePoint = points[selectedIdx] ?? points[points.length - 1];

  return (
    <div className="space-y-2">
      <div className="relative h-28 w-full">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full overflow-visible">
          <defs>
            <filter id="xpWaveGlow" x="-20%" y="-40%" width="140%" height="180%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <path
            d={baselinePath}
            fill="none"
            stroke="#FF5A4F"
            strokeWidth="1.6"
            strokeOpacity="0.45"
          />

          <motion.path
            d={mainPath}
            fill="none"
            stroke="#3DDC97"
            strokeWidth="2.4"
            strokeLinecap="round"
            filter="url(#xpWaveGlow)"
            initial={{ pathLength: 0.2, opacity: 0.5 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />

          {activePoint && (
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="5"
              fill="#F5F5F5"
              stroke="#3DDC97"
              strokeWidth="2.5"
            />
          )}
        </svg>

        {/* Invisible tap columns to inspect any day */}
        <div className="absolute inset-0 flex">
          {points.map((pt, idx) => (
            <button
              key={pt.item.date}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              aria-label={`${pt.item.date}: ${pt.item.xp} XP`}
              className="flex-1 focus:outline-none"
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-white/45">
        <span>{activePoint?.item.date}</span>
        <span className="font-medium text-[#3DDC97]">+{activePoint?.item.xp ?? 0} XP</span>
      </div>
    </div>
  );
}
