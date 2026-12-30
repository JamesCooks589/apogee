# Apogee milestones

Apogee is one project, one domain and one page: the satellite globe and the Webb/deep-space views share a single 3D scene. Orbitle (the game) is a separate later project and isn't covered here.

We work through one milestone at a time. Each ends with something that works, and later milestones can change as we learn.

| #   | Milestone               | You end up with                                        | Status                       |
| --- | ----------------------- | ------------------------------------------------------ | ---------------------------- |
| 1   | Dots on a globe         | Real satellites moving around Earth, on your machine   | Done                         |
| 2   | Live and deployed       | The same globe on a public URL with self-updating data | Built, two-day check running |
| 3   | Explore satellites      | Search, filter, click, share. **Public v1**            | Done                         |
| 4   | Out to Webb             | The zoom from Earth to L2                              | Done                         |
| 5   | What Webb is looking at | Webb's scheduled target, shown on the sky              | Done                         |
| 6   | Rich data and extras    | Photos, stories, more telescopes                       |                              |

## Decisions that apply throughout

- **One scene from day one.** Space stays fixed and Earth rotates inside it, with distances measured in Earth radii. The Moon, Sun and L2 can then be added without a rewrite.
- **One camera controller**, built to handle everything from low orbit to L2 (about 235 Earth radii).
- **The browser only reads our own storage**, never an upstream API.
- **Simple repo to start:** a pnpm workspace with the app and the jobs. Split out shared packages when Orbitle needs them.

## Look and feel

**Decided**

- **Apogee has its own identity.** It doesn't reuse the portfolio's theme or fonts.
- **Mostly greys and blacks**, because it's space.
- **The page loader is the dictionary definition of "apogee"**: the word, its pronunciation /ˈapədʒiː/ and both meanings. A dot travels along an orbit around it as the page loads and reaches the farthest point, the apogee, at 100%. The text then clears to reveal the globe.
- **Type and colour:** Archivo, set wide and heavy for display, on cool greys and near-black. One accent, launch-suit orange (`#ff6a2b`).
- **Satellites are shades of grey**, with the accent for whatever is selected. Orbit-type colours are an optional toggle.
- **Loader timing:** about 5.5 s on a first visit and 2 s after that, with a static version for reduced motion.

## 1. Dots on a globe

Runs locally from one saved data file, so there is no backend yet.

- [x] Set up the repo: pnpm, TypeScript, Vite, React, Three.js, linting and CI
- [x] Save one CelesTrak snapshot of active satellites (OMM JSON) to develop against (`pnpm snapshot`)
- [x] Earth with day/night line, city lights, atmosphere glow and real stars
- [x] Web Worker that calculates position and velocity once per simulated minute (SGP4 via satellite.js)
- [x] Draw every satellite as one point cloud, moving smoothly between worker updates on the GPU
- [x] Grey satellites
- [x] Toggle to colour by orbit type
- [x] Orbit and zoom camera controls (drag, scroll, pinch and keyboard)
- [x] Definition loader, first version, tied to real loading progress
- [x] Check the ISS position against a public tracker (0.6 km apart on 14 Dec 2026)
- [x] Check that it runs smoothly on a real phone (iPhone 14 Pro Max)

**Done when:** every satellite in the snapshot moves smoothly at 60 fps on a laptop and at least 30 fps on a phone, and the ISS is in the right place.

## 2. Live and deployed

- [x] Choose hosting for the job and storage: Vercel Schedules and Blob, both on the free plan
- [x] Orbit job: one fetch every 6 hours, stop on any error, keep the last good snapshot. The orbits themselves change only 2 or 3 times a day, and CelesTrak asks people not to fetch more than they need
- [x] App loads the latest snapshot and shows when it was last updated, with a built-in copy to fall back on
- [x] Automatic deploys
- [x] Put it on its subdomain: [apogee.jamescooks.dev](https://apogee.jamescooks.dev)
- [x] Quick experiment: turn Webb's schedule into sky coordinates (de-risks milestone 5, where the results are)

**Done when:** the public URL has updated itself for two days without help, and a failed fetch leaves the globe working.

## 3. Explore satellites (public v1)

- [x] Hover, click or tap to select a satellite
- [x] Orbit path for the selected satellite
- [x] Ground track for the selected satellite: the next orbit, or the next day if that’s shorter
- [x] Daily catalogue (SATCAT) job for launch date, site, owner and status. Type and size were dropped: almost every entry is just "payload", and size is blank for 95% of them
- [x] Info panel: live height and speed, orbit facts and launch details
- [x] Search by name, everyday name ("Hubble") or NORAD number, with fly-to
- [x] What each satellite is for, in plain English, plus who runs it, who built it and its weight (from GCAT). Moved up from milestone 6
- [x] Filters by purpose, in nine groups, with the camera moving to fit each one
- [x] Time controls: pause, x10, x100, go to a date and back to now. Dates stop 30 days either side, because low orbits can't be predicted well beyond that
- [x] Share links (`?sat=25544`), and the filter in the address (`?show=navigation`)
- [x] Preview image for when a link is posted in a chat or on social media. One picture for every link, for now
- [x] Design pass: a walkthrough as a first-time visitor on desktop and three phone sizes, then fixes
- [x] Guide behind a Help button: how to read the globe, what the words mean, and credits
- [x] README with screenshots

**Done when:** someone new can find the ISS, see its orbit and share the link without being told how.

## 4. Out to Webb

- [x] Daily Horizons job for the Moon, Webb (`-170`), Roman (`-211`) and Euclid (`-680`)
- [x] Add the Moon, its orbit and the L2 region to the scene
- [x] Zoom-out move: satellites fade into a glow as Earth shrinks and L2 fades in
- [x] Trigger it by scrolling out or with a "Deep space" button
- [x] Select, search for and share the telescopes at L2, with a panel for each. Spektr-RG is there too, but Horizons doesn't have it
- [x] The spacecraft at L1, on the Sun's side of Earth: SOHO, ACE, Wind, DSCOVR, Aditya-L1, IMAP, Carruthers and SOLAR-1 (SWFO-L1)
- [x] Detailed Webb model, compressed and loaded only when needed. At its real size in the same scene, so zooming in leads to it
- [x] The Moon as a stop of its own, with a map and its orbiters: LRO, Danuri, Chandrayaan-2 and ARTEMIS P1 and P2

**Done when:** you can go from the ISS to Webb and back in one unbroken move, on the same page, without a frame-rate drop.

## 5. What Webb is looking at

STScI's schedule lists target name, instrument and start time but no sky coordinates, so those need a separate lookup.

**What the experiment found** (five weekly schedules, 15 Nov to 20 Dec 2026, 287 visits with a start time):

| Visits                                                   | Count | Where the position comes from                               |
| -------------------------------------------------------- | ----- | ----------------------------------------------------------- |
| Fixed targets: stars, galaxies, mirror checks            | 246   | The programme's proposal file, matched on target name       |
| Moving targets: planets, moons, asteroids, comets        | 24    | JPL Horizons, for the visit's start time and seen from Webb |
| No target listed: untargeted, station keeping, unloading | 17    | None, so show "coordinates unknown"                         |

- **Every visit with a target got a position.** All were between 85° and 135° from the Sun, the range Webb's sunshield allows.
- **Proposal files:** `https://www.stsci.edu/jwst/phase2-public/{programme}.aptx`, a zip holding one XML file. They averaged under 1 MB, but the largest was 15 MB (64 MB unzipped), so download each programme once and save only its title and targets.
- **Horizons:** planets and moons need their ID (Europa is `502`), asteroids their number (`322;`) and comets their designation (`DES=10P;CAP`). A visit aimed at part of a planet, or at sky beside a moon, gets the position of the body itself.
- **The MAST archive isn't needed.** It agreed with the proposal files to within 0.006° on the 76 visits compared, but had no match for 18 of the visits with a target and gave wrong positions for some moving targets.

- [x] Daily job to parse the Webb schedule, skipping calibration run in parallel
- [x] Look up target coordinates from proposal files, and from Horizons for moving targets
- [x] Point the Webb model at its target, with the sunshield facing the Sun
- [x] Pointing beam and target marker on the sky
- [x] Panel: target, type, instrument, start time, what's next
- [x] Clear states for "between observations" and "coordinates unknown"
- [x] The same for Hubble, from its weekly timelines and proposals. All 468 visits over seven weeks got a position. The panel says when the Earth is in the way, which agrees with the timeline: in the week checked, all 424 exposures start with a clear view

**Done when:** the page shows Webb's current scheduled target, labelled as scheduled, and is still honest when data is missing.

## 6. Rich data and extras

A menu rather than a fixed list. Pick what's worth it after milestone 5.

What's left here, and the next big pieces, are in one ordered list in [roadmap.md](roadmap.md).

- [x] The rocket each satellite went up on, from GCAT, and a link to its Wikipedia article where one matches (about 14,500 of 17,000)
- [x] A long story page with sources, starting with Hubble
- [x] The space station's story, which lets you build it in 21 steps from NASA's model
- [x] Webb's story, which lets you unfold it in ten steps, from NASA's model cut into hinged parts
- [x] Chandra's story, with a switch between what our eyes see and what it sees in X-rays
- [x] Tiangong's story, where you dock its modules in the order they arrived
- [x] Landsat's story, where you watch Las Vegas grow over 52 years of its pictures
- [ ] Stories for GPS, Starlink, SOHO and LRO
- [x] Hubble's interactive moment: a zoom from the naked-eye sky into the Deep Field, with every picture in its true place. And a closing line about how far it travelled while you read
- [ ] One interactive moment in each of the other stories, that only suits that spacecraft
- [ ] Photos of other notable satellites
- [x] Models of the space station and Hubble to fly alongside, with solar panels that follow the Sun
- [x] A model of Chandra to fly alongside
- [x] What Chandra is looking at, from its weekly schedule and catalogue, with a line to it and its model turned to face it
- [x] Up close, Hubble and Chandra get Webb's beam and the mark on their target, with a button to see past them to it
- [ ] Make the best parts easier to find. Visitors like the site but may never learn that it has 3D models to fly alongside, or that it shows what Webb, Hubble and Chandra are looking at
- [ ] Help search engines and AI find it: stories readable without JavaScript at addresses of their own, a fuller title, `robots.txt`, a short sitemap and Google Search Console
- [ ] A timeline on the globe: drag through the years and today's satellites appear as they were launched
- [ ] More models: Starlink, and the European spacecraft that need permission first
- [ ] Observatories mode: all telescopes and their targets, as a mode on the same page
- [x] "Over me": what's above you, and the next visible pass of either space station. Checked against Skyfield for six cities over ten days: the same 37 passes, to within 5 seconds
- [ ] End-of-life notes. Low orbits differ widely: above roughly 1,000 km, natural decay can take centuries
- [x] Descriptions for satellites GCAT thinks have stopped, and which design each Starlink is
- [x] Portfolio card and case study

## Parked

- Orbitle, including its imagery playtest
- Debris, collision alerts and historical replay
- UCS Satellite Database: updates are paused and its data ends 1 May 2023
