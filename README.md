# EliaD

A Windows desktop app that tracks Elite Dangerous Guardian technology unlocks by reading your game journals live.

## What it does

- Reads your journal folder as soon as it opens and follows new entries as you play. It finds the folder by itself, even if Windows' Saved Games folder has been moved.
- Covers all Guardian unlocks: the six modules, the 14 weapons and the three fighters.
- Ticks an unlock automatically when you hand it in at a Technology Broker.
- Counts Guardian materials, regular materials and cargo. Cargo only counts what's in the hold of the ship you're flying.
- Shows a banner when you're ready to unlock something, with the nearest Guardian Technology Brokers.
- Shows what you still need from a Guardian site when you approach or land there.
- Ranks farming sites by how much of what you still need they give per hour, and plans a route from where you are.
- Looks up the nearest markets for the cargo you need.

## How it was made

Full disclosure: EliaD was vibecoded. It was built with Claude (an AI) doing most of the actual coding, while I steered, tested it against my own journals and decided what it should do. It works well for me, but bugs are possible, so please open an issue if you hit one.

## Privacy

EliaD only reads files. It never changes game files. Your journals stay on your computer.
The only network requests are to [Spansh](https://spansh.co.uk) to look up brokers and markets near the system you're in; the system name is the only thing sent.
Your choices are saved in EliaD's own folder under `%APPDATA%\EliaD`.

## Run from source

```
npm install
npm start
```

## Build the Windows app

```
npm run dist            # portable EliaD-<version>.exe
npm run dist:installer  # EliaD-Setup-<version>.exe (needs NSIS 3 / makensis on your PATH)
```

Both land in `dist/`. The installer puts EliaD in your user folder (no admin rights needed), adds Start menu and desktop shortcuts, and shows up in Windows' installed apps list for uninstalling. Your ticks and settings in `%APPDATA%\EliaD` are kept when you uninstall.

Neither file is code-signed yet, so Windows SmartScreen warns on first run.

## Sources

- Unlock recipes: Inara's Technology Broker guides.
- Site locations and tips: the Anti-Xeno Initiative wiki, Canonn and community guides.
- Coordinates, brokers and markets: Spansh.
- Font: Exo 2, under the SIL Open Font License (`app/fonts/OFL.txt`).

## Licence

MIT. See `LICENSE`. The bundled Exo 2 font keeps its own SIL Open Font License.

Elite Dangerous is a trademark of Frontier Developments plc. EliaD is a fan-made tool and isn't affiliated with Frontier.
