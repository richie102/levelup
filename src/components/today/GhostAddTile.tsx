import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';

interface GhostAddTileProps {
  onCreateCategory: (name: string) => void;
}

export function GhostAddTile({ onCreateCategory }: GhostAddTileProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');

  const submit = () => {
    const trimmed = value.trim();
    if (trimmed) {
      onCreateCategory(trimmed);
    }
    setValue('');
    setEditing(false);
  };

  return (
    <motion.div
      layout
      whileTap={editing ? undefined : { scale: 0.97 }}
      onClick={() => {
        if (!editing) setEditing(true);
      }}
      className="flex min-h-[178px] cursor-pointer flex-col items-center justify-center rounded-[var(--tile-radius,36px)] border border-dashed border-white/15 bg-white/[0.015] p-6 text-center transition hover:border-white/25 hover:bg-white/[0.03]"
    >
      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="w-full space-y-2"
        >
          <input
            type="text"
            value={value}
            maxLength={28}
            autoFocus
            onChange={(e) => setValue(e.target.value)}
            onBlur={submit}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setValue('');
                setEditing(false);
              }
            }}
            placeholder="Category name..."
            className="w-full border-b border-white/25 bg-transparent pb-1.5 text-center text-sm font-normal text-[#F5F5F5] placeholder:text-white/30 focus:border-white/60 focus:outline-none"
          />
          <p className="text-[10px] text-white/35">Press Enter</p>
        </form>
      ) : (
        <div className="flex flex-col items-center gap-2 text-white/40">
          <Plus size={22} strokeWidth={1.5} />
          <span className="text-xs">New category</span>
        </div>
      )}
    </motion.div>
  );
}
