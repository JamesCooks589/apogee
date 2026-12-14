# Apogee

[![CI](https://github.com/JamesCooks589/apogee/actions/workflows/ci.yml/badge.svg)](https://github.com/JamesCooks589/apogee/actions/workflows/ci.yml)

> **apogee** /ˈapədʒiː/ _noun_
>
> 1. The point in an orbit farthest from Earth.
> 2. The highest point of something.

A live 3D globe of every active satellite, with one continuous zoom from low Earth orbit out to the James Webb Space Telescope, 1.5 million km away.

**Status:** early days. Every active satellite moves in its real position around an Earth with real daylight, city lights and stars. See the [milestones](docs/milestones.md) for what's planned and what's next.

## Running it

You need Node 24 and pnpm.

```sh
pnpm install
pnpm dev
```

`pnpm check` runs everything CI does: formatting, lint, types, tests and build.

## How the orbits stay up to date

Four times a day, a scheduled job downloads the latest orbits from CelesTrak and stores them. A second job does the same once a day for launch details from CelesTrak, and for purposes, operators, makers and weights from GCAT. The site reads only our copy, so visitors never add load to either. If a download fails, the last good copy stays in use, and if that can't be reached either, the site falls back to a copy built into it. `pnpm snapshot` refreshes the built-in copies.

## Built with

TypeScript, React, Three.js, satellite.js and Vite.

## Credits

- Orbits and launch details: [CelesTrak](https://celestrak.org)
- Purposes, operators, makers and weights: Jonathan McDowell's [General Catalog of Artificial Space Objects](https://planet4589.org/space/gcat) (GCAT), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Some names are shortened, and the descriptions are our own
- Maps of Earth: NASA's Blue Marble and Black Marble, from NASA EOSDIS [GIBS](https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api)
- Stars: Yale Bright Star Catalogue, 5th edition

This project isn't affiliated with or endorsed by NASA.
