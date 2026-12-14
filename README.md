# Apogee

[![CI](https://github.com/JamesCooks589/apogee/actions/workflows/ci.yml/badge.svg)](https://github.com/JamesCooks589/apogee/actions/workflows/ci.yml)

> **apogee** /ˈapədʒiː/ _noun_
>
> 1. The point in an orbit farthest from Earth.
> 2. The highest point of something.

A live 3D globe of every active satellite, with one continuous zoom from low Earth orbit out to the James Webb Space Telescope, 1.5 million km away.

**Status:** early days. The project is set up and the globe is a placeholder. See the [milestones](docs/milestones.md) for what's planned and what's next.

## Running it

You need Node 24 and pnpm.

```sh
pnpm install
pnpm dev
```

`pnpm check` runs everything CI does: formatting, lint, types and build.

## Built with

TypeScript, React, Three.js and Vite.
