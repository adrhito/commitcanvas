import { Brush, RotateCcw, RotateCw, PaintBucket, Trash2, FlipHorizontal } from 'lucide-react';
import type { Intensity, Tool } from '../types';

const tools: { id: Tool; label: string; Icon: typeof Brush }[] = [
  { id: 'pencil', label: 'Pencil', Icon: Brush },
  { id: 'fill', label: 'Fill color', Icon: PaintBucket },
];

export function Toolbar({
  tool,
  setTool,
  intensity,
  setIntensity,
  onUndo,
  onRedo,
  onClear,
  onInvert,
}: {
  tool: Tool;
  setTool: (tool: Tool) => void;
  intensity: Intensity;
  setIntensity: (intensity: Intensity) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  onInvert: () => void;
}) {
  return (
    <section className="rounded-lg border border-line bg-panel p-3 shadow-glow">
      <h2 className="mb-3 text-sm font-semibold text-slate-200">Tools</h2>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
        {tools.map(({ id, label, Icon }) => (
          <button
            key={id}
            title={label}
            className={`flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition ${
              tool === id ? 'border-cyan-300 bg-cyan-300/15 text-cyan-100' : 'border-line bg-ink/50 text-slate-300 hover:border-slate-500'
            }`}
            onClick={() => setTool(id)}
          >
            <Icon size={16} />
            <span className="hidden lg:inline">{label}</span>
          </button>
        ))}
      </div>
      <div className="mt-4">
        <label className="mb-2 block text-xs font-medium uppercase tracking-wide text-slate-400">Paint intensity</label>
        <div className="grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4].map((level) => (
            <button
              key={level}
              title={level === 0 ? 'Empty' : `Level ${level}`}
              className={`h-8 rounded-md border ${intensity === level ? 'border-white' : 'border-line'}`}
              style={{ backgroundColor: colors[level as Intensity] }}
              onClick={() => setIntensity(level as Intensity)}
            />
          ))}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2 lg:grid-cols-2">
        <IconButton label="Undo" Icon={RotateCcw} onClick={onUndo} />
        <IconButton label="Redo" Icon={RotateCw} onClick={onRedo} />
        <IconButton label="Invert" Icon={FlipHorizontal} onClick={onInvert} />
        <IconButton label="Clear" Icon={Trash2} onClick={onClear} />
      </div>
    </section>
  );
}

function IconButton({ label, Icon, onClick }: { label: string; Icon: typeof Brush; onClick: () => void }) {
  return (
    <button title={label} className="rounded-md border border-line bg-ink/60 p-2 text-slate-300 hover:border-slate-500" onClick={onClick}>
      <Icon className="mx-auto" size={16} />
    </button>
  );
}

export const colors: Record<Intensity, string> = {
  0: '#17212b',
  1: '#0e4429',
  2: '#006d32',
  3: '#26a641',
  4: '#39d353',
};
