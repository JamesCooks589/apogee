# Apogee

[![CI](https://github.com/JamesCooks589/apogee/actions/workflows/ci.yml/badge.svg)](https://github.com/JamesCooks589/apogee/actions/workflows/ci.yml)

> **apogee** /ˈapədʒiː/ _noun_
>
> 1. The point in an orbit farthest from Earth.
> 2. The highest point of something.

A 3D globe of every active satellite, about 17,000 of them, each shown where it is right now. Zoom out and it keeps going, past the Moon to the James Webb Space Telescope.

**See it live: [apogee.jamescooks.dev](https://apogee.jamescooks.dev)**

[![The International Space Station selected on the globe, with its orbit in orange and a panel showing its height and speed](docs/images/space-station.jpg)](https://apogee.jamescooks.dev/?sat=25544)

## What you can do

- **Pick any satellite** to see its orbit, the ground it passes over next, its live height and speed, what it's for and who runs it.
- **Search** by name, everyday name ("Hubble"), owner, purpose or catalogue number.
- **Fly alongside** [the space station](https://apogee.jamescooks.dev/?sat=25544&view=close), [Hubble](https://apogee.jamescooks.dev/?sat=20580&view=close), [Chandra](https://apogee.jamescooks.dev/?sat=25867&view=close) and 36 more satellites with NASA models, such as [Landsat 8](https://apogee.jamescooks.dev/?sat=39084&view=close), the [Solar Dynamics Observatory](https://apogee.jamescooks.dev/?sat=36395&view=close) and NASA's [TDRS relays](https://apogee.jamescooks.dev/?sat=39070&view=close), at their real size, with the Earth below and the station's and Hubble's solar panels turning to face the Sun.
- **Visit [the hangar](https://apogee.jamescooks.dev/hangar)**: every 3D model in one place, sorted into round Earth, L1, L2 and the Moon, to pick and turn round, plus basic shapes for Tiangong, the 8,000-odd Starlink V2 Minis and the 600-odd OneWebs, built from published or reported sizes and labelled as illustrations, each with its real size and a link to where one is right now. Press Compare size to see it beside a person and a bus, or over a tennis court or a rugby field.
- **See what's over you**: [Over me](https://apogee.jamescooks.dev/?view=over) maps every satellite in your sky, and says when and where to look for the next pass of a space station. Your location never leaves your device.
- **Filter** by purpose, such as weather, navigation or space stations.
- **Colour by orbit** to see how high everything flies.
- **Change the time**: pause, speed up, or jump up to 30 days either way.
- **Zoom out to deep space**, 1.5 million km away, in one unbroken move. Webb, Roman and Euclid are on the far side of Earth from the Sun, at L2. Eight more spacecraft, such as SOHO, are on the near side, at L1.
- **Visit the Moon**, lit as it is right now, with [five spacecraft in orbit](https://apogee.jamescooks.dev/?craft=moon) around it, and every place anything has landed in one piece: all six Apollo landings, and robots from [Luna 9](https://apogee.jamescooks.dev/?site=luna-9) in 1966 to [Chang'e 4](https://apogee.jamescooks.dev/?site=change-4) on the far side and the landers of 2025. Pick one to turn the Moon and look down on it.
- **See Webb up close**: [keep zooming](https://apogee.jamescooks.dev/?craft=webb&view=close) and you arrive at the telescope itself, at its real size and with its sunshield facing the Sun. [Roman](https://apogee.jamescooks.dev/?craft=roman&view=close), [SOHO](https://apogee.jamescooks.dev/?craft=soho&view=close), ACE, Wind and DSCOVR have NASA models too, each turned the way it really flies, and so does [TESS](https://apogee.jamescooks.dev/?craft=tess&view=close), which circles Earth almost as far out as the Moon. Around the Moon, [LRO](https://apogee.jamescooks.dev/?craft=lro&view=close) and the two ARTEMIS probes do as well, and the view follows them round their orbits.
- **See what Webb is looking at**: its scheduled target right now, what kind of thing it is and why it's being studied, with the telescope turned to face it.
- **Read the story** of [Hubble](https://apogee.jamescooks.dev/story/hubble), from its blurred first pictures to the Pillars of Creation, with a source for every section. Or of [the space station](https://apogee.jamescooks.dev/story/space-station), where you can build it yourself, in the order its pieces went up, [Webb](https://apogee.jamescooks.dev/story/webb), where you can unfold it, [Chandra](https://apogee.jamescooks.dev/story/chandra), where you can switch between what our eyes see and what it sees in X-rays, [Tiangong](https://apogee.jamescooks.dev/story/tiangong), where you can dock its modules in the order they arrived, and [Landsat](https://apogee.jamescooks.dev/story/landsat), where you can watch Las Vegas grow over 52 years of its pictures. Most other satellites link to their Wikipedia article.
- **See what Hubble and Chandra are looking at** too: select [Hubble](https://apogee.jamescooks.dev/?sat=20580) or [Chandra](https://apogee.jamescooks.dev/?sat=25867) and a line points from the telescope to its scheduled target. When the Earth gets in the way, the panel says so. Up close, a beam runs from the target into the telescope, and "See where it's looking" swings round behind it to mark the spot in the sky, as Webb's view does.
- **Share a link** to a satellite, a spacecraft or a filter: [Hubble](https://apogee.jamescooks.dev/?sat=20580), [Webb](https://apogee.jamescooks.dev/?craft=webb), [LRO](https://apogee.jamescooks.dev/?craft=lro), [navigation satellites](https://apogee.jamescooks.dev/?show=navigation).

It works on phones and from the keyboard too.

![A close look at the Webb telescope, with an orange line from its gold mirror towards its target, and a panel saying what that is](docs/images/webb-close.jpg)

![The International Space Station from close by, with its solar wings turned to the Sun and the Earth below](docs/images/station-close.jpg)

![Over me, set to London: a map of the sky with the space station's path across it, when to look, and the same satellites on the globe](docs/images/over-me.jpg)

![The Moon part in shadow, with the orbits of the spacecraft around it](docs/images/moon.jpg)

![The Webb telescope selected, with its path around L2 in orange, and the Moon's orbit around Earth far below it](docs/images/webb.jpg)

<p>
  <img src="docs/images/orbit-colours.jpg" height="380" alt="The globe zoomed out and coloured by orbit: a blue shell of low satellites around Earth, and a wide lilac ring of geosynchronous ones">
  <img src="docs/images/phone.jpg" height="380" alt="The Hubble Space Telescope selected on a phone">
</p>

## How it works

**Moving 17,000 satellites smoothly.** Working out every position on every frame would be too slow. Instead, a Web Worker runs the standard orbit model (SGP4, through satellite.js) once per simulated minute, giving each satellite's position and velocity. The graphics card then draws a smooth curve between one minute and the next. Clicking uses the same curve, so you select exactly what you see.

**Stories that read without JavaScript.** Each story is also rendered to HTML when the site is built, at an address of its own such as `/story/hubble`, with its own link preview. Search engines and AI assistants can read it as plain HTML, and in a browser it comes alive with its interactive part. Links from it lead back to the globe for what only the globe can show.

**One scene, from 1.7 million km to 13 metres.** Webb is drawn at its true size and distance, so the zoom to it covers eight powers of ten without a cut. Positions are worked out relative to the camera in double precision before they reach the graphics card, which would otherwise be out by about 100 metres at that distance. NASA's model is cut down from 99,000 triangles to 68,000, and only downloads when Webb is selected. For Webb's story, a script cuts the same model into 36 parts with hinges, so it can be folded up the way it was for launch.

**Flying beside the space station.** NASA's model has 2.7 million triangles and is 96 MB. A script drops the bolts and handrails and simplifies the rest to 183,000 triangles and 3.5 MB, while keeping the ten joints that turn its solar wings. Each wing's angle is worked out from where the Sun is. The camera goes round the Earth with the station at 27,600 km/h, and when the station enters Earth's shadow its light dims and the page says so. The models only download when someone asks to see them.

**Knowing when you can see the space station.** It's only visible when it's dark where you are but the station, 420 km up, is still in sunlight. The Web Worker follows both stations for ten days ahead and looks for those few minutes. I checked it against [Skyfield](https://rhodesmill.org/skyfield/), a separate astronomy library, for six cities: both found the same 37 passes, with start and end times within 5 seconds.

**Keeping the orbits up to date.** A scheduled job downloads the latest orbits from CelesTrak four times a day. Another runs once a day for launch details from CelesTrak, and for purposes, operators, makers and weights from GCAT. A third, also daily, gets the paths of the Moon and the spacecraft beyond it from NASA's JPL Horizons. A fourth does the same for what's orbiting the Moon, and three more keep up with Webb's, Hubble's and Chandra's schedules. The site reads only our stored copy, so visitors never add load to any of them.

**Circling the Moon.** A low lunar orbit takes only two hours, so keeping every position would be a big download. Instead there's one every two hours, and the app works out the way between them from the Moon's gravity. Checked against JPL over two days, it was never more than 7 km out. The Moon is turned as it really is, and hills and craters catch the Sun from NASA's height map.

**Finding what Webb is looking at.** The Space Telescope Science Institute publishes Webb's schedule every week, but it only names each target and doesn't say where it is. The job looks that up in the proposal each observation came from. Planets, moons, asteroids and comets move, so theirs come from Horizons, as seen from Webb at that moment. The site calls it "scheduled" because plans can change at short notice.

Hubble's timeline lists every exposure instead, about a thousand a week, with the lamps and darkness it checks its instruments against mixed in. The job joins those into visits to one target. Whether the Earth is in the way comes from where Hubble is on its orbit, which agrees with the timeline: in the week checked, all 424 exposures start with a clear view.

Chandra's weekly schedule, from the Chandra X-ray Center, already gives each target's position. The job adds the full name, what kind of thing it is and what it's for from Chandra's catalogue of observations, asking only about ones it hasn't seen before.

**When something fails.** If a download fails, the last good copy stays in use. If that can't be reached either, the site falls back to a copy built into it.

**How accurate it is.** Positions are estimates worked out from published orbits, not live tracking. In a check against a public tracker on 14 December 2026, the space station was 0.6 km from where the tracker put it. Predictions get less reliable further from today, which is why dates stop at 30 days.

## What's next

The [milestones](docs/milestones.md) list possible extras, such as what's above you right now.

## Running it

You need Node 24 and pnpm.

```sh
pnpm install
pnpm dev
```

There's nothing to configure: on your own machine, the site uses the built-in copy of the data. `pnpm check` runs everything CI does: formatting, lint, types, tests and build.

| Where             | What's there                                                                          |
| ----------------- | ------------------------------------------------------------------------------------- |
| `apps/web/src`    | The site: interface, 3D scene and satellite calculations                              |
| `apps/web/api`    | Scheduled jobs, and the addresses the site reads data from                            |
| `apps/web/server` | Downloading, checking and storing the data                                            |
| `scripts`         | One-off scripts that make the Earth and Moon maps, stars, models, towns and data copy |

Built with TypeScript, React, Three.js, satellite.js and Vite, and hosted on Vercel.

## Credits

- Orbits and launch details: [CelesTrak](https://celestrak.org)
- Purposes, operators, makers, weights and Starlink designs: Jonathan McDowell's [General Catalog of Artificial Space Objects](https://planet4589.org/space/gcat) (GCAT), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Some names are shortened, and the descriptions are our own
- The Moon and the spacecraft beyond it: NASA's [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/)
- Maps of Earth: NASA's Blue Marble and Black Marble, from NASA EOSDIS [GIBS](https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api)
- What Hubble is looking at: the [weekly timelines](https://www.stsci.edu/ftp/observing/weekly_timeline/) and public proposals from STScI
- What Chandra is looking at: the [weekly schedules](https://cxc.harvard.edu/target_lists/stscheds/) and the [observation catalogue](https://cda.harvard.edu/chaser/) from the Chandra X-ray Center
- What Webb is looking at: the [weekly schedules](https://www.stsci.edu/jwst/science-execution/observing-schedules) and public proposals from the Space Telescope Science Institute (STScI)
- Constellation boundaries: Nancy Roman's 1987 table, from the CDS catalogue service (VI/42)
- Where things landed on the Moon: the LRO camera team's [measured positions](https://lroc.im-ldi.com/images/938), NASA, and Wikipedia's [list of objects on the Moon](https://en.wikipedia.org/wiki/List_of_artificial_objects_on_the_Moon)
- Maps of the Moon: NASA's [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720), from Lunar Reconnaissance Orbiter data
- Models of Webb, the space station, Chandra and the other satellites and spacecraft: [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources), simplified, with Webb recoloured
- The zoom into the Hubble Deep Field: [ESA/Hubble](https://esahubble.org/images/opo9601c1/), R. Williams (STScI), the Hubble Deep Field Team and NASA/ESA, CC BY 4.0, and the [Sloan Digital Sky Survey](https://www.sdss.org/), CC BY
- Photos of Hubble, Webb, Chandra, Landsat, the pictures they took and the space station: NASA, ESA and the people and teams named under each story's picture credits, in the public domain unless the credit says otherwise, from [Wikimedia Commons](https://commons.wikimedia.org/)
- Pictures in Tiangong's story: the China Manned Space Engineering Office and China News Service, CC BY 3.0 and 4.0, and Giuseppe Donatiello and Gmandian, CC0, all from [Wikimedia Commons](https://commons.wikimedia.org/) and credited in the story
- Las Vegas in Landsat's story: [NASA's Scientific Visualization Studio](https://science.nasa.gov/svs/50-years-of-landsat-las-vegas/), Marit Jentoft-Nilsen
- X-ray pictures in Chandra's story: the [Chandra X-ray Center](https://chandra.harvard.edu/photo/image_use.html), which claims no copyright on them, and the matching Hubble views from NASA and ESA, credited in the story
- Model of Hubble: [NASA Science](https://science.nasa.gov/mission/hubble/), simplified
- Stars: Yale Bright Star Catalogue, 5th edition
- Towns: [Natural Earth](https://www.naturalearthdata.com)

This project isn't affiliated with or endorsed by NASA or STScI.

## Licence

The code is under the [MIT licence](LICENSE). The data, maps and models listed in the credits belong to their sources and keep their own terms.
