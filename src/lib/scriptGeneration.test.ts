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
};

describe('script generation', () => {
  it('generates dated bash commits and avoids destructive git commands', () => {
    const script = generateBashScript({ '2026-01-01': 2 }, config);
    expect(script.match(/git commit/g)).toHaveLength(2);
    expect(script).toContain('GIT_AUTHOR_DATE="2026-01-01T12:00:00"');
    expect(script).toContain('git remote add origin "$REMOTE_URL"');
    expect(script).toContain('https://github.com/example/art-repo.git');
    expect(script).not.toMatch(/force|reset --hard|push -f/);
  });

  it('generates PowerShell commits with confirmation before push', () => {
    const script = generatePowerShellScript({ '2026-01-01': 1 }, config);
    expect(script).toContain('Read-Host "Push branch to origin now? Type yes to continue"');
    expect(script).toContain('$env:GIT_COMMITTER_DATE = "2026-01-01T12:00:00"');
    expect(script).toContain('git remote add origin $RemoteUrl');
    expect(script).toContain('# powershell -ExecutionPolicy Bypass -File "D:\\commit-canvas.ps1"');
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
    expect(script).toContain("$RemoteUrl = 'https://github.com/adrhito/commit-canvas-art'");
    expect(script).not.toContain("$RepoName = 'https://github.com/adrhito/commit-canvas-art'");
  });
});
