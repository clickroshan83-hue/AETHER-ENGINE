# Android setup (working from a phone)

AETHER ENGINE is developed to be used from an Android phone with GitHub and Claude. You do **not** need a
computer to publish the editor: GitHub builds and hosts it for you.

## 1. Put the code in your GitHub repository (browser only)

1. Extract `AETHER-ENGINE-v0.1.0.zip` with your Files app. You get one folder named `AETHER-ENGINE`.
2. Open your public repository in Chrome (`github.com/<you>/AETHER-ENGINE`). If the page looks tiny, choose
   Chrome menu -> **Desktop site**.
3. Tap **Add file -> Upload files**.
4. Open the extracted folder and select **everything inside it** (not the folder itself), including the
   hidden `.github` and `.gitignore` entries. If your file picker hides dot-folders, see "Hidden files" below.
5. Wait for the upload to finish, write a commit message such as `Add AETHER ENGINE v0.1.0`, choose
   **Commit directly to the main branch**, then **Commit changes**.

### Hidden files (`.github`)
The GitHub Pages workflow lives in `.github/workflows/deploy.yml`. Android file pickers often hide dot-folders.
If after uploading you do not see a `.github` folder in the repository:
1. In the repo choose **Add file -> Create new file**.
2. In the name box type `.github/workflows/deploy.yml` (typing `/` creates the folders).
3. Paste the contents of `deploy.yml` from the ZIP (open it in a text viewer), and commit.
Repeat for `.github/workflows/ci.yml` (optional) and `.gitignore` if missing.

## 2. Turn on GitHub Pages
**Settings -> Pages -> Build and deployment -> Source: GitHub Actions.**

## 3. Watch the build
Open the **Actions** tab. The workflow "Deploy AETHER ENGINE to GitHub Pages" should turn green after a few
minutes. Your editor is then at `https://<your-username>.github.io/AETHER-ENGINE/`. Open it in Chrome and
use the menu -> **Add to Home screen** for an app-like icon.

If the build fails, open the failed run, copy the red error text and paste it to Claude to get a fix.

## Using the editor on a phone
See `docs/EDITOR_GUIDE.md`. Tips: collapse the bottom panel with the arrow handle for a bigger viewport; turn
off **Shadows** or lower **Render resolution** in Settings if it feels slow; use **Export** regularly - projects
live in Chrome's storage on this phone only.

## Running locally with Termux (optional, advanced)
`pkg install nodejs git`, clone the repo, `npm install`, `npm run dev`, then open `http://localhost:5173`.
