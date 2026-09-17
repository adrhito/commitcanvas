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
    expect(script).toContain('git config --global user.name "Your Name"');
    expect(script).not.toContain('\\"Your Name\\"');
    expect(script).toContain('# powershell -ExecutionPolicy Bypass -File "D:\\commit-canvas.ps1"');
  });

  it('refuses to run when PowerShell has no script file, which is what pasting looks like', () => {
    const script = generatePowerShellScript({ '2026-01-01': 1 }, { ...config, initializeRepo: true });

    expect(script).toContain('if (-not $PSCommandPath) {');
    expect(script).toContain('not by pasting it into a PowerShell window');
    // The guard has to come before anything that prompts or touches the disk.
    expect(script.indexOf('$PSCommandPath')).toBeLessThan(script.indexOf('Read-Host'));
    expect(script.indexOf('$PSCommandPath')).toBeLessThan(script.indexOf('git init'));
    // $PSScriptRoot is empty in that same case, so the folder is anchored to the script file instead.
    expect(script).toContain('$StartDirectory = Split-Path -Parent $PSCommandPath');
    expect(script).not.toContain('$PSScriptRoot');
  });

  it('refuses to run bash prompts without a terminal', () => {
    const script = generateBashScript({ '2026-01-01': 1 }, { ...config, initializeRepo: true });

    expect(script).toContain('if [ ! -t 0 ]; then');
    expect(script.indexOf('if [ ! -t 0 ]; then')).toBeLessThan(script.indexOf('read -r -p'));
  });

  it('probes git through a helper instead of redirecting native stderr', () => {
    const script = generatePowerShellScript({ '2026-01-01': 1 }, { ...config, initializeRepo: true, replaceExistingHistory: true });

    // Under $ErrorActionPreference = "Stop", Windows PowerShell 5.1 turns native stderr into a
    // terminating NativeCommandError, so these redirections used to end the run before any commit.
    expect(script).not.toContain('git remote get-url origin *> $null');
    expect(script).not.toContain('git remote get-url origin 2>$null');
    expect(script).not.toContain('git fetch origin $BranchName *> $null');
    expect(script).not.toContain('git config user.name *> $null');
    expect(script).toContain('function Invoke-GitQuiet {');
    expect(script).toContain('$OriginLookup = Invoke-GitQuiet remote get-url origin');
    expect(script).toContain('Invoke-GitQuiet fetch origin $BranchName | Out-Null');
    expect(script).toContain('$GitUserName = Invoke-GitQuiet config user.name');
  });

  it('checks that the commits landed before offering to push', () => {
    const powershell = generatePowerShellScript({ '2026-01-01': 2 }, { ...config, initializeRepo: true });
    const bash = generateBashScript({ '2026-01-01': 2 }, { ...config, initializeRepo: true });

    expect(powershell).toContain('$ExpectedCommits = 2');
    expect(powershell).toContain('$CommitCountLookup = Invoke-GitQuiet rev-list --count HEAD');
    expect(powershell.indexOf('$ExpectedCommits = 2')).toBeLessThan(powershell.indexOf('Read-Host "Push branch'));
    expect(bash).toContain('EXPECTED_COMMITS=2');
    expect(bash.indexOf('EXPECTED_COMMITS=2')).toBeLessThan(bash.indexOf('read -r -p "Push branch'));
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

  it('defines $ReplaceHistory even when it does not initialize a repository', () => {
    const script = generatePowerShellScript({ '2026-01-01': 1 }, config);

    expect(script).toContain('$ReplaceHistory = $false');
    expect(script.indexOf('$ReplaceHistory = $false')).toBeLessThan(script.indexOf('if ($ReplaceHistory) {'));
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

  it('prints manual push commands that work when confirmed push is disabled', () => {
    const script = generatePowerShellScript({ '2026-01-01': 1 }, { ...config, autoPush: false });

    expect(script).not.toContain('*> $null');
    expect(script).toContain('git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git');
    expect(script).toContain('git push -u origin $BranchName');
  });
});
