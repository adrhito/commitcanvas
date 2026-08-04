import { Download, Copy, Terminal } from 'lucide-react';

export function ScriptGenerator({
  bash,
  powershell,
  onCopy,
  onDownload,
}: {
  bash: string;
  powershell: string;
  onCopy: (value: string, label: string) => void;
  onDownload: (value: string, filename: string) => void;
}) {
  return (
    <section className="rounded-lg border border-line bg-panel p-3 shadow-glow">
      <div className="mb-3">
        <h2 className="text-sm font-semibold text-slate-100">Generated Scripts</h2>
        <p className="text-xs text-slate-400">Windows users can copy the PowerShell block and paste it directly into PowerShell. Run only for a repository you own or are authorized to modify.</p>
      </div>
      <div className="grid gap-3">
        <div className="rounded-lg border border-cyan-300/30 bg-cyan-300/5 p-3">
          <button className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-cyan-300 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-200" onClick={() => onCopy(powershell, 'PowerShell script')}>
            <Terminal size={16} />
            Copy PowerShell To Paste
          </button>
          <p className="mt-2 text-xs text-slate-400">After copying, open PowerShell, paste the whole block, and press Enter.</p>
        </div>
        <ScriptBlock title="PowerShell" value={powershell} onCopy={() => onCopy(powershell, 'PowerShell script')} onDownload={() => onDownload(powershell, `commit-canvas.ps1`)} />
        <ScriptBlock title="Bash" value={bash} onCopy={() => onCopy(bash, 'Bash script')} onDownload={() => onDownload(bash, `commit-canvas.sh`)} />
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
