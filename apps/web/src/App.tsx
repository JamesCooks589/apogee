import { useEffect, useMemo, useRef, useState } from "react";
import { Loader, type Pace } from "./loader/Loader";
import { Caption } from "./Caption";
import { CraftPanel } from "./CraftPanel";
import { craftById, crafts, regions, WEBB, type Region } from "./deepspace/crafts";
import { MOON } from "./deepspace/positions";
import { aimAt, kindOf } from "./deepspace/schedule";
import { Guide } from "./Guide";
import { Welcome, hasBeenWelcomed } from "./Welcome";
import { AIMED } from "./AimedNow";
import { InfoPanel } from "./InfoPanel";
import { Landmarks } from "./Landmarks";
import {
  craftInLink,
  groupInLink,
  isCloseInLink,
  isOverInLink,
  isStoryInLink,
  linkTo,
  fleetInLink,
  satelliteInLink,
  siteInLink,
  timeInLink,
} from "./link";
import { siteBySlug } from "./landing/sites";
import { SitePanel } from "./SitePanel";
import { Marker } from "./Marker";
import { OverPanel } from "./over/OverPanel";
import { PlaceMark } from "./over/PlaceMark";
import { usePlace } from "./over/usePlace";
import { TimeControls } from "./TimeControls";
import { ViewControls } from "./ViewControls";
import { Search } from "./Search";
import { TargetMark } from "./TargetMark";
import { useMoment, useSchedule } from "./ScheduleNow";
import { readCatalog, type CatalogEntry, type CatalogFile } from "./satellites/catalog";
import { countOrbits, groups, groupSatellites, isFleet, reachOf } from "./satellites/groups";
import type { Landmark } from "./deepspace/createDeepSpace";
import { loadCatalog, loadDeepSpace, loadOrbiters, loadWebbSchedule } from "./satellites/loadData";
import { addFleetShape, fleetOf, models } from "./satellites/models";
import type { SatelliteInfo } from "./satellites/createSatellites";
import { createClock, isWithinReach } from "./scene/clock";
import type { SceneHandle } from "./scene/createScene";
import { stories } from "./story/stories";
import { StoryPage } from "./story/StoryPage";

const FIRST_VISIT: Pace = { trip: 3000, rest: 700, flight: 1900 };
const RETURN_VISIT: Pace = { trip: 800, rest: 200, flight: 1100 };
const FONT_PATIENCE = 1500;
/** A download can stall without ever failing, so after this long the page opens without the maps. */
const MAP_PATIENCE = 12_000;
/** The rest can't be left out, so after this long the loader offers another try. */
const LOAD_PATIENCE = 15_000;
/** The International Space Station's catalogue number. */
const ISS = 25544;
const HUBBLE = 20580;
/** A group this small could all be behind Earth. */
const TINY_GROUP = 50;
const VISITED_KEY = "apogee:visited";
/** As in index.html. */
const TITLE = "Apogee: every active satellite, live on a 3D globe";

function hasVisited(): boolean {
  try {
    return localStorage.getItem(VISITED_KEY) !== null;
  } catch {
    return false; // storage blocked: treat as a first visit
  }
}

function markVisited() {
  try {
    localStorage.setItem(VISITED_KEY, "1");
  } catch {
    // storage blocked: the full loader simply plays again next time
  }
}

/** Resolves when the typeface is in, or after a short wait: a slow font must never block the page. */
function loadFont(): Promise<unknown> {
  const font = document.fonts.load('16px "Archivo Variable"').catch(() => undefined);
  const patience = new Promise((resolve) => setTimeout(resolve, FONT_PATIENCE));
  return Promise.race([font, patience]);
}

/** The catalogue, with each Starlink given its fleet's shape from the design it names. */
function readWithShapes(file: CatalogFile): Map<number, CatalogEntry> {
  const read = readCatalog(file);
  for (const [noradId, entry] of read) addFleetShape(noradId, entry);
  return read;
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<SceneHandle>();
  const [fontReady, setFontReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // "failed" still counts as finished: the page works with a plain globe or without satellites.
  const [earth, setEarth] = useState<"ready" | "late" | "failed">();
  /** Still loading after longer than it should take. */
  const [slow, setSlow] = useState(false);
  const [satellites, setSatellites] = useState<SatelliteInfo | "failed">();
  const [landmarks, setLandmarks] = useState<Landmark[]>();
  /** Zoomed out past the Moon, where satellites are only a glow. */
  const [deep, setDeep] = useState(false);
  /** Looking at one spacecraft from a few metres away. */
  const [close, setClose] = useState(false);
  const [region, setRegion] = useState<Region>("l2");
  const [atMoon, setAtMoon] = useState(false);
  /** The selected spacecraft, by its Horizons number. Never at the same time as a satellite. */
  const [craft, setCraft] = useState<number>();
  /** The landing site chosen on the Moon, which only counts while the Moon is selected. */
  const [site, setSite] = useState<string>();
  const schedule = useSchedule(loadWebbSchedule, craft === WEBB);
  const [colored, setColored] = useState(false);
  const [hovered, setHovered] = useState<number>();
  const [selected, setSelected] = useState<number>();
  const [catalog, setCatalog] = useState<Map<number, CatalogEntry> | "failed">();
  const [expanded, setExpanded] = useState(false);
  const catalogRequested = useRef(false);
  /** How many times the list of groups has been opened. */
  const [filterOpened, setFilterOpened] = useState(0);
  /** The group being shown, as an index into groups. */
  const [group, setGroup] = useState(() => {
    const linked = groups.findIndex(({ id }) => id === groupInLink(window.location.href));
    return linked === -1 ? undefined : linked;
  });
  /** How many times the search has been opened. */
  const [searched, setSearched] = useState(0);
  const fittedGroup = useRef<number>(undefined);
  // The satellite this page was opened on, and the same number if it turns out not to exist.
  const [linkedSite] = useState(() => siteBySlug(siteInLink(window.location.href))?.slug);
  /** A landing site is on the Moon, so the link is to the Moon too. */
  const [linkedSlug] = useState(() => (linkedSite ? "moon" : craftInLink(window.location.href)));
  const [linkedClose] = useState(() => isCloseInLink(window.location.href));
  /** Spacecraft are only worth waiting for when the link is to one. */
  const [craftReady, setCraftReady] = useState(linkedSlug === undefined);
  const [linkedId] = useState(() => satelliteInLink(window.location.href));
  /** A fleet in a link such as ?fleet=starlink-v2-mini, to show one of. */
  const [linkedFleet] = useState(() => fleetInLink(window.location.href));
  const [linkedStory] = useState(() => isStoryInLink(window.location.href));
  const [linkedTime] = useState(() => timeInLink(window.location.href));
  const [tooFar] = useState(() => linkedTime !== undefined && !isWithinReach(linkedTime));
  const [clock] = useState(() => createClock(tooFar ? undefined : linkedTime));
  const [missing, setMissing] = useState<number>();
  const [loading, setLoading] = useState(true);
  const [pace] = useState(() => (hasVisited() ? RETURN_VISIT : FIRST_VISIT));
  /** On a first visit, unless a link said where to go, or on any visit with ?welcome. */
  const [welcoming, setWelcoming] = useState(() => {
    const wanted = new URL(window.location.href).searchParams.has("welcome");
    const linked = [linkedId, linkedSlug, groupInLink(window.location.href)].some(
      (one) => one !== undefined,
    );
    return wanted || (!linked && !isOverInLink(window.location.href) && !hasBeenWelcomed());
  });

  /** Whether it shows what's over the visitor, when nothing is selected. */
  const [over, setOver] = useState(false);
  /** A space station that's up there now. */
  const [station, setStation] = useState<number>();
  const [linkedOver] = useState(() => isOverInLink(window.location.href));
  const placeState = usePlace(over);
  const isLookingUp = over && selected === undefined && craft === undefined;

  /** Whether the story of the selected satellite or spacecraft covers the page. */
  const [reading, setReading] = useState(false);

  const info = satellites === "failed" ? undefined : satellites;
  const wantsGroups = group !== undefined || filterOpened > 0;
  const grouping = useMemo(() => {
    if (!wantsGroups || !info || !catalog || catalog === "failed") return undefined;
    return groupSatellites(info, catalog);
  }, [wantsGroups, info, catalog]);
  const filter = useMemo(() => {
    if (!info || !grouping || group === undefined) return undefined;
    const shown = grouping.members(group);
    return {
      shown,
      count: grouping.counts[group]!,
      orbitCounts: countOrbits(info, shown),
      // A small fleet is easier to see, and to see as one, with its orbits drawn.
      withOrbits: groups[group]?.noradIds !== undefined,
    };
  }, [info, grouping, group]);

  useEffect(() => {
    let cancelled = false;
    let handle: SceneHandle | undefined;
    let mapTimer: number | undefined;
    const slowTimer = window.setTimeout(() => setSlow(true), LOAD_PATIENCE);

    void loadFont().then(() => {
      if (!cancelled) setFontReady(true);
    });

    // Three.js is most of the download, so it arrives behind the loader.
    import("./scene/createScene")
      .then(({ createScene }) => {
        if (cancelled || !canvasRef.current) return;
        handle = createScene(canvasRef.current, clock, {
          onHover: setHovered,
          onPress: (satellite) => {
            setSelected(satellite);
            setCraft(undefined);
          },
          onDepth: setDeep,
          onClose: setClose,
          onMoon: setAtMoon,
        });
        setScene(handle);
        // Not worth waiting for or reporting: without it, zooming out stops at the satellites.
        loadDeepSpace(import.meta.env.BASE_URL)
          .then((file) => {
            if (cancelled || !handle) return;
            setLandmarks(handle.addDeepSpace(file));
            const orbiting = loadOrbiters(import.meta.env.BASE_URL).then(
              (orbiters) => {
                if (cancelled || !handle) return;
                const more = handle.addOrbiters(orbiters);
                setLandmarks((known) => known && [...known, ...more]);
              },
              (error: unknown) => console.error(error),
            );
            // Nobody gets to the Moon before this does, unless they're sent there by a link.
            const linked = crafts.find(({ slug }) => slug === linkedSlug);
            return linked?.region === "moon" ? orbiting : undefined;
          })
          .catch((error: unknown) => console.error(error))
          .finally(() => !cancelled && setCraftReady(true));
        // If they do turn up later, they go straight onto the globe.
        mapTimer = window.setTimeout(() => setEarth((known) => known ?? "late"), MAP_PATIENCE);
        handle.earthReady.then(
          () => !cancelled && setEarth("ready"),
          (error: unknown) => {
            console.error(error);
            if (!cancelled) setEarth("failed");
          },
        );
        handle.satellitesReady.then(
          (info) => !cancelled && setSatellites(info),
          (error: unknown) => {
            console.error(error);
            if (!cancelled) setSatellites("failed");
          },
        );
      })
      .catch((error: unknown) => {
        console.error(error);
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(mapTimer);
      window.clearTimeout(slowTimer);
      handle?.dispose();
    };
  }, [clock, linkedSlug]);

  const selectedId = selected === undefined ? undefined : info?.details(selected).noradId;
  const storyId = selectedId ?? craft;
  const story = reading && storyId !== undefined ? stories[storyId] : undefined;
  const isCovered = story !== undefined;

  useEffect(() => {
    scene?.pause(isCovered);
  }, [scene, isCovered]);

  // A story is the only thing with its own place in the browser's history, so Back leaves it.
  useEffect(() => {
    const onPopState = () => {
      const wanted = isStoryInLink(window.location.href);
      const id = satelliteInLink(window.location.href);
      const satellite = wanted && id !== undefined ? info?.find(id) : undefined;
      const slug = wanted ? craftInLink(window.location.href) : undefined;
      const spacecraft = crafts.find((one) => one.slug === slug)?.id;
      if (satellite !== undefined) {
        setCraft(undefined);
        setSelected(satellite);
      } else if (spacecraft !== undefined) {
        setSelected(undefined);
        setCraft(spacecraft);
      }
      setReading(satellite !== undefined || spacecraft !== undefined);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [info]);

  useEffect(() => {
    scene?.colorByOrbit(colored);
  }, [scene, colored]);

  // Picking something else lets the view go where it likes again.
  const facedSite = craft === MOON ? siteBySlug(site)?.slug : undefined;
  useEffect(() => {
    if (facedSite === undefined) scene?.faceSite(undefined);
  }, [scene, facedSite]);

  useEffect(() => {
    scene?.filter(filter?.shown);
    const members: number[] = [];
    filter?.shown.forEach((isShown, satellite) => {
      if (isShown) members.push(satellite);
    });
    scene?.showOrbits(filter?.withOrbits ? members : undefined);
  }, [scene, filter]);

  // Some groups are far beyond the usual view. With something selected, the view stays on that.
  useEffect(() => {
    if (loading || !scene || !info || group === fittedGroup.current) return;
    if (group !== undefined && !filter) return;
    fittedGroup.current = group;
    if (over) return;
    if (selected !== undefined || craft !== undefined) return;
    // A fleet is there to be seen together, so its orbits are fitted however few it has.
    if (filter && filter.count < TINY_GROUP && !isFleet(group!)) {
      scene.flyTo(filter.shown.indexOf(1));
    } else scene.fitOrbits(filter ? reachOf(info, filter.shown) : 1);
  }, [loading, scene, info, group, filter, selected, craft, over]);

  useEffect(() => {
    scene?.showOrbit(selected);
    scene?.selectCraft(craft);
    if (selected === undefined && craft === undefined && !over) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setSelected(undefined);
      setCraft(undefined);
      // The first Escape goes back to what's over the visitor, and the next one leaves that.
      if (selected === undefined && craft === undefined) setOver(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scene, selected, craft, over]);

  useEffect(() => {
    if (schedule && schedule !== "failed") scene?.aimWebb((time) => aimAt(schedule, time));
  }, [scene, schedule]);
  const moment = useMoment(schedule, clock);

  // The catalogue only loads once someone asks for something in it. A failed load is tried again next time.
  useEffect(() => {
    const needed = selected !== undefined || wantsGroups || searched > 0;
    if (!needed || catalogRequested.current) return;
    catalogRequested.current = true;
    setCatalog(undefined);
    loadCatalog(import.meta.env.BASE_URL).then(
      (file) => setCatalog(readWithShapes(file)),
      (error: unknown) => {
        console.error(error);
        catalogRequested.current = false;
        setCatalog("failed");
      },
    );
  }, [selected, wantsGroups, filterOpened, searched]);

  // Keeps the address pointing at what's shown, so it can be copied or bookmarked.
  useEffect(() => {
    if (loading) return;
    const details = selected === undefined ? undefined : info?.details(selected);
    const groupId = group === undefined ? undefined : groups[group]!.id;
    const distant = craft === undefined ? undefined : craftById(craft);
    const shown = distant?.id === MOON ? siteBySlug(site) : undefined;
    const target = details?.noradId ?? (shown ? `site:${shown.slug}` : distant?.slug);
    const view = isCovered ? "story" : close ? "close" : isLookingUp ? "over" : undefined;
    const href = linkTo(window.location.href, target, groupId, view);
    if (href !== window.location.href) window.history.replaceState(window.history.state, "", href);
    const name = details?.name ?? shown?.name ?? distant?.name;
    document.title = story ? `${story.title} · Apogee` : name ? `${name} · Apogee` : TITLE;
  }, [loading, selected, craft, site, close, isCovered, story, isLookingUp, info, group]);

  const goTo = (satellite: number) => {
    setCraft(undefined);
    setSelected(satellite);
    scene?.flyTo(satellite);
  };

  /** Opens the story of what's selected, or of the satellite given, which is about to be. */
  const openStory = (noradId?: number) => {
    const target = noradId ?? selectedId ?? distant?.slug;
    const href = linkTo(window.location.href, target, undefined, "story");
    window.history.pushState({ story: true }, "", href);
    setReading(true);
  };

  const closeStory = () => {
    // Opened from a link, there's nothing of ours to go back to.
    const state = window.history.state as { story?: boolean } | null;
    if (state?.story) window.history.back();
    else setReading(false);
  };

  const lookUp = () => {
    setSelected(undefined);
    setCraft(undefined);
    setGroup(undefined);
    setOver(true);
  };

  const goToRegion = (next: Region, chosen?: number) => {
    setOver(false);
    setSelected(undefined);
    setCraft(chosen);
    setRegion(next);
    scene?.flyToRegion(next);
  };

  const goToCraft = (id: number) => {
    setOver(false);
    setSite(undefined);
    const place = craftById(id)!.region;
    // One high round Earth is in view from either side.
    if (place === "earth") return goToRegion(region, id);
    if (place !== "moon") return goToRegion(place, id);
    setSelected(undefined);
    setCraft(id);
    scene?.visitMoon(id);
  };

  /** Goes to the Moon, if the view isn't there, and turns to look down on one of its landing sites. */
  const goToSite = (slug: string) => {
    if (craft !== MOON || !atMoon) goToCraft(MOON);
    setSite(slug);
    scene?.faceSite(slug);
  };

  /** Loads the catalogue now, for a link that needs it, rather than once something asks. */
  const catalogNow = () => {
    catalogRequested.current = true;
    return loadCatalog(import.meta.env.BASE_URL).then(
      (file) => {
        const read = readWithShapes(file);
        setCatalog(read);
        return read;
      },
      (error: unknown) => {
        console.error(error);
        catalogRequested.current = false;
        setCatalog("failed");
        return undefined;
      },
    );
  };

  /** Shows one of a fleet from a link, up close if asked. Any one will do: they're built alike. */
  const showOneOf = (fleet: string) => {
    catalogNow()
      .then((read) => {
        if (!read || !info) return;
        const members = [...read]
          .filter(([noradId, entry]) => {
            return fleetOf(entry)?.slug === fleet && info.find(noradId) !== undefined;
          })
          .map(([noradId]) => noradId);
        const noradId = members[Math.floor(Math.random() * members.length)];
        if (noradId === undefined) return;
        const satellite = info.find(noradId)!;
        goTo(satellite);
        if (linkedClose) return scene?.approachSatellite(satellite, noradId);
      })
      .catch((error: unknown) => console.error(error));
  };

  const onDone = () => {
    markVisited();
    setLoading(false);
    const linked = linkedId === undefined ? undefined : info?.find(linkedId);
    if (linked !== undefined) {
      goTo(linked);
      setReading(linkedStory);
      // Without the model, the view stays on the whole Earth.
      if (linkedClose && linkedId! in models) {
        scene?.approachSatellite(linked, linkedId!).catch((error: unknown) => console.error(error));
      } else if (linkedClose) {
        // Its shape may come from the catalogue, as a Starlink's does.
        catalogNow()
          .then(() => {
            if (linkedId! in models) return scene?.approachSatellite(linked, linkedId!);
          })
          .catch((error: unknown) => console.error(error));
      }
    } else if (info) setMissing(linkedId);
    if (linkedOver) lookUp();
    if (linkedFleet !== undefined) showOneOf(linkedFleet);
    const linkedCraft = crafts.find(({ slug }) => slug === linkedSlug);
    if (!linkedCraft || !landmarks) return;
    if (linkedSite) return goToSite(linkedSite);
    goToCraft(linkedCraft.id);
    setReading(linkedStory);
    if (!linkedClose || !linkedCraft.model) return;
    // Without the model, the view stays on everything around it.
    scene?.approach(linkedCraft.id).catch((error: unknown) => console.error(error));
  };

  const steps = [
    fontReady,
    scene !== undefined,
    earth !== undefined,
    satellites !== undefined,
    craftReady,
  ];
  const iss = info?.find(ISS);
  const hubble = info?.find(HUBBLE);
  const distant = craft === undefined ? undefined : craftById(craft);
  const shownSite = craft === MOON ? siteBySlug(site) : undefined;
  /** At the Moon, or on the way there. */
  const moonward = atMoon || distant?.region === "moon";
  const selectedName = selected === undefined ? undefined : info?.details(selected).name;
  const loaded = steps.filter(Boolean).length / steps.length;

  return (
    <>
      <main>
        <h1 className="visually-hidden">Apogee</h1>
        {/* Hidden until the scene is drawn, so the loader can show its stand-in Earth. */}
        <canvas
          ref={canvasRef}
          className="scene"
          data-ready={scene ? true : undefined}
          aria-label="Earth and its satellites. Arrow keys turn the view, plus and minus zoom."
          role="application"
          tabIndex={0}
        />
        {scene && selected !== undefined && selectedName && (
          <Marker
            key={`selected-${selected}`}
            scene={scene}
            satellite={selected}
            name={selectedName}
            selected
          />
        )}
        {scene && hovered !== undefined && hovered !== selected && info && (
          <Marker
            key={hovered}
            scene={scene}
            satellite={hovered}
            name={info.details(hovered).name}
          />
        )}
        {scene && info && isLookingUp && station !== undefined && (
          <Marker
            key={`station-${station}`}
            scene={scene}
            satellite={station}
            name={info.details(station).name}
            selected
          />
        )}
        {scene && isLookingUp && placeState.place && (
          <PlaceMark scene={scene} place={placeState.place} />
        )}
        {scene && landmarks && !loading && (
          <Landmarks
            scene={scene}
            landmarks={landmarks}
            selected={craft}
            onChoose={goToCraft}
            site={shownSite?.slug}
            onSite={goToSite}
          />
        )}
        {scene && close && craft === WEBB && moment?.now?.target && (
          <TargetMark scene={scene} name={kindOf(moment.now)} />
        )}
        <p className="visually-hidden" role="status">
          {selectedName && `${selectedName} selected`}
          {distant && `${distant.fullName} selected`}
        </p>
      </main>
      {loading && (
        <Loader
          loaded={loaded}
          scene={scene}
          fontReady={fontReady}
          trouble={failed ? "failed" : slow && loaded < 1 ? "slow" : undefined}
          pace={pace}
          onDone={onDone}
        />
      )}
      {!loading && info && (
        <>
          <Search
            satellites={info}
            catalog={catalog === "failed" ? undefined : catalog}
            onChoose={goTo}
            onCraft={landmarks && goToCraft}
            onGroup={(next) => {
              // Otherwise the view would stay on the satellite.
              setSelected(undefined);
              setCraft(undefined);
              setOver(false);
              setGroup(next);
            }}
            onOpen={() => setSearched((times) => times + 1)}
          />
          {welcoming && (
            <Welcome
              total={info.count}
              hidden={selected !== undefined || distant !== undefined || isLookingUp}
              onStation={iss === undefined ? undefined : () => goTo(iss)}
              onFly={
                iss === undefined || !scene
                  ? undefined
                  : () => {
                      goTo(iss);
                      scene
                        .approachSatellite(iss, ISS)
                        .catch((error: unknown) => console.error(error));
                    }
              }
              onWebb={landmarks && (() => goToCraft(WEBB))}
              onStory={
                hubble === undefined
                  ? undefined
                  : () => {
                      goTo(hubble);
                      openStory(HUBBLE);
                    }
              }
              onClose={() => setWelcoming(false)}
            />
          )}
          {scene && selected !== undefined && (
            <InfoPanel
              key={selected}
              scene={scene}
              clock={clock}
              satellites={info}
              selected={selected}
              catalog={catalog}
              expanded={expanded}
              close={close}
              onExpand={setExpanded}
              onSwitch={setSelected}
              onStory={() => openStory()}
              onClose={() => setSelected(undefined)}
            />
          )}
          {scene && isLookingUp && (
            <OverPanel
              scene={scene}
              clock={clock}
              satellites={info}
              state={placeState}
              expanded={expanded}
              onExpand={setExpanded}
              onChoose={goTo}
              onStation={setStation}
              onClose={() => setOver(false)}
            />
          )}
          {scene && distant && shownSite && (
            <SitePanel
              key={shownSite.slug}
              scene={scene}
              clock={clock}
              site={shownSite}
              expanded={expanded}
              onExpand={setExpanded}
              onBack={() => {
                setSite(undefined);
                scene.faceSite(undefined);
              }}
              onClose={() => setCraft(undefined)}
            />
          )}
          {scene && distant && !shownSite && (
            <CraftPanel
              key={distant.id}
              scene={scene}
              clock={clock}
              craft={distant}
              expanded={expanded}
              close={close}
              schedule={schedule}
              moment={moment}
              onExpand={setExpanded}
              onStory={() => openStory()}
              onClose={() => setCraft(undefined)}
              onSite={goToSite}
            />
          )}
          <ViewControls
            total={info.count}
            groupCounts={catalog === "failed" ? catalog : grouping?.counts}
            group={group}
            onGroup={(next) => {
              setCraft(undefined);
              setOver(false);
              setGroup(next);
            }}
            onOpen={() => setFilterOpened((times) => times + 1)}
            orbitCounts={filter?.orbitCounts ?? info.orbitCounts}
            colored={colored}
            onColor={() => setColored(!colored)}
          >
            <Guide
              satellites={info}
              onChoose={goTo}
              onCraft={landmarks && goToCraft}
              onTour={() => setWelcoming(true)}
            />
          </ViewControls>
          <TimeControls
            clock={clock}
            onJump={() => {
              // It's somewhere else by then, often behind Earth.
              if (selected !== undefined) scene?.flyTo(selected);
              else if (isLookingUp && placeState.place) scene?.flyToPlace(placeState.place);
            }}
          />
          {scene && (
            <div
              className={
                selectedName || distant || isLookingUp ? "deep-space with-panel" : "deep-space"
              }
              role="group"
              aria-label="Where to look"
            >
              {deep ? (
                <>
                  <button type="button" aria-pressed={moonward} onClick={() => goToCraft(MOON)}>
                    Moon
                  </button>
                  {(["l1", "l2"] as const).map((place) => (
                    <button
                      key={place}
                      type="button"
                      aria-pressed={!moonward && region === place}
                      onClick={() => goToRegion(place)}
                    >
                      {regions[place].name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setCraft(undefined);
                      scene.fitOrbits(1);
                    }}
                  >
                    Back to Earth
                  </button>
                </>
              ) : (
                <>
                  {!isLookingUp && (
                    <button type="button" className="over-me" onClick={lookUp}>
                      Over me
                    </button>
                  )}
                  {landmarks && (
                    <button type="button" className="go-deep" onClick={() => goToRegion(region)}>
                      Deep space
                    </button>
                  )}
                  <a className="button go-hangar" href={`${import.meta.env.BASE_URL}hangar`}>
                    Hangar
                  </a>
                </>
              )}
            </div>
          )}
          {scene && (
            <Caption
              isInShadow={scene.isInShadow}
              satellites={info}
              shown={filter?.count}
              over={isLookingUp && placeState.place !== undefined}
              selected={selected !== undefined}
              noradId={selectedId}
              aimed={selected !== undefined && info.details(selected).noradId in AIMED}
              region={!deep ? undefined : atMoon ? "moon" : region}
              close={close}
              craft={craft}
            />
          )}
        </>
      )}
      {scene && story && selected !== undefined && (
        <StoryPage
          key={selectedId}
          story={story}
          clock={clock}
          id={selectedId}
          measure={() => scene.measure(selected)}
          onApproach={() => {
            closeStory();
            // Without a model there's nothing to fly alongside, so the globe shows its orbit instead.
            if (!(selectedId! in models)) return;
            scene
              .approachSatellite(selected, selectedId!)
              .catch((error: unknown) => console.error(error));
          }}
          onClose={closeStory}
        />
      )}
      {scene && story && distant && (
        <StoryPage
          key={distant.id}
          story={story}
          clock={clock}
          measure={() => undefined}
          distance={() => scene.craftDistance(distant.id)}
          moment={moment}
          onApproach={() => {
            closeStory();
            scene.approach(distant.id).catch((error: unknown) => console.error(error));
          }}
          onClose={closeStory}
        />
      )}
      {!loading && tooFar && missing === undefined && (
        <p className="notice" role="alert">
          That link’s date is too far away to predict, so this is now.
        </p>
      )}
      {!loading && missing !== undefined && selected === undefined && (
        <p className="notice" role="alert">
          Satellite {missing} isn’t on the active list. It may have stopped working, come down or
          have no public orbit.
        </p>
      )}
      {!loading && (satellites === "failed" || earth === "failed") && (
        <p className="notice" role="alert">
          {satellites === "failed" ? "The satellites" : "The map of Earth"} couldn’t load. Refresh
          the page to try again.
        </p>
      )}
      {!loading && satellites !== "failed" && earth === "late" && (
        <p className="notice" role="status">
          The map of Earth is still loading.
        </p>
      )}
    </>
  );
}
