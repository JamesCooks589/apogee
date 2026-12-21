import { ShareButton } from "../ShareButton";
import { ChandraSinceOpened } from "./ChandraSinceOpened";
import { pairs, pictures } from "./chandraPictures";
import { ReadMore, Source } from "./Sources";
import type { StoryProps } from "./stories";
import { Figure, PictureCredits, Row, RowFigure, StoryImage } from "./StoryPicture";
import { Timeline, type Moment } from "./Timeline";
import { XraySwitch, type Sight } from "./XraySwitch";

const moments: Moment[] = [
  { to: "idea", when: "1976", what: "The idea" },
  { to: "cut", when: "1992", what: "Cut down" },
  { to: "name", when: "1998", what: "A name" },
  { to: "launch", when: "1999", what: "Launch" },
  { to: "first", when: "Aug", what: "First light" },
  { to: "sound", when: "2003", what: "The lowest note" },
  { to: "threat", when: "2025", what: "Nearly switched off" },
  { to: "today", when: "Now", what: "Out there" },
];

const CRAB = "https://chandra.harvard.edu/photo/2009/crab/";
const KEPLER = "https://chandra.harvard.edu/photo/2004/kepler/";
const M82 = "https://chandra.harvard.edu/photo/2006/m82/";

const sights: Sight[] = [
  {
    name: "The Crab Nebula",
    short: "Crab Nebula",
    ...pairs.crab,
    lightAlt: "A cloud of orange and white threads on black, shaped roughly like an egg.",
    xrayAlt: "A smaller blue glow in the middle of the same patch of sky, with rings and a jet.",
    eyes: (
      <>
        What’s left of a star that blew up, 6,500 light years away. People on Earth saw the
        explosion in 1054. <Source of="Chandra X-ray Center" at={CRAB} />
      </>
    ),
    chandra: (
      <>
        Only the middle shines in X-rays. That’s where the star’s crushed core, a spinning neutron
        star, flings out particles with as much energy as 100,000 Suns.{" "}
        <Source of="Chandra X-ray Center" at={CRAB} />
      </>
    ),
  },
  {
    name: "Kepler’s supernova",
    short: "Kepler’s supernova",
    ...pairs.kepler,
    lightAlt: "A field of stars with a few faint red wisps near one edge.",
    xrayAlt: "A glowing round blue bubble filling the same patch of sky.",
    eyes: (
      <>
        Another star that blew up, 13,000 light years away. Johannes Kepler was one of the people
        who watched it in October 1604, before there were telescopes. In ordinary light only a few
        wisps are left. <Source of="Chandra X-ray Center" at={KEPLER} />
      </>
    ),
    chandra: (
      <>
        In X-rays the whole bubble appears: gas heated to millions of degrees, 14 light years wide
        and still growing at 2,000 km a second. <Source of="Chandra X-ray Center" at={KEPLER} />
      </>
    ),
  },
  {
    name: "The galaxy M82",
    short: "M82",
    ...pairs.m82,
    lightAlt: "A galaxy seen edge on, like a white cigar, with red threads above and below it.",
    xrayAlt: "A blue haze billowing out of the middle of the galaxy, above and below it.",
    eyes: (
      <>
        A galaxy 12 million light years away, where new stars are forming about ten times faster
        than in ours. <Source of="Chandra X-ray Center" at={M82} />
      </>
    ),
    chandra: (
      <>
        X-rays show gas heated to millions of degrees, blasted out of the galaxy by stars exploding
        at its centre. <Source of="Chandra X-ray Center" at={M82} />
      </>
    ),
  },
];

/** Every picture in the switch, for the credits. */
const pairPictures = Object.fromEntries(
  Object.entries(pairs).flatMap(([name, { light, xray }]) => [
    [`${name}-light`, light],
    [`${name}-xray`, xray],
  ]),
);

export function ChandraStory({ clock, measure, onApproach }: StoryProps) {
  return (
    <article>
      <header className="story-top">
        <StoryImage
          first
          picture={pictures.release}
          alt="A long silver and gold spacecraft drifting against black space."
          focus="80% 40%"
          sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
        />
        <div>
          <h1>Chandra</h1>
          <p>
            The hottest, most violent places in the universe shine in X-rays, and X-rays can’t get
            through our air. So this telescope was sent a third of the way to the Moon to see them.
          </p>
        </div>
      </header>

      <Timeline label="Timeline of the Chandra X-ray Observatory" moments={moments} />

      <dl className="story-facts">
        <div>
          <dt>Length</dt>
          <dd>13.8 m</dd>
        </div>
        <div>
          <dt>Once round the Earth</dt>
          <dd>64 hours</dd>
        </div>
        <div>
          <dt>Gas it sees</dt>
          <dd>Millions of degrees</dd>
        </div>
        <div>
          <dt>Meant to last</dt>
          <dd>5 years</dd>
        </div>
      </dl>

      <section>
        <h2 id="idea">Light we can’t see</h2>
        <p>
          X-rays come from things heated to millions of degrees: the wreckage of exploded stars, and
          gas swirling into black holes. Our air soaks them up, which is lucky for us, but it means
          they can only be studied from space.
        </p>
        <p>
          From the 1960s Riccardo Giacconi helped build telescopes for X-rays, and found X-rays
          coming from far beyond the solar system. He later won a Nobel Prize for it.{" "}
          <Source
            of="The Nobel Prize"
            at="https://www.nobelprize.org/prizes/physics/2002/giacconi/facts/"
          />{" "}
          In 1976 he and Harvey Tananbaum asked NASA for a great X-ray telescope, and work on it
          began the next year.{" "}
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/Chandra_X-ray_Observatory" />
        </p>
      </section>

      <section>
        <h2>Mirrors like barrels</h2>
        <p>
          X-rays go straight into an ordinary mirror, the way a bullet goes into a wall. But just as
          a bullet glances off a wall it barely touches, X-rays glance off a mirror they meet almost
          edge on. So Chandra’s mirrors are shaped like barrels, one inside another, and the X-rays
          skim along their insides.{" "}
          <Source
            of="Chandra X-ray Center"
            at="https://chandra.harvard.edu/about/telescope_system.html"
          />
        </p>
        <p>
          They’re the smoothest mirrors ever made. If the Earth were as smooth, its highest mountain
          would be less than two metres tall. They were driven across the United States twice, in
          the same air-cushioned van, by the same husband and wife.{" "}
          <Source
            of="Chandra X-ray Center"
            at="https://chandra.harvard.edu/about/telescope_system.html"
          />
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.polishing}
          alt="A person working inside a huge turning glass cylinder in a factory."
        >
          Polishing the largest mirror. The glass turns while the tool moves back and forth.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.mirror}
          alt="Two people in white suits beside a wide glass ring held upright in a frame."
        >
          The finished mirror, at Kodak in New York, where all eight were fitted together.
        </RowFigure>
      </Row>

      <section>
        <h2 id="cut">Cut down</h2>
        <p>
          In 1992, to save money, NASA cut the number of mirrors from 12 to eight and the
          instruments from six to four. To make up for it, the telescope would go much higher, where
          Earth wouldn’t keep getting in the way.{" "}
          <Source
            of="Chandra X-ray Center"
            at="https://chandra.harvard.edu/about/axaf_mission.html"
          />
        </p>
        <p>
          Its orbit swings it out more than a third of the way to the Moon and back every 64 hours.
          Hubble could be visited by astronauts. Chandra would be far beyond their reach.
        </p>
        <Figure
          picture={pictures.bench}
          alt="People in white suits around a long silver tube lifted on a yellow frame."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          Putting the telescope together in California. The tube holds the mirrors 10 metres from
          the cameras they focus on.
        </Figure>
      </section>

      <section>
        <h2 id="name">A name</h2>
        <p>
          Until 1998 it was called the Advanced X-ray Astrophysics Facility. NASA held a contest to
          name it, and more than 6,000 people from 61 countries sent ideas.{" "}
          <Source
            of="Chandra X-ray Center"
            at="https://chandra.harvard.edu/press/98_releases/press_122198.html"
          />
        </p>
        <p>
          The winners were a student in Idaho, Tyrel Johnson, and a teacher in California, Jatila
          van der Veen. Both suggested Subrahmanyan Chandrasekhar, who moved from India to the
          United States in 1935 and won a Nobel Prize for working out how stars live and die.
          Everyone called him Chandra, which means “moon” or “luminous” in Sanskrit.
        </p>
        <blockquote>
          “Chandra probably thought longer and deeper about our universe than anyone since
          Einstein.”
          <cite>Martin Rees, Britain’s Astronomer Royal</cite>
        </blockquote>
      </section>

      <section>
        <h2 id="launch">Seven seconds</h2>
        <p>
          It went up on the shuttle Columbia, commanded by Eileen Collins, the first woman ever to
          command a shuttle. With the rocket that would push it higher, it was the heaviest thing a
          shuttle ever carried. <Source of="NASA" at="https://www.nasa.gov/mission/sts-93/" />{" "}
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/Chandra_X-ray_Observatory" />
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.crew}
          alt="Five astronauts in orange suits holding a model of the telescope."
        >
          The crew in 1998, with a model. Eileen Collins is on the left.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.bay}
          alt="The telescope wrapped in silver and gold, standing upright inside the shuttle."
        >
          Inside Columbia on the launch pad, waiting for the doors to close.
        </RowFigure>
      </Row>

      <section>
        <p>
          The first try, on 20 July 1999, was stopped seven seconds before lift-off, when a sensor
          showed too much hydrogen near the engines. Engineers in the control room cut the countdown
          less than half a second before the engines would have lit. The reading turned out to be
          wrong. Two days later the weather was bad.{" "}
          <Source of="NASA" at="https://www.nasa.gov/mission/sts-93/" />
        </p>
        <p>
          On 23 July, at 12:31 in the morning, it finally went. Five seconds after lift-off an
          electrical fault knocked out a computer on two of the three engines. Each had a spare, and
          they kept going. A leak in one engine also made them stop a moment early, but Columbia
          still reached its orbit.
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.night}
          alt="The shuttle lifting off at night in a blaze of light and billowing smoke."
        >
          Lift-off, lighting up the night in Florida.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.launch}
          alt="A close view of the shuttle and its boosters rising past the launch tower."
        >
          Clearing the tower.
        </RowFigure>
      </Row>

      <section>
        <p>
          Seven hours later the crew let Chandra go. Its own rocket fired twice to carry it out
          towards its high orbit, and its solar panels opened.{" "}
          <Source of="NASA" at="https://www.nasa.gov/mission/sts-93/" />
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.namibia}
          alt="The silver telescope standing up out of the shuttle, with a brown desert far below."
        >
          Over Namibia, just before it was let go.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.tilted}
          alt="The telescope lying in the open shuttle, with the curve of the Earth behind it."
        >
          Before it was tilted up to leave.
        </RowFigure>
      </Row>

      <section>
        <Figure
          picture={pictures.collins}
          alt="An astronaut in a green top smiling, with a checklist, at the controls of the shuttle."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          Eileen Collins at the controls on the day Chandra was let go.
        </Figure>
      </section>

      <section>
        <h2 id="first">First light</h2>
        <p>
          On 19 August 1999 Chandra took its first look, for an hour, at what’s left of an exploded
          star called Cassiopeia A, 11,000 light years away. Its shell of gas is about 10 light
          years across, at around 50 million degrees.{" "}
          <Source of="Chandra X-ray Center" at="https://chandra.harvard.edu/photo/1999/0237/" />
        </p>
        <p>
          The small bright point in the middle had never been seen before. It was the first glimpse
          of what the star left behind, probably a neutron star, made of the star’s crushed core.{" "}
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/Chandra_X-ray_Observatory" />
        </p>
        <Figure
          picture={pictures["first-light"]}
          alt="A ragged glowing ring of orange and red gas on black, with a tiny white dot in the middle."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          Chandra’s first picture.
        </Figure>
      </section>

      <section>
        <h2 id="eyes">Hidden in plain sight</h2>
        <p>
          Many things look quite ordinary until you see them in X-rays. Switch between what our eyes
          would see, through Hubble, and what Chandra sees in the same patch of sky.
        </p>
      </section>

      <XraySwitch sights={sights} />

      <section>
        <p className="aside-note">
          Our eyes can’t see X-rays at all, so they’re given colours in pictures like these.
        </p>
      </section>

      <section>
        <h2 id="sound">The lowest note</h2>
        <p>
          In 2003 Chandra spent 53 hours looking at the middle of the Perseus cluster, a crowd of
          galaxies 250 million light years away. Ripples in the hot gas there turned out to be sound
          waves, sent out by a giant black hole.
        </p>
        <p>
          The note is a B flat, 57 octaves below middle C. That’s more than a million billion times
          too deep for anyone to hear.{" "}
          <Source of="Chandra X-ray Center" at="https://chandra.harvard.edu/photo/2003/perseus/" />
        </p>
      </section>

      <Figure
        className="wide"
        picture={pictures.perseus}
        alt="Two square X-ray views side by side: a glowing cloud with a bright centre, and the same cloud processed to show rings around the centre."
        sizes="min(100vw, 1000px)"
      >
        The cluster as Chandra saw it, and again with its ripples brought out.
      </Figure>

      <section>
        <h2>Proof of something we can’t see</h2>
        <p>
          In 2006 Chandra looked at the Bullet Cluster, where two clusters of galaxies had crashed
          through each other. Their hot gas had been slowed by the crash. But most of their mass,
          found from the way it bends light, had carried on through, as if nothing had happened.
        </p>
        <p>
          Nearly all the matter there is something that doesn’t shine at all. It was the most direct
          evidence yet for dark matter.{" "}
          <Source of="Chandra X-ray Center" at="https://chandra.harvard.edu/photo/2006/1e0657/" />
        </p>
      </section>

      <section>
        <h2 id="threat">Nearly switched off</h2>
        <p>
          Chandra was meant to last five years. In 2001 NASA doubled that, because it was doing so
          well, and it never stopped.{" "}
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/Chandra_X-ray_Observatory" />
        </p>
        <p>
          In 2024 cuts to NASA’s budget put it in danger, and astronomers asked people to write to
          Congress. In May 2025 the White House proposed ending it altogether. In January 2026
          Congress passed a budget that keeps it going, with $63 million for the year.{" "}
          <Source
            of="The Planetary Society"
            at="https://www.planetary.org/articles/advocacy-success-fy2026-nasa-budget"
          />
        </p>
      </section>

      <section>
        <h2 id="today">Chandra today</h2>
        <p>
          It’s still working, more than 25 years after launch. Columbia, the shuttle that carried
          it, was lost on its way home in 2003, with its crew of seven.{" "}
          <Source of="NASA" at="https://www.nasa.gov/mission/sts-107/" />
        </p>
        <ChandraSinceOpened measure={measure} />
        <div className="story-actions">
          <button type="button" onClick={onApproach}>
            Fly alongside it
          </button>
          <ShareButton name="The story of Chandra" target={25867} clock={clock} view="story" />
        </div>
        <ReadMore>
          <Source of="Chandra X-ray Center" at="https://chandra.harvard.edu/about/">
            All about Chandra
          </Source>
          <Source of="Chandra X-ray Center" at="https://chandra.harvard.edu/photo/">
            Every picture it has taken
          </Source>
          <Source of="Save Chandra" at="https://www.savechandra.org/">
            The campaign to keep it going
          </Source>
        </ReadMore>
      </section>

      <footer>
        <p>Links open in a new tab. None of the organisations linked here endorses this project.</p>
        <PictureCredits pictures={{ ...pictures, ...pairPictures }} />
      </footer>
    </article>
  );
}
