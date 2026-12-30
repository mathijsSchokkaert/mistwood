# Contributing to Mistwood

Thanks for helping! For a bigger change, such as a new rule or card, please open an issue first so we can talk about it.

## Getting started

Follow the steps under "Run it yourself" in the [README](README.md), then create a branch for your change.

## Before you open a pull request

These three commands should pass. GitHub runs them on every pull request too.

```sh
npm run lint
npm test
npm run build
```

The tests play many complete games, so they can take a while.

## Good to know

- Rules belong in `src/engine`, never in `src/ui`. The engine must not import anything from the interface.
- Never change a game state in place. `applyAction` returns a new one.
- Don't use `Math.random()` in the engine. Use the seeded generator, or saved games and shared seeds will break.
- Computer players may only use what a person in their seat could see.
- Add a test when you change a rule. Tests sit next to the code they check.
- Card prices are in `src/engine/cards.ts`. To judge a card, let computer players play many games in which one of them starts with an extra copy, and count how often that one wins.

## Reporting a bug

Tell us what you did, what happened and what you expected. Please include the **seed** shown at the top of the game.
