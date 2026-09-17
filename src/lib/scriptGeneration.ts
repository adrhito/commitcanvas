import type { Intensity, ScriptConfig } from '../types';
import { filledDates } from './calendarGrid';

const fileName = 'contribution-art.txt';

function sh(value: string): string {
  return `'${value.replaceAll("'", "'\"'\"'")}'`;
}

function ps(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

function commitRows(year: number, cells: Record<string, Intensity>, config: ScriptConfig) {
  return filledDates(year, cells).flatMap(({ dateKey, intensity }) =>
    Array.from({ length: config.commitCounts[intensity as 1 | 2 | 3 | 4] }, (_, index) => ({
      dateKey,
      index: index + 1,
      total: config.commitCounts[intensity as 1 | 2 | 3 | 4],
    })),
  );
}

function isRemoteUrl(value: string): boolean {
  return /^(https?:\/\/|ssh:\/\/|git@)/.test(value.trim());
}

function sanitizeFolderName(value: string): string {
  const cleaned = value
    .replace(/\.git$/i, '')
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/^\.+|\.+$/g, '')
    .replace(/-+/g, '-')
    .trim();
  return cleaned || 'commit-canvas-art';
}

function repoFolderName(config: ScriptConfig): string {
  const value = config.repoName.trim();
  if (!isRemoteUrl(value)) return sanitizeFolderName(value);
  const withoutTrailingSlash = value.replace(/\/+$/, '');
  return sanitizeFolderName(withoutTrailingSlash.split('/').pop() ?? '');
}

function remoteUrl(config: ScriptConfig): string {
  const explicitRemote = config.remoteUrl?.trim() ?? '';
  if (explicitRemote) return explicitRemote;
  const repoName = config.repoName.trim();
  return isRemoteUrl(repoName) ? repoName : '';
}

export function generateBashScript(cells: Record<string, Intensity>, config: ScriptConfig): string {
  const rows = commitRows(config.year, cells, config);
  const folderName = repoFolderName(config);
  const replaceExistingHistory = config.replaceExistingHistory;
  const prompts = replaceExistingHistory || config.autoPush;
  const emptyBlock = rows.length
    ? []
    : ['echo "No filled cells were selected; nothing to commit."', 'exit 0'];
  // The script asks for typed confirmation, so stdin has to be the terminal. Piping the script
  // into bash (curl ... | bash) makes read consume the script's own remaining lines as answers.
  const stdinGuard = prompts
    ? [
        'if [ ! -t 0 ]; then',
        '  echo "Run this script from a saved file in an interactive terminal:"',
        '  echo "  chmod +x commit-canvas.sh && ./commit-canvas.sh"',
        '  echo "It asks for typed confirmation, so piping it into bash would feed the script to its own prompts."',
        '  exit 1',
        'fi',
      ]
    : [];
  const setup = config.initializeRepo
    ? [
        `REPO_NAME=${sh(folderName)}`,
        `REPLACE_EXISTING_HISTORY=${replaceExistingHistory ? 'true' : 'false'}`,
        'REPLACE_HISTORY=false',
        'BASE_REPO_NAME="$REPO_NAME"',
        'if [ "$REPLACE_EXISTING_HISTORY" = "true" ]; then',
        '  echo "WARNING: This will replace the local contents and branch history for $REPO_NAME."',
        '  echo "It only affects this configured art repository and branch. It cannot remove contributions from other repositories on your GitHub profile."',
        '  read -r -p "Type replace to continue: " CONFIRM_REPLACE',
        '  if [ "$CONFIRM_REPLACE" != "replace" ]; then echo "Replacement cancelled."; exit 1; fi',
        '  REPLACE_HISTORY=true',
        'fi',
        'if [ -d "$REPO_NAME" ] && [ -n "$(find "$REPO_NAME" -mindepth 1 -maxdepth 1 2>/dev/null)" ]; then',
        '  if [ "$REPLACE_HISTORY" = "true" ]; then',
        '    cd "$REPO_NAME"',
        '  else',
        '    COUNTER=2',
        '    while [ -d "$REPO_NAME" ] && [ -n "$(find "$REPO_NAME" -mindepth 1 -maxdepth 1 2>/dev/null)" ]; do',
        '      REPO_NAME="$BASE_REPO_NAME-$COUNTER"',
        '      COUNTER=$((COUNTER + 1))',
        '    done',
        '    if [ "$REPO_NAME" != "$BASE_REPO_NAME" ]; then echo "Using new local folder $REPO_NAME because $BASE_REPO_NAME already exists."; fi',
        '    mkdir -p "$REPO_NAME"',
        '    cd "$REPO_NAME"',
        '  fi',
        'else',
        '  mkdir -p "$REPO_NAME"',
        '  cd "$REPO_NAME"',
        'fi',
        'git init',
      ]
    : ['if [ ! -d .git ]; then echo "Run this inside a Git repository, or enable new repository initialization."; exit 1; fi'];
  const remote = remoteUrl(config);
  const remoteBlock = remote
    ? [
        `REMOTE_URL=${sh(remote)}`,
        'if [ "${REPLACE_HISTORY:-false}" = "true" ]; then',
        '  if git remote get-url origin >/dev/null 2>&1; then',
        '    CURRENT_REMOTE="$(git remote get-url origin)"',
        '    if [ "$CURRENT_REMOTE" != "$REMOTE_URL" ]; then',
        '      echo "This local folder points to $CURRENT_REMOTE, not $REMOTE_URL. Use the matching art repository URL or a different folder."',
        '      exit 1',
        '    fi',
        '  else',
        '    git remote add origin "$REMOTE_URL"',
        '  fi',
        'else',
        '  if git remote get-url origin >/dev/null 2>&1; then',
        '    git remote set-url origin "$REMOTE_URL"',
        '  else',
        '    git remote add origin "$REMOTE_URL"',
        '  fi',
        'fi',
      ]
    : ['echo "No GitHub repository URL was provided. Add origin manually before pushing."'];
  const branchBlock = replaceExistingHistory
    ? [
        'REPLACEMENT_BRANCH="commit-canvas-replacement-$(date +%s)"',
        'git checkout --orphan "$REPLACEMENT_BRANCH"',
        'git rm -rf . >/dev/null 2>&1 || true',
        'find . -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +',
      ]
    : ['git checkout -B "$BRANCH_NAME"'];
  const finalizeBranchBlock = replaceExistingHistory ? ['git branch -M "$BRANCH_NAME"'] : [];
  // Commits can fail quietly (commit signing, a pre-commit hook), so confirm the work landed before pushing.
  const verifyBlock = rows.length
    ? [
        `EXPECTED_COMMITS=${rows.length}`,
        'ACTUAL_COMMITS="$(git rev-list --count HEAD 2>/dev/null || echo 0)"',
        'if [ "$ACTUAL_COMMITS" -lt "$EXPECTED_COMMITS" ]; then',
        '  echo "Expected $EXPECTED_COMMITS commits but the branch has $ACTUAL_COMMITS. Check the Git output above; commit signing or a pre-commit hook can block commits."',
        '  exit 1',
        'fi',
        'echo "Created $EXPECTED_COMMITS commits on $BRANCH_NAME."',
      ]
    : [];
  const pushBlock = config.autoPush
    ? replaceExistingHistory
      ? [
          'read -r -p "Push branch to origin now? Type yes to continue: " CONFIRM_PUSH',
          'if [ "$CONFIRM_PUSH" = "yes" ]; then',
          '  if ! git remote get-url origin >/dev/null 2>&1; then',
          '    read -r -p "Paste your GitHub repository URL, then press Enter: " REMOTE_URL',
          '    if [ -z "$REMOTE_URL" ]; then echo "No GitHub repository URL was provided. Skipping push."; exit 1; fi',
          '    git remote add origin "$REMOTE_URL"',
          '  fi',
          '  echo "WARNING: This will replace origin/$BRANCH_NAME history for the configured art repository."',
          '  read -r -p "Type replace again to force-update the remote branch: " CONFIRM_FORCE_PUSH',
          '  if [ "$CONFIRM_FORCE_PUSH" != "replace" ]; then echo "Push cancelled."; exit 1; fi',
          '  git fetch origin "$BRANCH_NAME" >/dev/null 2>&1 || true',
          '  git push --force-with-lease -u origin "$BRANCH_NAME"',
          'fi',
        ]
      : [
          'read -r -p "Push branch to origin now? Type yes to continue: " CONFIRM_PUSH',
          'if [ "$CONFIRM_PUSH" = "yes" ]; then',
          '  if ! git remote get-url origin >/dev/null 2>&1; then',
          '    read -r -p "Paste your GitHub repository URL, then press Enter: " REMOTE_URL',
          '    if [ -z "$REMOTE_URL" ]; then echo "No GitHub repository URL was provided. Skipping push."; exit 1; fi',
          '    git remote add origin "$REMOTE_URL"',
          '  fi',
          '  git push -u origin "$BRANCH_NAME"',
          'fi',
        ]
    : [
        'echo "Push was not enabled. To push manually later, run these inside the art folder:"',
        'echo "  git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git"',
        'echo "  (if origin already exists, use git remote set-url instead of git remote add)"',
        'echo "  git push -u origin $BRANCH_NAME"',
      ];

  return [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    '',
    '# Commit Canvas generated script. Run only in a repository you own or are authorized to modify.',
    '# Save this file, then run it: chmod +x commit-canvas.sh && ./commit-canvas.sh',
    'if ! command -v git >/dev/null 2>&1; then echo "Git is not installed or not on PATH."; exit 1; fi',
    `BRANCH_NAME=${sh(config.branchName)}`,
    `MESSAGE_PREFIX=${sh(config.commitMessagePrefix)}`,
    ...emptyBlock,
    ...stdinGuard,
    ...setup,
    ...remoteBlock,
    ...branchBlock,
    'if [ -z "$(git config user.name)" ] || [ -z "$(git config user.email)" ]; then',
    '  echo "Git needs your name and an email attached to your GitHub account before it can create qualifying commits."',
    '  echo "Run these commands, then run this script again:"',
    '  echo "  git config --global user.name \\"Your Name\\""',
    '  echo "  git config --global user.email \\"you@example.com\\""',
    '  exit 1',
    'fi',
    `: > ${sh(fileName)}`,
    ...rows.map(
      (row) =>
        `echo "${row.dateKey} ${row.index}/${row.total}" >> ${sh(fileName)} && GIT_AUTHOR_DATE="${row.dateKey}T12:00:00" GIT_COMMITTER_DATE="${row.dateKey}T12:00:00" git add ${sh(fileName)} && GIT_AUTHOR_DATE="${row.dateKey}T12:00:00" GIT_COMMITTER_DATE="${row.dateKey}T12:00:00" git commit -m "$MESSAGE_PREFIX ${row.dateKey} #${row.index}"`,
    ),
    ...finalizeBranchBlock,
    ...verifyBlock,
    ...pushBlock,
    'echo "Done."',
    '',
  ].join('\n');
}

export function generatePowerShellScript(cells: Record<string, Intensity>, config: ScriptConfig): string {
  const rows = commitRows(config.year, cells, config);
  const folderName = repoFolderName(config);
  const replaceExistingHistory = config.replaceExistingHistory;
  const emptyBlock = rows.length
    ? []
    : ['Write-Host "No filled cells were selected; nothing to commit."', 'exit 0'];
  // Pasting the script into an open PowerShell window silently breaks it: Read-Host answers itself
  // with the next pasted line, and the console can split a long pasted line in half.
  // $PSCommandPath is only set when PowerShell runs the script from a file.
  const pasteGuard = [
    'if (-not $PSCommandPath) {',
    '  Write-Warning "Commit Canvas: run this script from the saved .ps1 file, not by pasting it into a PowerShell window."',
    '  Write-Warning "When pasted, PowerShell answers the confirmation prompts with the remaining pasted lines, so the run is cancelled before any commit is made."',
    '  Write-Host "Save the script, then run it with its full path, for example:"',
    "  Write-Host '  powershell -ExecutionPolicy Bypass -File \"C:\\Users\\you\\Downloads\\commit-canvas.ps1\"'",
    '  exit 1',
    '}',
  ];
  // Windows PowerShell 5.1 turns native-command stderr into a NativeCommandError, which is a
  // terminating error while $ErrorActionPreference is Stop. Every probing git call goes through
  // here so an expected failure (no origin yet, nothing to remove) reports an exit code instead
  // of killing the run.
  const gitHelper = [
    'function Invoke-GitQuiet {',
    '  param([Parameter(ValueFromRemainingArguments = $true)][string[]]$GitArgs)',
    '  $PreviousErrorActionPreference = $ErrorActionPreference',
    '  $ErrorActionPreference = "Continue"',
    '  try {',
    '    $Output = (& git @GitArgs 2>&1 | ForEach-Object { "$_" }) -join [Environment]::NewLine',
    '    $Code = $LASTEXITCODE',
    '  } finally {',
    '    $ErrorActionPreference = $PreviousErrorActionPreference',
    '  }',
    '  return [pscustomobject]@{ ExitCode = $Code; Output = $Output }',
    '}',
  ];
  const setup = config.initializeRepo
    ? [
        '$StartDirectory = Split-Path -Parent $PSCommandPath',
        `$RepoName = ${ps(folderName)}`,
        `$ReplaceExistingHistory = $${replaceExistingHistory ? 'true' : 'false'}`,
        '$ReplaceHistory = $false',
        '$BaseRepoName = $RepoName',
        '$RepoPath = Join-Path $StartDirectory $RepoName',
        'if ($ReplaceExistingHistory) {',
        '  Write-Warning "This will replace the local contents and branch history for $RepoName."',
        '  Write-Warning "It only affects this configured art repository and branch. It cannot remove contributions from other repositories on your GitHub profile."',
        '  $ConfirmReplace = Read-Host "Type replace to continue"',
        '  if ($ConfirmReplace -ne "replace") { Write-Host "Replacement cancelled."; exit 1 }',
        '  $ReplaceHistory = $true',
        '}',
        'if ((Test-Path $RepoPath) -and ((Get-ChildItem -Force -LiteralPath $RepoPath | Measure-Object).Count -gt 0)) {',
        '  if ($ReplaceHistory) {',
        '    Set-Location $RepoPath',
        '  } else {',
        '    $Counter = 2',
        '    while ((Test-Path $RepoPath) -and ((Get-ChildItem -Force -LiteralPath $RepoPath | Measure-Object).Count -gt 0)) {',
        '      $RepoName = "$BaseRepoName-$Counter"',
        '      $RepoPath = Join-Path $StartDirectory $RepoName',
        '      $Counter += 1',
        '    }',
        '    if ($RepoName -ne $BaseRepoName) { Write-Host "Using new local folder $RepoName because $BaseRepoName already exists." }',
        '    New-Item -ItemType Directory -Force -Path $RepoPath | Out-Null',
        '    Set-Location $RepoPath',
        '  }',
        '} else {',
        '  New-Item -ItemType Directory -Force -Path $RepoPath | Out-Null',
        '  Set-Location $RepoPath',
        '}',
        'Write-Host "Working in $RepoPath"',
        'git init',
      ]
    : [
        '$ReplaceHistory = $false',
        'if (-not (Test-Path .git)) { Write-Error "Run this inside a Git repository, or enable new repository initialization."; exit 1 }',
      ];
  const remote = remoteUrl(config);
  const remoteBlock = remote
    ? [
        `$RemoteUrl = ${ps(remote)}`,
        '$OriginLookup = Invoke-GitQuiet remote get-url origin',
        'if ($ReplaceHistory) {',
        '  if ($OriginLookup.ExitCode -eq 0) {',
        '    if ($OriginLookup.Output.Trim() -ne $RemoteUrl) { Write-Error "This local folder points to $($OriginLookup.Output.Trim()), not $RemoteUrl. Use the matching art repository URL or a different folder."; exit 1 }',
        '  } else {',
        '    git remote add origin $RemoteUrl',
        '    if ($LASTEXITCODE -ne 0) { Write-Error "Could not add the origin remote. Check the GitHub repository URL."; exit 1 }',
        '  }',
        '} else {',
        '  if ($OriginLookup.ExitCode -eq 0) {',
        '    git remote set-url origin $RemoteUrl',
        '    if ($LASTEXITCODE -ne 0) { Write-Error "Could not update the origin remote. Check the GitHub repository URL."; exit 1 }',
        '  } else {',
        '    git remote add origin $RemoteUrl',
        '    if ($LASTEXITCODE -ne 0) { Write-Error "Could not add the origin remote. Check the GitHub repository URL."; exit 1 }',
        '  }',
        '}',
      ]
    : ['Write-Host "No GitHub repository URL was prefilled. If you choose to push, the script will ask for it."'];
  const branchBlock = replaceExistingHistory
    ? [
        '$ReplacementBranch = "commit-canvas-replacement-$([DateTimeOffset]::Now.ToUnixTimeSeconds())"',
        'git checkout --orphan $ReplacementBranch',
        'if ($LASTEXITCODE -ne 0) { Write-Error "Could not start a fresh branch in this folder."; exit 1 }',
        'Invoke-GitQuiet rm -rf . | Out-Null',
        'Get-ChildItem -Force -LiteralPath . | Where-Object { $_.Name -ne ".git" } | Remove-Item -Recurse -Force',
      ]
    : [
        'git checkout -B $BranchName',
        'if ($LASTEXITCODE -ne 0) { Write-Error "Could not switch to branch $BranchName."; exit 1 }',
      ];
  const finalizeBranchBlock = replaceExistingHistory ? ['git branch -M $BranchName'] : [];
  // Commits can fail quietly (commit signing, a pre-commit hook), so confirm the work landed before pushing.
  const verifyBlock = rows.length
    ? [
        `$ExpectedCommits = ${rows.length}`,
        '$CommitCountLookup = Invoke-GitQuiet rev-list --count HEAD',
        '$ActualCommits = if ($CommitCountLookup.ExitCode -eq 0) { [int]$CommitCountLookup.Output.Trim() } else { 0 }',
        'if ($ActualCommits -lt $ExpectedCommits) {',
        '  Write-Error "Expected $ExpectedCommits commits but the branch has $ActualCommits. Check the Git output above; commit signing or a pre-commit hook can block commits."',
        '  exit 1',
        '}',
        'Write-Host "Created $ExpectedCommits commits on $BranchName."',
      ]
    : [];
  const pushBlock = config.autoPush
    ? replaceExistingHistory
      ? [
          '$ConfirmPush = Read-Host "Push branch to origin now? Type yes to continue"',
          'if ($ConfirmPush -eq "yes") {',
          '  if ((Invoke-GitQuiet remote get-url origin).ExitCode -ne 0) {',
          '    $RemoteUrl = Read-Host "Paste your GitHub repository URL, then press Enter"',
          '    if ([string]::IsNullOrWhiteSpace($RemoteUrl)) { Write-Error "No GitHub repository URL was provided. Skipping push."; exit 1 }',
          '    git remote add origin $RemoteUrl',
          '    if ($LASTEXITCODE -ne 0) { Write-Error "Could not add the origin remote. Check the GitHub repository URL."; exit 1 }',
          '  }',
          '  Write-Warning "This will replace origin/$BranchName history for the configured art repository."',
          '  $ConfirmForcePush = Read-Host "Type replace again to force-update the remote branch"',
          '  if ($ConfirmForcePush -ne "replace") { Write-Host "Push cancelled."; exit 1 }',
          '  Invoke-GitQuiet fetch origin $BranchName | Out-Null',
          '  git push --force-with-lease -u origin $BranchName',
          '  if ($LASTEXITCODE -ne 0) {',
          '    Write-Error "Push failed. Check that the GitHub repository URL is correct and that you are authorized to update this branch."',
          '    exit 1',
          '  }',
          '}',
        ]
      : [
          '$ConfirmPush = Read-Host "Push branch to origin now? Type yes to continue"',
          'if ($ConfirmPush -eq "yes") {',
          '  if ((Invoke-GitQuiet remote get-url origin).ExitCode -ne 0) {',
          '    $RemoteUrl = Read-Host "Paste your GitHub repository URL, then press Enter"',
          '    if ([string]::IsNullOrWhiteSpace($RemoteUrl)) { Write-Error "No GitHub repository URL was provided. Skipping push."; exit 1 }',
          '    git remote add origin $RemoteUrl',
          '    if ($LASTEXITCODE -ne 0) { Write-Error "Could not add the origin remote. Check the GitHub repository URL."; exit 1 }',
          '  }',
          '  git push -u origin $BranchName',
          '  if ($LASTEXITCODE -ne 0) {',
          '    Write-Error "Push failed. Check that the GitHub repository URL is correct and that you are authorized to update this branch."',
          '    exit 1',
          '  }',
          '}',
        ]
    : [
        'Write-Host "Push was not enabled. To push manually later, run these inside the art folder:"',
        "Write-Host '  git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git'",
        "Write-Host '  (if origin already exists, use git remote set-url instead of git remote add)'",
        'Write-Host "  git push -u origin $BranchName"',
      ];

  return [
    '$ErrorActionPreference = "Stop"',
    '',
    '# Commit Canvas generated script. Run only in a repository you own or are authorized to modify.',
    '# Save this file first, then run it by full path. Do not paste it into an open PowerShell window.',
    '# powershell -ExecutionPolicy Bypass -File "D:\\commit-canvas.ps1"',
    '# If your browser renamed the file, use that exact renamed .ps1 filename.',
    ...pasteGuard,
    ...gitHelper,
    'if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Write-Error "Git is not installed or not on PATH."; exit 1 }',
    `$BranchName = ${ps(config.branchName)}`,
    `$MessagePrefix = ${ps(config.commitMessagePrefix)}`,
    ...emptyBlock,
    ...setup,
    ...remoteBlock,
    ...branchBlock,
    '$GitUserName = Invoke-GitQuiet config user.name',
    '$GitUserEmail = Invoke-GitQuiet config user.email',
    'if ($GitUserName.ExitCode -ne 0 -or [string]::IsNullOrWhiteSpace($GitUserName.Output) -or $GitUserEmail.ExitCode -ne 0 -or [string]::IsNullOrWhiteSpace($GitUserEmail.Output)) {',
    "  Write-Error 'Git needs your name and an email attached to your GitHub account before it can create qualifying commits. Run: git config --global user.name \"Your Name\"; git config --global user.email \"you@example.com\"; then run this script again.'",
    '  exit 1',
    '}',
    `Set-Content -Path ${ps(fileName)} -Value '' -NoNewline`,
    ...rows.map(
      (row) =>
        `$env:GIT_AUTHOR_DATE = "${row.dateKey}T12:00:00"; $env:GIT_COMMITTER_DATE = "${row.dateKey}T12:00:00"; Add-Content -Path ${ps(fileName)} -Value "${row.dateKey} ${row.index}/${row.total}"; git add ${ps(fileName)}; git commit -m "$MessagePrefix ${row.dateKey} #${row.index}"`,
    ),
    ...finalizeBranchBlock,
    'Remove-Item Env:\\GIT_AUTHOR_DATE -ErrorAction SilentlyContinue',
    'Remove-Item Env:\\GIT_COMMITTER_DATE -ErrorAction SilentlyContinue',
    ...verifyBlock,
    ...pushBlock,
    'Write-Host "Done."',
    '',
  ].join('\n');
}
