export function Education() {
  return (
    <section className="rounded-lg border border-line bg-panel p-4 text-sm text-slate-300 shadow-glow">
      <h2 className="mb-2 text-sm font-semibold text-slate-100">Contribution Notes</h2>
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        <p>GitHub controls which commits qualify for contribution graphs, so visual results are not guaranteed.</p>
        <p>The commit email must be associated with the account whose graph should show the work.</p>
        <p>Commits generally need to land on the default branch or another eligible branch.</p>
        <p>Private contributions may appear differently depending on account visibility settings.</p>
        <p>Replacement mode force-updates only the configured art repository branch after typed confirmation.</p>
        <p>Commit Canvas cannot remove contributions from other repositories, issues, pull requests, or organization activity on a GitHub account.</p>
        <p>Use this as a creative visualization and educational Git project, not to misrepresent development activity.</p>
      </div>
    </section>
  );
}
