# 🎮 Pocket Arcade

A completely offline, ad-free game collection you can install on your phone, tablet or computer.
It's a plain HTML/CSS/JavaScript progressive web app — no build step, no frameworks, no tracking,
no network calls of any kind. Drop it in a GitHub repo, turn on GitHub Pages, install it once, and
it keeps working with the Wi-Fi off and airplane mode on.

## The games

| Game | Type | What it is |
|---|---|---|
| 🕵️ **Mystery Faces** | Deduction, vs computer | Ask yes/no questions about hair, glasses, hats and beards, flip down suspects, and name the computer's secret face before it names yours. |
| 🃏 **Golf Nine** | Card game, vs computer | Nine holes of golf-style card play with a −5 to 12 deck. Match a column to zero it out; a pair of −5s scores −10. Lowest total wins. |
| 🔎 **Manor Mystery** | Whodunit deduction | One culprit, one tool, one room are sealed in the case file. Question three rival sleuths, keep notes, then accuse. |
| 🎡 **Life Path** | Board game, 3 players | College or career, spin the wheel, take a job, buy a house, raise a family, retire with the biggest net worth. |
| 🔢 **Merge 2048** | Brain teaser | Slide and merge numbered tiles up to 2048. |
| 🧠 **Memory Match** | Brain teaser | Pair up all the tiles in as few moves as possible. |
| 9️⃣ **Sudoku** | Brain teaser | Freshly generated 9×9 puzzles in easy / medium / hard. |
| 🧩 **Slide Puzzle** | Brain teaser | The classic 15-puzzle. |
| 🎯 **Code Breaker** | Brain teaser | Crack a hidden four-colour code in ten guesses. |
| 💣 **Mine Hunt** | Brain teaser | Minesweeper with a phone-friendly flag mode and a safe first tap. |
| 🔴 **Four in a Row** | Strategy, vs computer | Connect four discs first. Easy / normal / hard computer opponent (alpha-beta search). |
| 🐍 **Snake** | Arcade | Swipe or arrow keys. Eat, grow, don't bite yourself. |
| 🔺 **Pyramid Solitaire** | Cards, solo | Clear the pyramid by pairing cards that add up to 13. |

High scores and win records are saved on your device.

## Put it on GitHub

1. Create a new repository (for example `pocket-arcade`).
2. Upload **everything in this folder** to the repository root — `index.html` must sit at the top level.
3. In the repo, go to **Settings → Pages**, set **Source = Deploy from a branch**, branch `main`, folder `/ (root)`, and save.
4. After a minute your app is live at `https://<your-username>.github.io/<repo-name>/`.

Using the command line instead:

```bash
git init
git add .
git commit -m "Pocket Arcade"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

## Install it on a device

Open the Pages URL once while online (that single visit caches the whole app), then:

- **Android / Chrome:** menu ⋮ → *Install app* / *Add to Home screen*
- **iPhone / iPad Safari:** Share → *Add to Home Screen*
- **Windows / Mac (Edge or Chrome):** the install icon in the address bar → *Install*

After that it launches full screen from the home screen and runs entirely offline — a service worker
(`sw.js`) keeps every file cached on the device.

## Run it locally

Because of the service worker, open it through a tiny local server rather than double-clicking the file:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Adding your own game

Every game is a self-contained file in `games/` that registers itself:

```js
GF.register({
  id: 'mygame',
  name: 'My Game',
  emoji: '⭐',
  tag: 'Brain teaser',
  blurb: 'One line describing it.',
  start: function (root) {
    root.appendChild(GF.el('div', { text: 'Hello!' }));
    return function () { /* optional cleanup when leaving the game */ };
  }
});
```

Then add two lines: a `<script>` tag in `index.html` and the same path in the `ASSETS` list in `sw.js`
(bump `CACHE` to `pocket-arcade-v2` so devices pick up the change).

Handy helpers: `GF.el()` (create elements), `GF.btn()`, `GF.panel()`, `GF.shuffle()`, `GF.pick()`,
`GF.rnd()`, `GF.save()` / `GF.load()` / `GF.best()` for scores, and `GF.makeLog()` for a scrolling log.

## Files

```
index.html              app shell and menu
styles.css              dark theme, touch-friendly sizing
app.js                  navigation, helpers, score storage
sw.js                   offline cache (service worker)
manifest.webmanifest    installable app metadata
icons/                  app icons (192 / 512)
games/*.js              one file per game
```

## A note on the games

These are original implementations written for this app. They use classic public-domain game
mechanics (deduction questioning, golf-style card scoring, whodunit suggestions, spin-and-move life
journeys, sliding tiles, minesweeping, code breaking), with original names, characters and artwork —
so they're safe to publish in your own repo. They aren't affiliated with, or reproductions of, any
commercial board game.

## License

Your project — do what you like with it. MIT is a good default if you plan to share it publicly.
