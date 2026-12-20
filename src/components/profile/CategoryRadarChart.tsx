import { motion } from 'framer-motion';

interface RadarDatum {
  name: string;
  level: number;
}

export function CategoryRadarChart({ data }: { data: RadarDatum[] }) {
  if (data.length < 3) {
    return (
      <p className="py-6 text-center text-xs text-white/40">
        Add at least 3 categories to render radar
      </p>
    );
  }

  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 76;
  const maxLevel = Math.max(5, ...data.map((d) => d.level));

  const getPoint = (idx: number, radius: number) => {
    const angle = (idx / data.length) * Math.PI * 2 - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    };
  };

  const rings = [0.33, 0.66, 1];
  const polyPoints = data.map((d, i) => {
    const r = Math.max(12, (d.level / maxLevel) * maxR);
    return getPoint(i, r);
  });
  const polyPath =
    polyPoints
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ') + ' Z';

  return (
    <div className="flex justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        <defs>
          <filter id="radarGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Concentric web rings */}
        {rings.map((ratio) => {
          const ringPts = data.map((_, i) => getPoint(i, maxR * ratio));
          const d =
            ringPts
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
              .join(' ') + ' Z';
          return (
            <path
              key={ratio}
              d={d}
              fill="none"
              stroke="var(--tile-border)"
              strokeWidth="1"
            />
          );
        })}

        {/* Radial spokes & labels */}
        {data.map((d, i) => {
          const outer = getPoint(i, maxR);
          const labelPt = getPoint(i, maxR + 20);
          return (
            <g key={d.name}>
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="var(--tile-border)"
                strokeWidth="1"
              />
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="var(--text-secondary)"
                fontSize="10"
              >
                {d.name.slice(0, 9)}
              </text>
            </g>
          );
        })}

        {/* Glowing radar polygon */}
        <motion.path
          d={polyPath}
          fill="var(--accent-color)"
          fillOpacity={0.14}
          stroke="var(--accent-color)"
          strokeWidth="2"
          filter="url(#radarGlow)"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 26 }}
          style={{ transformOrigin: `${cx}px ${cy}px` }}
        />

        {polyPoints.map((pt, i) => (
          <circle
            key={i}
            cx={pt.x}
            cy={pt.y}
            r="3.2"
            fill="var(--text-primary)"
            stroke="var(--accent-color)"
            strokeWidth="1.5"
          />
        ))}
      </svg>
    </div>
  );
}
