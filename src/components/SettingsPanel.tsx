import type { Align, Intensity, SavedDesign, ScriptConfig, TextSize } from '../types';

export function SettingsPanel({
  config,
  setConfig,
  text,
  setText,
  align,
  setAlign,
  textSize,
  setTextSize,
  onRenderText,
  filled,
  savedDesigns,
  onLoadDesign,
}: {
  config: ScriptConfig;
  setConfig: (config: ScriptConfig) => void;
  text: string;
  setText: (text: string) => void;
  align: Align;
  setAlign: (align: Align) => void;
  textSize: TextSize;
  setTextSize: (size: TextSize) => void;
  onRenderText: () => void;
  filled: Record<Intensity, number>;
  savedDesigns: SavedDesign[];
  onLoadDesign: (design: SavedDesign) => void;
}) {
  const patch = (next: Partial<ScriptConfig>) => setConfig({ ...config, ...next });
  return (
    <aside className="space-y-4">
      <section className="rounded-lg border border-line bg-panel p-3 shadow-glow">
        <h2 className="mb-3 text-sm font-semibold text-slate-200">Script Settings</h2>
        <div className="space-y-3">
          <Field label="Local folder name" value={config.repoName} onChange={(value) => patch({ repoName: value })} placeholder="commit-canvas-art" />
          <Field label="Branch name" value={config.branchName} onChange={(value) => patch({ branchName: value })} />
          <Field label="GitHub repository URL" value={config.remoteUrl ?? ''} onChange={(value) => patch({ remoteUrl: value })} placeholder="https://github.com/you/your-repo.git" />
          <p className="-mt-2 text-xs text-slate-500">Used for `git remote add origin` so the script can push your art.</p>
          <Field label="Commit prefix" value={config.commitMessagePrefix} onChange={(value) => patch({ commitMessagePrefix: value })} />
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={config.initializeRepo} onChange={(event) => patch({ initializeRepo: event.target.checked })} />
            Initialize a new repository
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={config.autoPush} onChange={(event) => patch({ autoPush: event.target.checked })} />
            Offer confirmed push
          </label>
          <label className="flex items-start gap-2 text-sm text-slate-300">
            <input className="mt-1" type="checkbox" checked={config.replaceExistingHistory} onChange={(event) => patch({ replaceExistingHistory: event.target.checked })} />
            <span>
              Replace existing art repo history
              <span className="mt-1 block text-xs text-amber-200/80">Requires typed confirmation and force-updates only this configured branch. It cannot clear unrelated GitHub profile activity from other repositories.</span>
            </span>
          </label>
        </div>
      </section>
      <section className="rounded-lg border border-line bg-panel p-3 shadow-glow">
        <h2 className="mb-3 text-sm font-semibold text-slate-200">Commit Counts</h2>
        <div className="grid grid-cols-2 gap-2">
          {[1, 2, 3, 4].map((level) => (
            <label key={level} className="text-xs text-slate-400">
              Level {level}
              <input
                className="mt-1 w-full rounded-md border border-line bg-ink px-2 py-1 text-slate-100"
                type="number"
                min="1"
                max="40"
                value={config.commitCounts[level as 1 | 2 | 3 | 4]}
                onChange={(event) =>
                  patch({
                    commitCounts: { ...config.commitCounts, [level]: Math.max(1, Number(event.target.value)) },
                  })
                }
              />
            </label>
          ))}
        </div>
      </section>
      <section className="rounded-lg border border-line bg-panel p-3 shadow-glow">
        <h2 className="mb-3 text-sm font-semibold text-slate-200">Text Tool</h2>
        <input className="w-full rounded-md border border-line bg-ink px-3 py-2 text-slate-100" maxLength={8} value={text} onChange={(event) => setText(event.target.value)} />
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(['left', 'center', 'right'] as const).map((item) => (
            <button key={item} className={`rounded-md border px-2 py-1 text-sm ${align === item ? 'border-cyan-300 text-cyan-100' : 'border-line text-slate-300'}`} onClick={() => setAlign(item)}>
              {item}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(['small', 'medium', 'large'] as const).map((item) => (
            <button key={item} className={`rounded-md border px-2 py-1 text-sm ${textSize === item ? 'border-cyan-300 text-cyan-100' : 'border-line text-slate-300'}`} onClick={() => setTextSize(item)}>
              {item}
            </button>
          ))}
        </div>
        <button className="mt-2 w-full rounded-md bg-cyan-400 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-300" onClick={onRenderText}>
          Render text
        </button>
      </section>
      <section className="rounded-lg border border-line bg-panel p-3 text-sm text-slate-300 shadow-glow">
        <h2 className="mb-2 text-sm font-semibold text-slate-200">Preview Totals</h2>
        {[1, 2, 3, 4].map((level) => (
          <div key={level} className="flex justify-between border-b border-line/60 py-1 last:border-0">
            <span>Level {level}</span>
            <span>{filled[level as Intensity] ?? 0} days</span>
          </div>
        ))}
      </section>
      <section className="rounded-lg border border-line bg-panel p-3 shadow-glow">
        <h2 className="mb-3 text-sm font-semibold text-slate-200">Local Saves</h2>
        {savedDesigns.length === 0 ? (
          <p className="text-sm text-slate-500">No saved designs yet.</p>
        ) : (
          <div className="space-y-2">
            {savedDesigns.map((design) => (
              <button
                key={`${design.year}-${Object.keys(design.cells).length}`}
                className="flex w-full items-center justify-between rounded-md border border-line bg-ink/60 px-3 py-2 text-sm text-slate-300 hover:border-cyan-300"
                onClick={() => onLoadDesign(design)}
              >
                <span>{design.year}</span>
                <span>{Object.keys(design.cells).length} days</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </aside>
  );
}

function Field({ label, value, onChange, placeholder = '' }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <label className="block text-xs text-slate-400">
      {label}
      <input className="mt-1 w-full rounded-md border border-line bg-ink px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600" value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
