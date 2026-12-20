export const ORB_PRESETS = [
  'radial-gradient(circle at 30% 30%, #4C8DFF 0%, #9B8CFF 48%, #151524 100%)',
  'radial-gradient(circle at 32% 28%, #3DDC97 0%, #2DD4BF 45%, #0F1F1C 100%)',
  'radial-gradient(circle at 28% 32%, #FF5A4F 0%, #F5B74C 52%, #241212 100%)',
  'radial-gradient(circle at 35% 25%, #9B8CFF 0%, #E879F9 50%, #1B1226 100%)',
  'radial-gradient(circle at 30% 30%, #F5F5F5 0%, #64748B 50%, #0E1116 100%)',
  'radial-gradient(circle at 28% 30%, #38BDF8 0%, #3DDC97 55%, #0B1921 100%)',
];

export function AvatarOrb({
  avatarType,
  orbId,
  photoUrl,
  size = 64,
}: {
  avatarType: 'orb' | 'photo';
  orbId: number;
  photoUrl?: string;
  size?: number;
}) {
  if (avatarType === 'photo' && photoUrl) {
    return (
      <img
        src={photoUrl}
        alt="Profile avatar"
        style={{ width: size, height: size }}
        className="shrink-0 rounded-full border border-white/15 object-cover"
      />
    );
  }

  const bg = ORB_PRESETS[Math.abs(orbId) % ORB_PRESETS.length];
  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        background: bg,
        boxShadow: 'inset 0 2px 6px rgba(255,255,255,0.28), 0 6px 20px rgba(0,0,0,0.35)',
      }}
      className="shrink-0 rounded-full border border-white/15"
    />
  );
}

export async function resizeAvatarImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    const side = Math.min(img.width, img.height);
    const sx = (img.width - side) / 2;
    const sy = (img.height - side) / 2;
    ctx.drawImage(img, sx, sy, side, side, 0, 0, 160, 160);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}
