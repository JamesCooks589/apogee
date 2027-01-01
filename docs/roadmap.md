# What's next for Apogee

Everything still to do, in the order we plan to do it. It picks up where [the milestones](milestones.md) end: their unfinished items are all here too. Tick items off as they're merged, and change the order whenever something better comes up.

## 1. A better first visit

- [x] A short welcome, shown only on someone's first visit: three or four steps they can skip, remembered so it doesn't come back
- [x] It shows what you can do: search, filter, change the time, go out to deep space, read stories, and see what's over you
- [x] "Try this" buttons that go straight to the best parts: fly alongside the space station, see what Webb is looking at now, open a story. Visitors like the site but may never find the 3D models or what the telescopes are looking at
- [x] Bring Help up to date with it, so the two never disagree

Whenever a big feature lands, such as landing sites or the solar system, add it to the welcome (`apps/web/src/Welcome.tsx`) and to Help (`apps/web/src/Guide.tsx`).

## 2. Help search engines and AI find it

- [x] Stories readable without JavaScript, at addresses of their own, such as `/story/hubble`
- [x] A fuller page title and description
- [x] `robots.txt`, a short sitemap, and `llms.txt` for AI assistants
- [x] A preview picture for when the link is shared, and one for each story
- [x] Set up Google Search Console and Bing Webmaster Tools, and send them the sitemap. James did this, since it needs his accounts

## 3. The big 3D model update

As many models as we can, each loaded only when you get close.

- [x] The free NASA models of satellites around Earth: every one still on CelesTrak's active list. Swift and Terra aren't on it, and NASA's set has no GOES model to download
  - [x] First ten: Aqua, Aura, Fermi, Hinode, ICESat-2, Landsat 8 (also used for Landsat 9), OCO-2, SDO, Sentinel-6 and Suomi NPP. Built with `pnpm satellite-models`
  - [x] Second batch: MMS (all four), THEMIS (the three around Earth), TDRS (two designs, for eight satellites) and Jason-3, plus Sentinel-6B on Sentinel-6's model
  - [x] Two that batch missed: GPM Core, and CYGNSS (the seven still up, on one model). That's every NASA model of a satellite still on CelesTrak's active list
- [ ] NASA's models of the spacecraft out past the Moon
  - [x] At L1 and L2: Roman, SOHO, ACE, Wind and DSCOVR, each turned the way it really flies. Deep space can now load any spacecraft's model, not only Webb's
  - [x] Around the Moon: LRO, and ARTEMIS-P1 and P2 on the THEMIS model. The view slides from the Moon to the spacecraft and follows it round. The hangar's THEMIS card lists the two ARTEMIS probes too, since they're THEMIS B and C
  - [x] TESS, in its high orbit, with its path from Horizons, since CelesTrak's active list has no orbit for it. Its positions are six hours apart, because a day apart would miss its path by up to 5,000 km as it swings closest to Earth
  - [ ] What Roman is looking at, like Webb. STScI will make weekly schedules, but hasn't said whether or when they'll be public. Check again once its science starts
- [ ] Terra, if it's back on the active list: its file is missing its pictures, so it needs plain colours instead
- [ ] Starlink V1, from Sketchfab with a credit
- [ ] Simple built shapes for the big fleets: Starlink V2 Mini, OneWeb, Kuiper, Qianfan and Guowang. Labelled everywhere as basic shapes for illustration, built from published sizes. `pnpm built-models` makes them
  - [x] Starlink V2 Mini, for every Starlink whose design in GCAT is 2M, 2MO or 2M D (about 8,000). Its hangar card's "See one live" picks one at random, from a `?fleet=` link
  - [x] A filter for fleets: Starlink V2 Mini is under "Fleets" in the Filter list, with `?show=starlink-v2-mini` links and "Show all of them" on its hangar card
  - [x] OneWeb's first generation, matched by operator and its 148 kg (683 of them). Built from reported sizes (a body about 1.3 m long, 5 m across its panels), as OneWeb publishes none; the card says so
  - [ ] Kuiper, Qianfan and Guowang: waiting. Amazon and the Chinese makers haven't published sizes, and Guowang is several designs, so a shape would be a guess
  - [x] Small fleets that make a picture, TDRS (both generations) and CYGNSS, from "Show every … on the globe" on their hangar cards. They're only in the Filter list while shown, with bigger dots and every member's orbit drawn
  - [ ] OneWeb, Kuiper, Qianfan and Guowang, once their published sizes are checked
- [ ] Hear back from ESA. Asked on 30 December 2026 for every Sci-Fleet model, and any added later. Use them once they say yes, with the credit they ask for
- [x] A basic shape of Tiangong, built from the sizes China has published (17 m modules, 4.2 m across, 27 m wings on the labs), since no free model exists. White modules and two-strip wings as in photos, with a Shenzhou and a Tianzhou docked as there usually are. Labelled as an illustration, with its hangar card and close view
- [x] A hangar: one place to see every model, which also helps people find them, at `/hangar`. After adding a model, run `pnpm hangar-thumbs` with the site running to make its picture
  - [x] Its models sorted into round Earth, L1, L2 and the Moon. Each model is filed once, and a shared one is pointed to from wherever else its satellites are (ARTEMIS at the Moon points to THEMIS). Shared models say they really were built alike, so they aren't stand-ins

## 4. Getting it seen

- [ ] Research Reddit: which communities fit, such as r/space, r/InternetIsBeautiful, r/dataisbeautiful, r/threejs and r/SideProject, what each allows for self-promotion, when to post and how to word it
- [ ] Check what a sudden crowd would cost or break on the Vercel Hobby plan, and what happens at its limits
- [ ] Simple visit counts that respect privacy, to see what people actually use
- [ ] Post it

## 5. More stories

Each with sources, a timeline, launch photos, a closing line and one interactive moment that only suits that spacecraft.

- [ ] GPS
- [ ] Starlink
- [ ] LRO, alongside the Moon's landing sites
- [ ] SOHO, alongside the solar system

## 6. Landing sites, built once for every world

- [x] One shared format for a landing site: name, place, date, who sent it, whether a crew went, what's still working and where its position comes from (`landing/sites.ts`). Photos and story links still to come
- [ ] One way of marking sites on any world, and drawing rover tracks from their waypoints
  - [x] On the Moon: dots on its surface once you're there, fading out before its edge. Picking one, from the dot or the Moon's panel, turns the view to look down on it, with a link such as `?site=apollo-11`
  - [ ] Rover tracks, such as Lunokhod's and Yutu-2's
- [x] The Moon first: every landing that touched down in one piece, 28 of them, from Luna 9 to Athena. Positions of the older ones from LRO's camera team, to within metres
- [ ] See a site up close: the Apollo lunar module from NASA's free models, at its real size on the ground

## 7. The solar system

- [ ] Zoom out past the Moon to the Sun and the planets
- [ ] The spacecraft travelling between them: Europa Clipper, JUICE, Psyche, Lucy, Parker, Solar Orbiter, the Voyagers, New Horizons and more
- [ ] Follow a signal at the speed of light: 1.3 seconds to the Moon, minutes to Mars, about a day to Voyager 1
- [ ] Keep the long empty journeys interesting

## 8. Mars, Venus, Titan and beyond

The landing-site system from step 6, on other worlds.

- [ ] Mars: Curiosity's and Perseverance's real tracks, Viking, Pathfinder, Spirit, Opportunity, Phoenix, InSight and Zhurong, and the orbiters
- [ ] Venus: the Venera and Vega landers
- [ ] Titan: Huygens
- [ ] Models of the rovers and landers from NASA's free set

## 9. More to add

- [ ] Observatories mode: all the telescopes and their targets, as a mode on the same page
- [ ] End-of-life notes. Low orbits differ widely: above roughly 1,000 km, natural decay can take centuries
- [ ] A timeline on the globe: drag through the years and today's satellites appear as they were launched
- [ ] Photos of other notable satellites
- [ ] Starman's Tesla, which JPL still tracks
