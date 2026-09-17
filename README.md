# Commit Canvas

Commit Canvas is a client-side React app for designing contribution-graph artwork and generating dated Git commit scripts for repositories you own or are authorized to modify.

## Live App

https://commitcanvas-delta.vercel.app

## Setup

```bash
npm install
npm run dev
```

## Scripts

```bash
npm run build
npm test
```

## Usage

1. Pick a target year. The current year follows GitHub's rolling one-year profile window ending today.
2. Draw on the 53-by-7 contribution grid with the pencil, fill color, templates, or pixel text.
3. Configure local folder name, branch, GitHub repository URL, commit counts, and commit message prefix.
4. On Windows, click **Download PowerShell Script**, then run the saved file by its full path (see below). Do not paste the script into a PowerShell window.
5. Run the script locally only for a repository you control, or let it initialize a new local repository.

Replacement mode lets you reuse the same art-only repository. It clears the generated local files, creates a new branch history for the selected branch, and uses `git push --force-with-lease` only after typed confirmation. Do not enable this for a repository with work you care about.

Commit Canvas can replace only the configured art repository branch. It cannot clear unrelated GitHub profile contributions from other repositories, organizations, issues, or pull requests.

The generated scripts check that Git has `user.name` and `user.email` configured before making commits. The email should be attached to the user's GitHub account so the commits can qualify for the contribution graph.

After the commits are made, the scripts count them and stop before pushing if fewer landed than expected, which catches commits silently rejected by commit signing or a pre-commit hook.

The GitHub repository URL is used for `git remote add origin` so the generated script can push your commits. If you skipped that field, the script will ask for the URL before pushing.

## Why The Script Must Be Run As A File

The generated scripts ask for typed confirmation before they replace history or push, and that only works when the prompt can read from the keyboard.

- **Do not paste the PowerShell script into an open PowerShell window.** `Read-Host` takes the next pasted line as the answer, so the script sees a line of itself where it expected `replace`, prints `Replacement cancelled.`, and exits before creating a single commit. A long pasted line can also be split in half by the console. The generated script detects this and stops with an explanation.
- **Do not pipe the Bash script into `bash`** (for example `curl ... | bash`), for the same reason. The script checks for a terminal and stops.

Download the file, then run it:

```powershell
powershell -ExecutionPolicy Bypass -File "C:\Users\you\Downloads\commit-canvas-2026.ps1"
```

```bash
chmod +x commit-canvas-2026.sh && ./commit-canvas-2026.sh
```

If your browser renamed the download, use that exact filename. The shorter `.\commit-canvas-2026.ps1` form only works when PowerShell is already open in the folder holding the file.

The PowerShell script creates its repository folder next to the script file, so save the `.ps1` where you want that folder to appear.

If you already made commits and saw `Push was not enabled`, run these inside the folder where the commits were created:

```powershell
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

If `origin` already exists, use `git remote set-url origin ...` in place of `git remote add`.

The app can export/import JSON designs, save recent designs in localStorage, and export a PNG preview.

## Promoting Custom Presets

Custom presets saved in the app are browser-local drafts. To ship one as a default preset for every user:

1. Draw the preset in the app.
2. Save it under **Templates > Custom Presets**.
3. Click the code icon beside that custom preset.
4. Paste the copied object into the array in `src/lib/defaultPresets.ts`.
5. Commit and deploy the app.

Default presets are stored by contribution-grid position, not date, so they work across selected years.

## Safety And Limitations

The generated scripts only create generated contribution-art commits in the configured repository, use `GIT_AUTHOR_DATE` and `GIT_COMMITTER_DATE`, and never ask for GitHub passwords or access tokens. Replacement mode can rewrite the selected art branch with `--force-with-lease` after typed confirmation.

GitHub decides which contributions appear. The commit email must be associated with the account, commits usually need to be on the default or an eligible branch, and private contributions depend on account settings. Artificial activity can be inappropriate if it misrepresents genuine development work; this project is intended as a creative visualization and educational Git exercise.
