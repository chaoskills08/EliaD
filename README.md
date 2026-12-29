# EliaD

An exploration and Guardian unlock tracker for Elite Dangerous. It watches your game journals while you play, so you can see what's in the system you're in, what you've been first to find, and what you still need for Guardian unlocks, without juggling Inara, a spreadsheet and your journal folder.

![EliaD showing the Guardian site you've landed at and an unlock that's ready to hand in](docs/screenshot.png)

EliaD is built for **Windows**. If you play on Linux through Steam's Proton, running it from source and pointing it at your journal folder may work, but that isn't tested.

## Download

Grab the latest version from the [Releases](https://github.com/chaoskills08/EliaD/releases) page. There are two options:

- `EliaD-Setup-<version>.exe` installs it with Start menu and desktop shortcuts. No admin rights needed, and you can uninstall it from Windows settings like any other app.
- `EliaD-<version>.exe` is the portable version, if you'd rather not install anything. Just run it.

Both keep your settings in the same place, so you can switch between them.

Heads up: the app isn't code-signed yet, so Windows will probably warn you the first time. Click **More info**, then **Run anyway**.

## What it does

**Exploration**
- Lists the bodies in the system you're in as you scan and map them, with type, distance, estimated value and whether you're first to discover, map or set foot on them
- Shows the life on each body: the genera found, how far you are through sampling each species, and what it's worth at Vista Genomics
- Counts your firsts from all your journals: first discoveries (planets and stars), first systems, first maps, first footfalls and exobiology firsts
- Warns you about unsold data you'd lose if you died, and shows what you've found this trip
- Breaks your first discoveries down by star and planet type, with a list of your most recent ones
- Can notify you on every first, or only on rare finds like Earth-likes, water worlds and black holes

**Guardian**

- Covers all the Guardian unlocks: the 6 modules, 14 weapons and 3 fighters
- Ticks things off automatically once you've handed them in at a tech broker
- Tells you when you've got everything for an unlock, and where the nearest Guardian tech brokers are
- Shows what you still need from a site when you land there
- Ranks the farming sites by what you actually still need, and suggests a route from wherever you are
- Finds the nearest markets for the cargo bits (HN Shock Mounts and friends)

EliaD finds your journal folder on its own (even if you've moved Saved Games) and updates live as you play. Cargo only counts if it's in the ship you're flying, same as the broker. The yields for some farming sites are estimates; they're marked with a * in the app.

## How it was made

Full disclosure: EliaD was vibecoded. I built it with Claude (an AI) doing most of the actual coding, while I steered, tested it against my own journals and decided what it should do. It works well for me, but bugs are possible, so please [open an issue](https://github.com/chaoskills08/EliaD/issues) if you hit one.

## Privacy

- It only reads your journals. It never touches game files, and your journals stay on your computer.
- The only thing it sends anywhere is your current system name, to [Spansh](https://spansh.co.uk), to look up brokers and markets.
- Your ticks and settings are saved in `%APPDATA%\EliaD`. Uninstalling keeps them, in case you reinstall later.

## Run it from source

You'll need [Node.js](https://nodejs.org).

```
npm install
npm start
```

## Build it yourself

```
npm run dist            # portable EliaD-<version>.exe
npm run dist:installer  # EliaD-Setup-<version>.exe (needs NSIS 3 / makensis on your PATH)
```

Both end up in `dist/`.

## Sources

- Unlock recipes: Inara's Technology Broker guides
- Site locations and tips: the Anti-Xeno Initiative wiki, Canonn and community guides
- Coordinates, brokers and markets: Spansh
- Exobiology values: the [EDMC-BioScan](https://github.com/Silarn/EDMC-BioScan) project
- Body values: the community's exploration value formula (estimates)
- Font: Exo 2, under the SIL Open Font License (`app/fonts/OFL.txt`)

## Licence

MIT, see `LICENSE`. The bundled Exo 2 font keeps its own SIL Open Font License.

Elite Dangerous is a trademark of Frontier Developments plc. EliaD is a fan-made tool and isn't affiliated with Frontier.

o7
