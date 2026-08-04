import { Download, Copy } from 'lucide-react';

export function ScriptGenerator({
  bash,
  powershell,
  year,
  onCopy,
  onDownload,
}: {
  bash: string;
  powershell: string;
  year: number;
  onCopy: (value: string, label: string) => void;
  onDownload: (value: string, filename: string) => void;
}) {
  return (
    <section className="rounded-lg border border-line bg-panel p-3 shadow-glow">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-slate-100">Generated Scripts</h2>
        <p className="text-xs text-slate-400">Run only inside a repository you own or are authorized to modify. Authentication uses your existing Git setup.</p>
      </div>
      <div className="grid gap-3">
        <ScriptBlock title="Bash" value={bash} onCopy={() => onCopy(bash, 'Bash script')} onDownload={() => onDownload(bash, `commit-canvas-${year}.sh`)} />
        <ScriptBlock title="PowerShell" value={powershell} onCopy={() => onCopy(powershell, 'PowerShell script')} onDownload={() => onDownload(powershell, `commit-canvas-${year}.ps1`)} />
      </div>
    </section>
  );
}

function ScriptBlock({ title, value, onCopy, onDownload }: { title: string; value: string; onCopy: () => void; onDownload: () => void }) {
  return (
    <div className="rounded-lg border border-line bg-ink/70">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <span className="text-sm font-medium text-slate-200">{title}</span>
        <div className="flex gap-2">
          <button className="rounded-md border border-line p-2 text-slate-300 hover:border-cyan-300" title="Copy" onClick={onCopy}><Copy size={15} /></button>
          <button className="rounded-md border border-line p-2 text-slate-300 hover:border-cyan-300" title="Download" onClick={onDownload}><Download size={15} /></button>
        </div>
      </div>
      <textarea className="h-44 w-full resize-none bg-transparent p-3 font-mono text-xs text-slate-300 outline-none" readOnly value={value} />
    </div>
  );
}
