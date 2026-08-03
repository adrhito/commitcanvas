import { useState } from 'react';
import { Code2, Save, Trash2 } from 'lucide-react';
import type { CustomPreset, Intensity } from '../types';
import { templateNames, type TemplateName } from '../lib/templates';

export function TemplateGallery({
  onApply,
  intensity,
  customPresets,
  onApplyCustom,
  onSaveCustom,
  onDeleteCustom,
  onCopyPresetSource,
}: {
  onApply: (template: TemplateName) => void;
  intensity: Intensity;
  customPresets: CustomPreset[];
  onApplyCustom: (preset: CustomPreset) => void;
  onSaveCustom: (name: string) => void;
  onDeleteCustom: (id: string) => void;
  onCopyPresetSource: (preset: CustomPreset) => void;
}) {
  const [name, setName] = useState('');

  return (
    <section className="rounded-lg border border-line bg-panel p-3 shadow-glow">
      <h2 className="mb-3 text-sm font-semibold text-slate-200">Templates</h2>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
        {templateNames.map((template) => (
          <button
            key={template}
            className="rounded-md border border-line bg-ink/60 px-3 py-2 text-left text-sm text-slate-300 hover:border-cyan-300 hover:text-cyan-100"
            onClick={() => onApply(template)}
          >
            {template}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-slate-500">Templates apply at level {intensity || 1} and remain editable.</p>
      <div className="mt-4 border-t border-line pt-4">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Custom Presets</h3>
        <div className="flex gap-2">
          <input
            className="min-w-0 flex-1 rounded-md border border-line bg-ink px-2 py-2 text-sm text-slate-100"
            placeholder="Preset name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button
            title="Save custom preset"
            className="rounded-md border border-line bg-ink/60 p-2 text-slate-300 hover:border-cyan-300"
            onClick={() => {
              onSaveCustom(name);
              setName('');
            }}
          >
            <Save size={16} />
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {customPresets.length === 0 ? (
            <p className="text-xs text-slate-500">Draw a canvas, name it, then save it here.</p>
          ) : (
            customPresets.map((preset) => (
              <div key={preset.id} className="flex gap-2">
                <button
                  className="min-w-0 flex-1 rounded-md border border-line bg-ink/60 px-3 py-2 text-left text-sm text-slate-300 hover:border-cyan-300 hover:text-cyan-100"
                  onClick={() => onApplyCustom(preset)}
                >
                  <span className="block truncate">{preset.name}</span>
                </button>
                <button
                  title={`Copy ${preset.name} default code`}
                  className="rounded-md border border-line bg-ink/60 p-2 text-slate-400 hover:border-cyan-300 hover:text-cyan-100"
                  onClick={() => onCopyPresetSource(preset)}
                >
                  <Code2 size={15} />
                </button>
                <button
                  title={`Delete ${preset.name}`}
                  className="rounded-md border border-line bg-ink/60 p-2 text-slate-400 hover:border-red-300 hover:text-red-200"
                  onClick={() => onDeleteCustom(preset.id)}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
