import { describe, expect, it } from 'vitest';
import type { ScriptConfig } from '../types';
import { generateBashScript, generatePowerShellScript } from './scriptGeneration';

const config: ScriptConfig = {
  year: 2026,
  repoName: 'art-repo',
  branchName: 'main',
  remoteUrl: 'https://github.com/example/art-repo.git',
  commitCounts: { 1: 1, 2: 2, 3: 3, 4: 4 },
  commitMessagePrefix: 'art',
  initializeRepo: false,
  autoPush: true,
  replaceExistingHistory: false,
};

describe('script generation', () => {
  it('generates dated bash commits and avoids destructive git commands', () => {
    const script = generateBashScript({ '2026-01-01': 2 }, { ...config, initializeRepo: true });
    expect(script.match(/git commit/g)).toHaveLength(2);
    expect(script).toContain('GIT_AUTHOR_DATE="2026-01-01T12:00:00"');
    expect(script).toContain('git remote add origin "$REMOTE_URL"');
    expect(script).toContain('https://github.com/example/art-repo.git');
    expect(script).toContain('Using new local folder $REPO_NAME because $BASE_REPO_NAME already exists.');
    expect(script).not.toMatch(/force|reset --hard|push -f/);
  });

  it('generates PowerShell commits with confirmation before push', () => {
    const script = generatePowerShellScript({ '2026-01-01': 1 }, config);
    expect(script).toContain('Read-Host "Push branch to origin now? Type yes to continue"');
    expect(script).toContain('Read-Host "Paste your GitHub repository URL, then press Enter"');
    expect(script).toContain('$env:GIT_COMMITTER_DATE = "2026-01-01T12:00:00"');
    expect(script).toContain('git remote add origin $RemoteUrl');
    expect(script).toContain('git remote get-url origin *> $null');
    expect(script).not.toContain('if (git remote get-url origin');
    expect(script).not.toContain('if (-not (git remote get-url origin');
    expect(script).toContain('git config --global user.name "Your Name"');
    expect(script).not.toContain('\\"Your Name\\"');
    expect(script).toContain('# powershell -ExecutionPolicy Bypass -File "D:\\commit-canvas.ps1"');
  });

  it('generates explicit replacement mode with typed confirmation and force-with-lease', () => {
    const script = generatePowerShellScript({ '2026-01-01': 1 }, { ...config, initializeRepo: true, replaceExistingHistory: true });

    expect(script).toContain('$ReplaceExistingHistory = $true');
    expect(script).toContain('Type replace to continue');
    expect(script).toContain('git checkout --orphan $ReplacementBranch');
    expect(script).toContain('Type replace again to force-update the remote branch');
    expect(script).toContain('git push --force-with-lease -u origin $BranchName');
  });

  it('exits before setup when there are no filled cells', () => {
    const script = generatePowerShellScript({}, { ...config, initializeRepo: true });

    expect(script).toContain('Write-Host "No filled cells were selected; nothing to commit."');
    expect(script.indexOf('No filled cells were selected')).toBeLessThan(script.indexOf('git init'));
  });

  it('asks for a GitHub URL at push time when PowerShell has no prefilled remote', () => {
    const script = generatePowerShellScript({ '2026-01-01': 1 }, { ...config, remoteUrl: '' });

    expect(script).toContain('No GitHub repository URL was prefilled');
    expect(script).toContain('$RemoteUrl = Read-Host "Paste your GitHub repository URL, then press Enter"');
    expect(script).toContain('git remote add origin $RemoteUrl');
  });

  it('treats an accidental URL folder name as a remote URL', () => {
    const urlConfig = {
      ...config,
      repoName: 'https://github.com/adrhito/commit-canvas-art',
      remoteUrl: '',
      initializeRepo: true,
    };
    const script = generatePowerShellScript({ '2026-01-01': 1 }, urlConfig);

    expect(script).toContain("$RepoName = 'commit-canvas-art'");
    expect(script).toContain('$RepoPath = Join-Path $StartDirectory $RepoName');
    expect(script).toContain('Using new local folder $RepoName because $BaseRepoName already exists.');
    expect(script).toContain("$RemoteUrl = 'https://github.com/adrhito/commit-canvas-art'");
    expect(script).not.toContain("$RepoName = 'https://github.com/adrhito/commit-canvas-art'");
  });

  it('prints manual push commands when confirmed push is disabled', () => {
    const script = generatePowerShellScript({ '2026-01-01': 1 }, { ...config, autoPush: false });

    expect(script).toContain("Write-Host '  git remote get-url origin *> $null'");
    expect(script).toContain('git remote set-url origin https://github.com/YOUR-USERNAME/YOUR-REPO.git');
    expect(script).toContain('git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git');
    expect(script).toContain('git push -u origin $BranchName');
  });
});
