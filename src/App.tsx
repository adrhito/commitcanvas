import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileDown, FileUp, HelpCircle, Save, Star, X } from 'lucide-react';
import { GridEditor } from './components/GridEditor';
import { Toolbar, colors } from './components/Toolbar';
import { TemplateGallery } from './components/TemplateGallery';
import { SettingsPanel } from './components/SettingsPanel';
import { ScriptGenerator } from './components/ScriptGenerator';
import { Education } from './components/Education';
import { applyPositionPreset, applyTemplate, customPresetToSource, defaultCustomPresets, renderTextToCells, type TemplateName } from './lib/templates';
import { buildCalendarGrid, normalizeCells } from './lib/calendarGrid';
import { generateBashScript, generatePowerShellScript } from './lib/scriptGeneration';
import { deleteCustomPreset, loadCustomPresets, loadDesigns, saveCustomPreset, saveDesign } from './lib/storage';
import type { Align, CustomPreset, Intensity, SavedDesign, ScriptConfig, TextSize, Tool } from './types';

const currentYear = new Date().getFullYear();
const defaultConfig: ScriptConfig = {
  year: currentYear,
  repoName: 'commit-canvas-art',
  branchName: 'main',
  remoteUrl: '',
  commitCounts: { 1: 1, 2: 3, 3: 6, 4: 10 },
  commitMessagePrefix: 'Commit Canvas',
  initializeRepo: true,
  autoPush: true,
  replaceExistingHistory: true,
};

function readableTextIntensity(background: Intensity, selected: Intensity): Intensity {
  if (selected > 0 && selected !== background) return selected;
  return background >= 3 ? 1 : 4;
}

export function App() {
  const [year, setYear] = useState(currentYear);
  const [cells, setCells] = useState<Record<string, Intensity>>({});
  const [tool, setTool] = useState<Tool>('pencil');
  const [intensity, setIntensity] = useState<Intensity>(3);
  const [backgroundIntensity, setBackgroundIntensity] = useState<Intensity>(0);
  const [config, setConfig] = useState<ScriptConfig>(defaultConfig);
  const [history, setHistory] = useState<Record<string, Intensity>[]>([{}]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [toast, setToast] = useState('');
  const [showInstructions, setShowInstructions] = useState(false);
  const [text, setText] = useState('HELLO');
  const [align, setAlign] = useState<Align>('center');
  const [textSize, setTextSize] = useState<TextSize>('large');
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>(() => loadDesigns());
  const [customPresets, setCustomPresets] = useState<CustomPreset[]>(() => [...defaultCustomPresets, ...loadCustomPresets()]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cellsRef = useRef(cells);
  const intensityRef = useRef<Intensity>(intensity);
  const backgroundIntensityRef = useRef<Intensity>(backgroundIntensity);
  const textRef = useRef(text);
  const alignRef = useRef<Align>(align);
  const textSizeRef = useRef<TextSize>(textSize);

  const commitConfig = useMemo(() => ({ ...config, year }), [config, year]);
  const bash = useMemo(() => generateBashScript(cells, commitConfig), [cells, commitConfig]);
  const powershell = useMemo(() => generatePowerShellScript(cells, commitConfig), [cells, commitConfig]);
  const filled = useMemo(() => {
    const counts = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0 } as Record<Intensity, number>;
    Object.values(cells).forEach((value) => counts[value]++);
    return counts;
  }, [cells]);

  useEffect(() => {
    setConfig((previous) => ({ ...previous, year }));
    setCells((previous) => normalizeCells(year, previous));
  }, [year]);

  useEffect(() => {
    cellsRef.current = cells;
  }, [cells]);

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      const meta = event.ctrlKey || event.metaKey;
      if (meta && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        event.shiftKey ? redo() : undo();
      }
      if (meta && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  });

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(''), 2200);
  }

  function commit(next: Record<string, Intensity>) {
    const normalized = normalizeCells(year, next);
    cellsRef.current = normalized;
    setCells(normalized);
    const nextHistory = [...history.slice(0, historyIndex + 1), normalized].slice(-80);
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
  }

  function updateIntensity(next: Intensity) {
    intensityRef.current = next;
    setIntensity(next);
  }

  function updateText(next: string) {
    textRef.current = next;
    setText(next);
  }

  function updateAlign(next: Align) {
    alignRef.current = next;
    setAlign(next);
  }

  function updateTextSize(next: TextSize) {
    textSizeRef.current = next;
    setTextSize(next);
  }

  function paint(dateKey: string, value: Intensity) {
    const currentCells = cellsRef.current;
    const grid = buildCalendarGrid(year, currentCells);
    const target = grid.find((cell) => cell.dateKey === dateKey);
    if (!target?.inYear) return;

    if (tool === 'fill') {
      const replacement = value;
      const next = Object.fromEntries(grid.filter((cell) => cell.inYear).map((cell) => [cell.dateKey, replacement])) as Record<string, Intensity>;
      backgroundIntensityRef.current = replacement;
      setBackgroundIntensity(replacement);
      commit(next);
      return;
    }

    const next = { ...currentCells };
    if (value === 0) {
      delete next[dateKey];
    } else {
      next[dateKey] = value;
    }
    commit(next);
  }

  function undo() {
    if (historyIndex <= 0) return;
    setHistoryIndex(historyIndex - 1);
    setCells(history[historyIndex - 1]);
  }

  function redo() {
    if (historyIndex >= history.length - 1) return;
    setHistoryIndex(historyIndex + 1);
    setCells(history[historyIndex + 1]);
  }

  function apply(template: TemplateName) {
    commit(applyTemplate(template, year, intensity || 3));
    showToast(`${template} template applied`);
  }

  function saveCurrentAsCustomPreset(name: string) {
    const presetCells = buildCalendarGrid(year, cells)
      .filter((cell) => cell.inYear && cell.intensity > 0)
      .map((cell) => ({ column: cell.column, row: cell.row, intensity: cell.intensity }));

    if (presetCells.length === 0) {
      showToast('Draw something before saving a preset');
      return;
    }

    const preset: CustomPreset = {
      id: crypto.randomUUID(),
      name: name.trim() || `Preset ${customPresets.length + 1}`,
      cells: presetCells,
    };
    saveCustomPreset(preset);
    setCustomPresets([...defaultCustomPresets, ...loadCustomPresets()]);
    showToast(`${preset.name} saved`);
  }

  function applyCustomPreset(preset: CustomPreset) {
    commit(applyPositionPreset(preset, year));
    showToast(`${preset.name} applied`);
  }

  function removeCustomPreset(id: string) {
    if (defaultCustomPresets.some((preset) => preset.id === id)) {
      showToast('Default presets are edited in source code');
      return;
    }
    deleteCustomPreset(id);
    setCustomPresets([...defaultCustomPresets, ...loadCustomPresets()]);
    showToast('Preset deleted');
  }

  async function copyPresetSource(preset: CustomPreset) {
    await navigator.clipboard.writeText(customPresetToSource(preset));
    showToast('Default preset code copied');
  }

  function renderText() {
    const currentBackground = backgroundIntensityRef.current;
    const textIntensity = readableTextIntensity(currentBackground, intensityRef.current);
    const background = Object.fromEntries(
      buildCalendarGrid(year)
        .filter((cell) => cell.inYear && currentBackground > 0)
        .map((cell) => [cell.dateKey, currentBackground]),
    ) as Record<string, Intensity>;
    commit({ ...background, ...renderTextToCells(textRef.current, year, alignRef.current, textIntensity, textSizeRef.current) });
    showToast('Text rendered');
  }

  function download(value: string, filename: string, type = 'text/plain') {
    const url = URL.createObjectURL(new Blob([value], { type }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function copy(value: string, label: string) {
    await navigator.clipboard.writeText(value);
    showToast(`${label} copied`);
  }

  function exportJson() {
    const design: SavedDesign = { app: 'commit-canvas', version: 1, year, cells, config: commitConfig };
    download(JSON.stringify(design, null, 2), `commit-canvas-${year}.json`, 'application/json');
  }

  function importJson(file: File) {
    file.text().then((raw) => {
      const design = JSON.parse(raw) as SavedDesign;
      if (design.app !== 'commit-canvas') throw new Error('Invalid Commit Canvas file');
      loadDesign(design);
      showToast('Design imported');
    }).catch(() => showToast('Import failed'));
  }

  function loadDesign(design: SavedDesign) {
    const nextCells = normalizeCells(design.year, design.cells);
    cellsRef.current = nextCells;
    setYear(design.year);
    setConfig({ ...defaultConfig, ...design.config, year: design.year });
    setCells(nextCells);
    setHistory([nextCells]);
    setHistoryIndex(0);
  }

  function exportPng() {
    const grid = buildCalendarGrid(year, cells);
    const cell = 12;
    const gap = 3;
    const left = 58;
    const top = 34;
    const canvas = document.createElement('canvas');
    canvas.width = left + 53 * (cell + gap) + 22;
    canvas.height = top + 7 * (cell + gap) + 24;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0b1117';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px system-ui';
    ctx.fillText(`Commit Canvas ${year}`, 16, 22);
    grid.forEach((item) => {
      ctx.fillStyle = colors[item.intensity];
      ctx.globalAlpha = item.inYear ? 1 : 0.28;
      ctx.fillRect(left + item.column * (cell + gap), top + item.row * (cell + gap), cell, cell);
    });
    ctx.globalAlpha = 1;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `commit-canvas-${year}.png`;
      anchor.click();
      URL.revokeObjectURL(url);
    });
  }

  function saveLocal() {
    const design = { app: 'commit-canvas', version: 1, year, cells, config: commitConfig } as SavedDesign;
    saveDesign(design);
    setSavedDesigns(loadDesigns());
    showToast('Saved locally');
  }

  return (
    <main className="min-h-screen text-slate-100">
      <header className="sticky top-0 z-10 border-b border-line bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1580px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <PixelHeart />
            <div>
              <h1 className="text-lg font-semibold">Commit Canvas</h1>
              <p className="text-xs text-slate-400">Design artwork for GitHub's rolling contribution graph and generate local Git scripts.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select className="rounded-md border border-line bg-panel px-3 py-2 text-sm" value={year} onChange={(event) => setYear(Number(event.target.value))}>
              {Array.from({ length: 12 }, (_, index) => currentYear - 6 + index).map((item) => <option key={item}>{item}</option>)}
            </select>
            <TopButton label="Save" Icon={Save} onClick={saveLocal} />
            <TopButton label="JSON" Icon={FileDown} onClick={exportJson} />
            <TopButton label="PNG" Icon={Download} onClick={exportPng} />
            <TopButton label="Import" Icon={FileUp} onClick={() => fileInputRef.current?.click()} />
            <TopButton label="Instructions" Icon={HelpCircle} onClick={() => setShowInstructions(true)} />
            <TopLink label="Star" Icon={Star} href="https://github.com/adrhito/commitcanvas" />
            <input ref={fileInputRef} type="file" accept="application/json,.json" className="hidden" onChange={(event) => event.target.files?.[0] && importJson(event.target.files[0])} />
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[1580px] gap-4 px-4 py-4 lg:grid-cols-[220px_minmax(0,1fr)_310px]">
        <aside className="min-w-0 space-y-4">
          <Toolbar tool={tool} setTool={setTool} intensity={intensity} setIntensity={updateIntensity} onUndo={undo} onRedo={redo} onClear={() => commit({})} onInvert={() => {
            const next: Record<string, Intensity> = {};
            buildCalendarGrid(year, cells).forEach((cell) => {
              if (cell.inYear) next[cell.dateKey] = cell.intensity === 0 ? intensity || 3 : 0;
            });
            commit(next);
          }} />
          <TemplateGallery
            intensity={intensity}
            onApply={apply}
            customPresets={customPresets}
            onApplyCustom={applyCustomPreset}
            onSaveCustom={saveCurrentAsCustomPreset}
            onDeleteCustom={removeCustomPreset}
            onCopyPresetSource={copyPresetSource}
          />
        </aside>
        <div className="min-w-0 space-y-4">
          <GridEditor year={year} cells={cells} tool={tool} intensity={intensity} onPaint={paint} />
          <ScriptGenerator bash={bash} powershell={powershell} year={year} onCopy={copy} onDownload={download} />
          <Education />
        </div>
        <div className="min-w-0">
          <SettingsPanel
            config={commitConfig}
            setConfig={setConfig}
            text={text}
            setText={updateText}
            align={align}
            setAlign={updateAlign}
            textSize={textSize}
            setTextSize={updateTextSize}
            onRenderText={renderText}
            filled={filled}
            savedDesigns={savedDesigns}
            onLoadDesign={loadDesign}
          />
        </div>
      </div>
      {showInstructions && (
        <div className="fixed inset-0 z-20 grid place-items-center bg-black/60 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="instructions-title">
          <section className="max-h-[86vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-line bg-panel p-4 text-sm text-slate-300 shadow-glow">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 id="instructions-title" className="text-base font-semibold text-slate-100">Put This Art On Your GitHub Profile</h2>
              <button className="rounded-md border border-line bg-ink/70 p-2 text-slate-300 hover:border-cyan-300 hover:text-cyan-100" title="Close instructions" onClick={() => setShowInstructions(false)}>
                <X size={16} />
              </button>
            </div>
            <ol className="space-y-3">
              <li><span className="font-semibold text-slate-100">1.</span> Sign in to GitHub. If <span className="text-cyan-100">git --version</span> does not work in your terminal, install Git before continuing.</li>
              <li><span className="font-semibold text-slate-100">2.</span> On GitHub, create or choose an art-only repository, such as <span className="text-cyan-100">commit-canvas-art</span>. Do not use a repository with work you care about.</li>
              <li><span className="font-semibold text-slate-100">3.</span> In Commit Canvas, put the local folder name in <span className="text-cyan-100">Local folder name</span>. You can reuse the same folder and same repository for new designs.</li>
              <li><span className="font-semibold text-slate-100">4.</span> Copy the GitHub repository URL. It looks like <span className="text-cyan-100">https://github.com/your-name/your-repo.git</span>. Paste that URL into <span className="text-cyan-100">GitHub repository URL</span>. The script uses it for <span className="text-cyan-100">origin</span>.</li>
              <li><span className="font-semibold text-slate-100">5.</span> Make sure Git has your name and a GitHub email. If the script says they are missing, run the two commands it prints, then run the script again.</li>
              <li><span className="font-semibold text-slate-100">6.</span> Leave <span className="text-cyan-100">Branch name</span> as <span className="text-cyan-100">main</span>. Keep <span className="text-cyan-100">Initialize a new repository</span> and <span className="text-cyan-100">Offer confirmed push</span> checked.</li>
              <li><span className="font-semibold text-slate-100">7.</span> Draw your art. The current year follows GitHub's rolling one-year profile graph ending today, not January 1 through December 31.</li>
              <li><span className="font-semibold text-slate-100">8.</span> In Generated Scripts, click <span className="text-cyan-100">Download PowerShell Script</span>. Open PowerShell and run the saved file by its full path, as shown below. Do not paste the script into the PowerShell window: PowerShell would answer the script's own confirmation prompts with the remaining pasted lines and cancel the run.</li>
              <li><span className="font-semibold text-slate-100">9.</span> If the script warns that it will replace history, type <span className="text-cyan-100">replace</span> only if this is an art-only repository you are willing to overwrite.</li>
            </ol>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <div className="rounded-md border border-line bg-ink/60 p-3">
                <p className="font-semibold text-slate-100">Windows command</p>
                <p className="mt-1 text-xs text-slate-400">Run the downloaded file by its full path:</p>
                <p className="font-mono text-xs text-cyan-100">powershell -ExecutionPolicy Bypass -File "D:\commit-canvas-{year}.ps1"</p>
                <p className="mt-2 text-xs text-slate-400">If your browser renamed the download, use that exact full path:</p>
                <p className="font-mono text-xs text-cyan-100">powershell -ExecutionPolicy Bypass -File "D:\commit-canvas-{year} (1).ps1"</p>
                <p className="mt-2 text-xs text-slate-400">Only use this shorter version when PowerShell is open in the same folder as the downloaded file:</p>
                <p className="font-mono text-xs text-cyan-100">powershell -ExecutionPolicy Bypass -File ".\commit-canvas-{year}.ps1"</p>
              </div>
              <div className="rounded-md border border-line bg-ink/60 p-3">
                <p className="font-semibold text-slate-100">macOS or Linux commands</p>
                <p className="mt-1 font-mono text-xs text-cyan-100">chmod +x commit-canvas-{year}.sh</p>
                <p className="font-mono text-xs text-cyan-100">./commit-canvas-{year}.sh</p>
              </div>
            </div>
            <ol className="mt-3 space-y-3" start={10}>
              <li><span className="font-semibold text-slate-100">10.</span> When the script asks <span className="text-cyan-100">Push branch to origin now?</span>, type <span className="text-cyan-100">yes</span>. If it asks for a GitHub repository URL, paste the URL for your art repository.</li>
              <li><span className="font-semibold text-slate-100">11.</span> Open your GitHub profile and wait a few minutes. The graph should update if GitHub counts the commits.</li>
            </ol>
            <div className="mt-4 rounded-md border border-line bg-ink/60 p-3 text-xs text-slate-400">
              <p className="font-semibold text-slate-200">What can be cleared</p>
              <p className="mt-1">Commit Canvas can replace the history of the configured art repository branch after typed confirmation. It cannot clear unrelated GitHub profile contributions from other repositories, organizations, issues, or pull requests.</p>
            </div>
            <div className="mt-4 rounded-md border border-line bg-ink/60 p-3 text-xs text-slate-400">
              <p className="font-semibold text-slate-200">If you already made commits but did not push</p>
              <p className="mt-1">Run these inside the folder where the commits were created:</p>
              <p className="mt-2 font-mono text-cyan-100">git remote get-url origin *&gt; $null</p>
              <p className="font-mono text-cyan-100">if ($LASTEXITCODE -eq 0) {'{'} git remote set-url origin https://github.com/YOUR-USERNAME/YOUR-REPO.git {'}'} else {'{'} git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git {'}'}</p>
              <p className="font-mono text-cyan-100">git push -u origin main</p>
            </div>
            <div className="mt-4 rounded-md border border-line bg-ink/60 p-3 text-xs text-slate-400">
              <p className="font-semibold text-slate-200">If the art does not appear</p>
              <p className="mt-1">Check that Git is using an email attached to your GitHub account, the commits are on <span className="text-cyan-100">main</span>, and your contribution settings allow the commits to show. GitHub controls which contributions count.</p>
              <p className="mt-2">Use <span className="text-cyan-100">JSON</span> to save this design and <span className="text-cyan-100">Import</span> to restore it later. PNG is only a preview image.</p>
            </div>
            <div className="mt-4 rounded-md border border-line bg-ink/60 p-3 text-xs text-slate-400">
              <p className="font-semibold text-slate-200">Enjoying Commit Canvas?</p>
              <p className="mt-1">A GitHub star helps other people find the project.</p>
              <a
                className="mt-3 inline-flex items-center gap-2 rounded-md border border-line bg-panel px-3 py-2 text-sm font-medium text-slate-200 hover:border-cyan-300 hover:text-cyan-100"
                href="https://github.com/adrhito/commitcanvas"
                target="_blank"
                rel="noreferrer"
              >
                <Star size={15} />
                Star on GitHub
              </a>
            </div>
          </section>
        </div>
      )}
      {toast && <div className="fixed bottom-4 left-1/2 -translate-x-1/2 rounded-md border border-cyan-300/30 bg-panel px-4 py-2 text-sm text-cyan-100 shadow-glow">{toast}</div>}
    </main>
  );
}

function TopButton({ label, Icon, onClick }: { label: string; Icon: typeof Save; onClick: () => void }) {
  return (
    <button className="flex items-center gap-2 rounded-md border border-line bg-panel px-3 py-2 text-sm text-slate-300 hover:border-cyan-300 hover:text-cyan-100" onClick={onClick}>
      <Icon size={15} />
      <span>{label}</span>
    </button>
  );
}

function TopLink({ label, Icon, href }: { label: string; Icon: typeof Save; href: string }) {
  return (
    <a className="flex items-center gap-2 rounded-md border border-line bg-panel px-3 py-2 text-sm text-slate-300 hover:border-cyan-300 hover:text-cyan-100" href={href} target="_blank" rel="noreferrer">
      <Icon size={15} />
      <span>{label}</span>
    </a>
  );
}

function PixelHeart() {
  const pixels = [
    '0110110',
    '1111111',
    '1111111',
    '0111110',
    '0011100',
    '0001000',
  ];

  return (
    <div className="grid grid-cols-7 gap-[1px]" title="Commit Canvas" aria-hidden="true">
      {pixels.flatMap((row, rowIndex) =>
        [...row].map((value, columnIndex) => (
          <span
            key={`${rowIndex}-${columnIndex}`}
            className="h-[3px] w-[3px]"
            style={{ backgroundColor: value === '1' ? colors[4] : 'transparent' }}
          />
        )),
      )}
    </div>
  );
}
