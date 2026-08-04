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

1. Pick a target year.
2. Draw on the 53-by-7 contribution grid with the pencil, fill color, templates, or pixel text.
3. Configure local folder name, branch, GitHub repository URL, commit counts, and commit message prefix.
4. Copy or download the generated Bash or PowerShell script.
5. Run the script locally inside a repository you control, or let it initialize a new local repository.

For the cleanest result, use a new empty GitHub repository for each final artwork. Reusing an old GitHub art repository can layer old commits into the same contribution graph dates and distort the design. If the local art folder already exists, the generated script automatically creates the next empty folder name, such as `commit-canvas-art-2`. It never force-pushes or deletes history.

The generated scripts check that Git has `user.name` and `user.email` configured before making commits. The email should be attached to the user's GitHub account so the commits can qualify for the contribution graph.

The GitHub repository URL is used for `git remote add origin` so the generated script can push your commits. If you skipped that field, the script will ask for the URL before pushing.

If you already made commits and saw `Push was not enabled`, run these inside the folder where the commits were created:

```powershell
git remote get-url origin *> $null
if ($LASTEXITCODE -eq 0) { git remote set-url origin https://github.com/YOUR-USERNAME/YOUR-REPO.git } else { git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git }
git push -u origin main
```

On Windows, `.\commit-canvas-2026.ps1` only works when PowerShell is open in the same folder as the file. If the script is somewhere else, use the full path, for example:

```powershell
powershell -ExecutionPolicy Bypass -File "D:\commit-canvas-2026.ps1"
```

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

The generated scripts only modify `contribution-art.txt`, use `GIT_AUTHOR_DATE` and `GIT_COMMITTER_DATE`, do not force-push, do not rewrite history, and never ask for GitHub passwords or access tokens. Any optional push requires local Git authentication that is already configured.

GitHub decides which contributions appear. The commit email must be associated with the account, commits usually need to be on the default or an eligible branch, and private contributions depend on account settings. Artificial activity can be inappropriate if it misrepresents genuine development work; this project is intended as a creative visualization and educational Git exercise.
