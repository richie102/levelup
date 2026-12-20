import { motion } from 'framer-motion';
import type { CategoryCompletionChartItem } from '../../utils/stats';
import { CategoryIcon } from '../ui/CategoryIcon';

interface CategoryChartProps {
  data: CategoryCompletionChartItem[];
}

const LINE_COLORS = ['#3DDC97', '#9B8CFF', '#4C8DFF', '#FF5A4F', '#3DDC97'];

export function CategoryChart({ data }: CategoryChartProps) {
  if (data.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-white/40">No categories yet</p>
    );
  }

  return (
    <div className="space-y-3.5">
      {data.map((item, idx) => {
        const color = LINE_COLORS[idx % LINE_COLORS.length];
        const pct = Math.max(2, item.completionPct);
        return (
          <div key={item.categoryId} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 text-[#F5F5F5]">
                <CategoryIcon iconKey={item.emoji} size={13} className="text-white/60" />
                <span>{item.name}</span>
              </div>
              <span className="text-white/65 tabular-nums">{item.completionPct}%</span>
            </div>

            <div className="relative flex h-2 items-center">
              <div className="h-[2px] w-full rounded-full bg-white/[0.08]" />
              <motion.div
                className="absolute left-0 h-[2px] rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ type: 'spring', stiffness: 280, damping: 28 }}
                style={{
                  backgroundColor: color,
                  boxShadow: `0 0 10px ${color}99`,
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
