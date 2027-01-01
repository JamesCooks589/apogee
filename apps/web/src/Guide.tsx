import { useEffect, useRef, useState } from "react";
import { nicknameOf, starters } from "./satellites/about";
import { WEBB } from "./deepspace/crafts";
import type { SatelliteInfo } from "./satellites/createSatellites";
import "./Guide.css";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

interface GuideProps {
  satellites: SatelliteInfo;
  onChoose: (satellite: number) => void;
  /** Undefined when there's no way to show spacecraft further out. */
  onCraft: ((craft: number) => void) | undefined;
  /** Shows the first-visit welcome again. */
  onTour: () => void;
}

/** A Help button that opens a short explanation of the page, and where its data comes from. */
export function Guide({ satellites, onChoose, onCraft, onTour }: GuideProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Help
      </button>
      {open && (
        <GuideDialog
          satellites={satellites}
          onChoose={onChoose}
          onCraft={onCraft}
          onTour={onTour}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function GuideDialog({
  satellites,
  onChoose,
  onCraft,
  onTour,
  onClose,
}: GuideProps & { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  // As a modal the browser keeps focus inside, closes it on Escape and puts focus back afterwards.
  useEffect(() => {
    // Not closed again on cleanup: removing it from the page does that. In development React runs
    // this twice, and the close in between would count as the visitor closing it.
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  // Closing it this way, rather than just removing it, puts focus back on the Help button.
  const close = () => ref.current?.close();

  const choose = (satellite: number) => {
    close();
    onChoose(satellite);
  };

  return (
    <dialog
      ref={ref}
      className="guide"
      aria-labelledby="guide-title"
      onClose={onClose}
      // Escape should close this, not deselect the satellite as well.
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        if (event.target === ref.current) close();
      }}
    >
      <div className="guide-page">
        <header>
          <h2 id="guide-title">How it works</h2>
          <button type="button" className="guide-close" aria-label="Close" onClick={close}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </header>

        <p className="tour">
          New here?{" "}
          <button
            type="button"
            onClick={() => {
              close();
              onTour();
            }}
          >
            Show the welcome again
          </button>
        </p>

        <h3>Find a satellite</h3>
        <p>
          Every dot is an active satellite, shown where it is right now. Click or tap one, or search
          for a name, an owner or a purpose. These are good places to start:
        </p>
        <ul className="starters">
          {starters.map((noradId) => {
            const satellite = satellites.find(noradId);
            return (
              satellite !== undefined && (
                <li key={noradId}>
                  <button type="button" onClick={() => choose(satellite)}>
                    {nicknameOf(noradId)}
                  </button>
                </li>
              )
            );
          })}
          {onCraft && (
            <li>
              <button
                type="button"
                onClick={() => {
                  close();
                  onCraft(WEBB);
                }}
              >
                Webb telescope
              </button>
            </li>
          )}
        </ul>

        <h3>Read the globe</h3>
        <ul className="symbols">
          <li>
            <svg viewBox="0 0 44 24" aria-hidden="true">
              <circle className="ring" cx="22" cy="12" r="8" />
              <circle className="dot-fill" cx="22" cy="12" r="4" />
            </svg>
            The satellite you picked
          </li>
          <li>
            <svg viewBox="0 0 44 24" aria-hidden="true">
              <circle className="ring behind-ring" cx="22" cy="12" r="8" />
            </svg>
            The same, when it’s behind Earth
          </li>
          <li>
            <svg viewBox="0 0 44 24" aria-hidden="true">
              <path className="ring" d="M2 18Q22 0 42 18" />
            </svg>
            Its orbit
          </li>
          <li>
            <svg viewBox="0 0 44 24" aria-hidden="true">
              <defs>
                <linearGradient id="guide-band">
                  <stop offset="0" stopColor="#e4e7e9" stopOpacity="0.8" />
                  <stop offset="1" stopColor="#e4e7e9" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path className="band" stroke="url(#guide-band)" d="M2 18Q22 4 42 18" />
            </svg>
            The ground it passes over next
          </li>
          <li>
            <span className="more-here" aria-hidden="true">
              +11
            </span>
            Others in the same place, such as ships docked to a station
          </li>
        </ul>

        <h3>Change the view</h3>
        <ul>
          <li>Drag to turn the globe. Scroll or pinch to zoom.</li>
          <li>
            Filter shows one kind of satellite, such as weather or navigation, or one fleet built to
            the same design, such as Starlink’s V2 Minis or OneWeb.
          </li>
          <li>
            Pick Hubble, Webb, Chandra, Landsat, Tiangong or the space station and press Read its
            story for its history and photos.
          </li>
          <li>
            Press Over me for what’s in the sky above you, and when you can next see a space station
            go over.
          </li>
          <li>
            Pick the space station, Hubble, Chandra, Landsat 8 or another with a 3D model and press
            See it up close to fly alongside, with the Earth turning below. Ships docked to the
            station come and go, so the model may not match who’s there now.
          </li>
          <li>
            Press Hangar to see every 3D model in one place, sorted by where each one is, and turn
            each one round. Tiangong, OneWeb and most Starlinks have basic shapes, built from
            published or reported sizes for illustration.
          </li>
          <li>
            Keep zooming out, or press Deep space, to see the Moon and the spacecraft beyond it.
            Each line shows the path taken to get there. Distances are to scale, but sizes aren’t.
          </li>
          <li>
            Pick Webb and keep zooming in, or press See it up close, to look round it at its real
            size. Its panel says what it’s scheduled to look at, and the orange line points there.
            Roman, SOHO, ACE, Wind and DSCOVR have models too, and so does TESS, which circles Earth
            almost as far out as the Moon. So do LRO and the two ARTEMIS probes, which you can
            follow round the Moon.
          </li>
          <li>
            Press Moon, once you’re zoomed out, for a closer look, the spacecraft orbiting it and
            every place anything has landed, from the Apollo crews to the robots of 2025. Pick a
            landing site, on the Moon or in its panel, to turn and look down on it.
          </li>
          <li>Colour by orbit shows how high each one flies.</li>
          <li>Press the date to jump up to 30 days either way, or speed time up beside it.</li>
        </ul>
        <p className="keys">
          On a keyboard, <kbd>/</kbd> starts a search, the arrow keys turn the globe, <kbd>+</kbd>{" "}
          and <kbd>−</kbd> zoom, and <kbd>Esc</kbd> closes things.
        </p>

        <h3>The words</h3>
        <dl>
          <dt>Apogee</dt>
          <dd>The highest point of an orbit, listed as “Highest” in a satellite’s details.</dd>
          <dt>Perigee</dt>
          <dd>The opposite: an orbit’s lowest point.</dd>
          <dt>L1 and L2</dt>
          <dd>
            Two spots 1.5 million km from Earth, one towards the Sun and one away from it.
            Spacecraft circling them keep pace with Earth as it goes round the Sun.
          </dd>
          <dt>Tilt</dt>
          <dd>
            How steeply an orbit crosses the equator. At 0° it follows the equator, and at 90° it
            passes over the poles.
          </dd>
          <dt>NORAD no.</dt>
          <dd>
            A satellite’s number in the US military’s catalogue, which everyone else uses too.
          </dd>
        </dl>

        <h3>Where it comes from</h3>
        <p>
          Orbits come from <a href="https://celestrak.org">CelesTrak</a> and refresh four times a
          day, most recently on {dateFormat.format(Date.parse(satellites.fetchedAt))}. Positions are
          worked out from those, so they’re estimates and not live tracking. The Moon and the
          spacecraft beyond it come from NASA’s{" "}
          <a href="https://ssd.jpl.nasa.gov/horizons/">JPL Horizons</a>. What Webb is looking at
          comes from its{" "}
          <a href="https://www.stsci.edu/jwst/science-execution/observing-schedules">
            weekly schedule
          </a>
          , which can change at short notice.
        </p>
        <p>
          Purposes, operators, makers and weights are from Jonathan McDowell’s{" "}
          <a href="https://planet4589.org/space/gcat">
            General Catalog of Artificial Space Objects
          </a>{" "}
          (CC BY 4.0), with some names shortened. The maps of Earth and the Moon and the models of
          the spacecraft are from NASA, which doesn’t endorse this project. The stars are from the
          Yale Bright Star Catalogue, and the towns from Natural Earth. Photos are credited where
          they’re shown, and most satellites link to their article on Wikipedia.
        </p>
        <p>
          Made by James Cooks. The code is on{" "}
          <a href="https://github.com/JamesCooks589/apogee">GitHub</a>.
        </p>
      </div>
    </dialog>
  );
}
