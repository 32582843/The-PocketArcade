# Pocket Arcade // Night City Edition

A cyberpunk-neon redesign of Pocket Arcade. It remains a plain HTML/CSS/JavaScript progressive web app: no build step, no frameworks, no analytics, and no required network calls.

## Games

The original 13 games are preserved, with Tic-Tac-Toe added as game 14.

- Mystery Faces
- Golf Nine
- Manor Mystery
- Life Path
- Merge 2048
- Memory Match
- Sudoku
- Slide Puzzle
- Code Breaker
- Mine Hunt
- Four in a Row
- Snake
- Pyramid Solitaire
- **Tic-Tac-Toe** — play against the computer (easy / medium / hard) or locally with two players

## New interface features

- Cyberpunk neon visual theme
- Search games by title, description, or category
- Category filtering
- Favorites saved locally
- Recent games saved locally for future expansion
- Touch-friendly responsive layout
- Reduced-motion support

## Publish with GitHub Pages

1. Upload the contents of this folder to the root of your GitHub repository. `index.html` must be at the top level.
2. In GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then save.
5. Wait for GitHub Pages to publish the site.

## Install

Open the published Pages URL once while online, then use **Share → Add to Home Screen** in Safari on iPhone/iPad. On Mac, use Chrome or Edge's install option. The service worker caches the app files for offline use. Open the app once after updating it so the new cache can install.

## Local testing

From this folder, run:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Adding a game

Add a self-contained JavaScript file under `games/`, register it with `GF.register`, include its script in `index.html`, and add its path to the `ASSETS` array in `sw.js`. Increment the cache name in `sw.js` whenever cached files change.

## New game: After Dark
Five compact offline party modes: Truth or Dare, Would You Rather, Rizz or Regret, Smash or Pass, and Red Flag Roulette. One global difficulty setting (Easy / Normal / Hard / Extreme), unlimited rounds, Skip, and Random Game. Text-only prompts; no external libraries or network calls.
