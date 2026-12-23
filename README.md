# ABT AI Bot

AI Robot for Angry Birds Transformers. The project is being developed in stages, with an iPad-first and free-first approach.

## P0 — Vision Lab prototype

`index.html` is a browser-based screenshot annotation tool designed for iPad Safari. It lets you import a game screenshot, tap to label enemies, player characters, resources, obstacles and UI controls, then export normalized coordinates as JSON.

### Run it on iPad

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch `main` and folder `/ (root)`, then save.
4. Wait for GitHub Pages to publish, then open `https://dnjnusn.github.io/abt-ai-bot/` in Safari.
5. Take a screenshot in the game, return to Safari, import it, add a few labels and export the JSON file.

You can also preview `index.html` from the repository, but GitHub Pages provides the easiest full-screen iPad experience.

## Important iOS limitation

A normal web page on iPad cannot read another app's live screen or inject touch events into it. P0 is therefore a screenshot-based data collection prototype, not an autonomous gameplay bot. Later stages will build visual recognition and decision logic, then evaluate permitted iOS accessibility/automation options. No jailbreak or game-service circumvention is assumed.
