# Apogee

[![CI](https://github.com/JamesCooks589/apogee/actions/workflows/ci.yml/badge.svg)](https://github.com/JamesCooks589/apogee/actions/workflows/ci.yml)

> **apogee** /ˈapədʒiː/ _noun_
>
> 1. The point in an orbit farthest from Earth.
> 2. The highest point of something.

A live 3D globe of every active satellite, with one continuous zoom from low Earth orbit out to the James Webb Space Telescope, 1.5 million km away.

**Status:** early days. Every active satellite moves in its real position around a placeholder Earth. See the [milestones](docs/milestones.md) for what's planned and what's next.

## Running it

You need Node 24 and pnpm.

```sh
pnpm install
pnpm dev
```

`pnpm check` runs everything CI does: formatting, lint, types, tests and build.

Real satellites barely seem to move at this scale. Add `?speed=100` to the address to run time 100 times faster.

## Built with

TypeScript, React, Three.js, satellite.js and Vite. Orbits come from [CelesTrak](https://celestrak.org).
