import { useEffect, useState } from 'react';
import type { AccentKey, Category } from '../../types/models';
import { CATEGORY_ACCENT_HEX } from '../../utils/categoryDefaults';
import { CATEGORY_ICON_OPTIONS, CategoryIcon } from '../ui/CategoryIcon';
import { Modal } from '../ui/Modal';

interface CategoryModalProps {
  open: boolean;
  onClose: () => void;
  initial?: Category | null;
  onSave: (data: { name: string; emoji: string; accent: AccentKey }) => void;
}

const COLOR_OPTIONS: { key: AccentKey; label: string }[] = [
  { key: 'emerald', label: 'Green' },
  { key: 'sky', label: 'Blue' },
  { key: 'violet', label: 'Violet' },
  { key: 'rose', label: 'Red' },
  { key: 'amber', label: 'Amber' },
  { key: 'teal', label: 'Teal' },
  { key: 'indigo', label: 'Indigo' },
];

export function CategoryModal({ open, onClose, initial, onSave }: CategoryModalProps) {
  const [name, setName] = useState('');
  const [iconKey, setIconKey] = useState('target');
  const [accent, setAccent] = useState<AccentKey>('sky');

  useEffect(() => {
    if (open) {
      setName(initial?.name ?? '');
      setIconKey(initial?.emoji ?? 'target');
      setAccent(initial?.accent ?? 'sky');
    }
  }, [open, initial]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      emoji: iconKey,
      accent,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? 'Customize Category' : 'New Category'}
      subtitle="Name, line icon, and metric color"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="cat-name" className="mb-1.5 block text-xs text-white/50">
            Name
          </label>
          <input
            id="cat-name"
            type="text"
            required
            maxLength={32}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Mindfulness"
            autoFocus
            className="w-full border-b border-white/15 bg-transparent pb-2 text-xl font-light text-[#F5F5F5] placeholder:text-white/25 focus:border-white/40 focus:outline-none"
          />
        </div>

        <div>
          <span className="mb-2 block text-xs text-white/50">Color</span>
          <div className="flex items-center gap-2.5">
            {COLOR_OPTIONS.map((c) => {
              const selected = accent === c.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setAccent(c.key)}
                  aria-label={c.label}
                  aria-pressed={selected}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border transition active:scale-90 ${
                    selected ? 'border-white scale-110' : 'border-white/15 opacity-65 hover:opacity-100'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: CATEGORY_ACCENT_HEX[c.key] }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="mb-2 block text-xs text-white/50">Icon</span>
          <div className="grid grid-cols-4 gap-2">
            {CATEGORY_ICON_OPTIONS.map((item) => {
              const selected = iconKey === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setIconKey(item.key)}
                  aria-pressed={selected}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-[20px] border py-3 transition active:scale-95 ${
                    selected
                      ? 'border-white/35 bg-white/12 text-[#F5F5F5]'
                      : 'border-white/[0.06] bg-white/[0.02] text-white/45 hover:text-white/80'
                  }`}
                >
                  <CategoryIcon iconKey={item.key} size={17} />
                  <span className="text-[10px]">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="primary-pill-btn w-full py-3.5 transition active:scale-[0.97]"
        >
          {initial ? 'Save changes' : 'Create category'}
        </button>
      </form>
    </Modal>
  );
}
