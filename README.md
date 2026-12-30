# Mistwood

A deck-building race through a cloud forest, played in the browser. Lift the mist, hire better companions, break through the barriers and be the first to reach the lost observatory.

For 2 to 4 players on one screen. The computer can take any seat.

![A game in progress: misty hexes, the market and a hand of cards](docs/game.png)

## Play

[![Play now](docs/play-now.png)](https://mathijsschokkaert.github.io/mistwood/)

It runs in your browser, with nothing to install. Choose **Learn to play** for a short practice race, or **Explore the cards** to try out every card in a small practice situation.

## Run it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
git clone https://github.com/mathijsSchokkaert/mistwood.git
cd mistwood
npm install
npm run dev
```

Open the address it prints.

## Rules in short

- **Cards:** you hold 4 cards. Use each one either for its skill or for its supplies, never both. Unused cards can stay in your hand for the next turn.
- **Moving:** Trek crosses meadows, Climb crosses cliffs and Wade crosses water. One card has to pay a tile's whole cost. Several icons on a card mean you choose one of them.
- **Mist:** stepping next to a misty tile reveals it for everyone. Nobody can enter fire.
- **Market:** buy up to one card per turn. There are 3 copies of each. When a pile sells out, the reserve opens.
- **Barriers:** a barrier has 1 to 3 parts, hidden until someone stands beside it. Give cards that match all parts to break it, and it stays open for everyone. Those cards are used up.
- **Tokens:** some tiles hold a token. Stand there and discard cards to take it, then use it once.
- **Winning:** when someone reaches the observatory, the round is finished. If several players arrive, the one who opened the most barriers wins.

## Features

- Maps built from a seed: the same seed gives the same map
- Computer players at three levels, which only use what a person in their seat could see
- Games are saved in your browser, so you can continue later
- An end screen that replays the race

![The end screen, with the route each player took](docs/end-screen.png)

## How it works

The game is written in TypeScript and React, and has three parts:

- [`src/engine`](src/engine) holds the rules. It knows nothing about the screen. The game is plain data, and `applyAction(state, action)` returns the next state without changing the old one.
- [`src/lessons`](src/lessons) holds the tutorial and the card lessons: made-up situations with steps, in which only the asked action is allowed.
- [`src/ui`](src/ui) draws the state and sends the player's actions to the engine.

All chance comes from the seed. A saved game is therefore just the seed, the players and the list of actions, which are played again when the game loads.

## Contributing

Ideas, bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits and license

Mistwood is inspired by the board game *The Quest for El Dorado* by Reiner Knizia. It is an independent fan project with its own name, maps, cards and art, and is not connected to that game's designer or publishers.

You may use, change and share the code for free, but you may not sell it or a product or service based on it. The exact terms are in the [LICENSE](LICENSE): the MIT License with the Commons Clause.
