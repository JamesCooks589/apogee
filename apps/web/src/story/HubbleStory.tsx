import { useState } from "react";
import { kindOf, nameOf } from "../deepspace/schedule";
import { loadHubbleSchedule } from "../satellites/loadData";
import type { Clock } from "../scene/clock";
import { useMoment, useSchedule } from "../ScheduleNow";
import { ShareButton } from "../ShareButton";
import { BeforeAfter } from "./BeforeAfter";
import { DeepFieldZoom } from "./DeepFieldZoom";
import { pictures } from "./hubblePictures";
import { SinceOpened } from "./SinceOpened";
import { Timeline, type Moment } from "./Timeline";
import { ReadMore, Source } from "./Sources";
import { Figure, PictureCredits, Row, RowFigure, StoryImage } from "./StoryPicture";
import type { StoryProps } from "./stories";

const moments: Moment[] = [
  { to: "idea", when: "1946", what: "The idea" },
  { to: "money", when: "1974", what: "No money" },
  { to: "launch", when: "1990", what: "Launch" },
  { to: "repair", when: "1993", what: "The repair" },
  { to: "pillars", when: "1995", what: "The Pillars" },
  { to: "christmas", when: "1999", what: "Christmas visit" },
  { to: "last-visit", when: "2009", what: "The last visit" },
  { to: "today", when: "Now", what: "Still working" },
];

/** What it's looking at, when that's known. */
function LookingAt({ clock }: { clock: Clock }) {
  const moment = useMoment(useSchedule(loadHubbleSchedule, true), clock);
  const visit = moment?.now;
  if (!visit?.target) return null;
  return (
    <div className="looking-at">
      <p>{clock.isLive() ? "On its schedule right now" : "On its schedule at the time shown"}</p>
      <p className="kind">{kindOf(visit)}</p>
      <p>
        {nameOf(visit.target)}
        {visit.constellation && `, in ${visit.constellation}`}
      </p>
    </div>
  );
}

export function HubbleStory({ clock, measure, onApproach }: StoryProps) {
  const [height] = useState(() => measure()?.height);
  return (
    <article>
      <header className="story-top">
        <StoryImage
          first
          picture={pictures.closeup}
          alt="Hubble against black space: a silver tube with its lid open and two solar panels."
          sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
        />
        <div>
          <h1>Hubble</h1>
          <p>
            It reached space with a flawed mirror, and its pictures came out blurred. Then
            astronauts went up and fixed it.
          </p>
        </div>
      </header>

      <Timeline label="Timeline of Hubble" moments={moments} />

      <dl className="story-facts">
        <div>
          <dt>In space since</dt>
          <dd>April 1990</dd>
        </div>
        <div>
          <dt>Mirror</dt>
          <dd>2.4 m across</dd>
        </div>
        <div>
          <dt>Observations</dt>
          <dd>Over 1.7 million</dd>
        </div>
        <div>
          <dt>Visits by astronauts</dt>
          <dd>Five</dd>
        </div>
      </dl>

      <section>
        <h2 id="idea">Why put a telescope in space?</h2>
        <p>
          Stars twinkle because their light has to cross kilometres of moving air to reach us. It’s
          lovely to look at, but it smears the fine detail that astronomers want. The air also
          blocks most ultraviolet light, and no telescope on the ground can get that back.
        </p>
        <p>
          In 1946 the astronomer Lyman Spitzer set out the case for a telescope above all that. The
          first satellite was still eleven years away. He spent much of his career arguing for it.
        </p>
        <Figure
          className="aside"
          picture={pictures.roman}
          alt="Nancy Grace Roman, smiling, beside a model of a space telescope."
          sizes="(max-width: 700px) 100vw, 340px"
        >
          Nancy Grace Roman in 1966, with an early model of what became Hubble.
        </Figure>
        <p>
          The person who got it going was Nancy Grace Roman, NASA’s first chief of astronomy. She
          gave talks about it before it was even a project, then brought astronomers together to
          decide what it should do.
        </p>
        <p id="money">
          The money was harder. In 1974 a committee in Congress refused to pay for it. Astronomers
          wrote letters and visited politicians until the answer changed, but to save money and
          weight the mirror had to shrink from 3 metres to 2.4.
        </p>
        <p>
          Roman is remembered as the Mother of Hubble. NASA’s newest space telescope, launched in
          August 2026, is named after her.{" "}
        </p>
        <ReadMore>
          <Source
            of="NASA"
            at="https://science.nasa.gov/mission/hubble/overview/the-history-of-hubble/"
          >
            The history of Hubble
          </Source>
          <Source of="NASA" at="https://science.nasa.gov/people/nancy-roman/">
            Nancy Grace Roman
          </Source>
          <Source
            of="BBC Sky at Night"
            at="https://www.skyatnightmagazine.com/space-missions/how-did-hubble-space-telescope-come-about"
          >
            How did Hubble come about?
          </Source>
          <Source
            of="NASA"
            at="https://science.nasa.gov/blogs/roman/2026/08/30/nasas-roman-space-telescope-launches/"
          >
            Roman launches
          </Source>
        </ReadMore>
      </section>

      <Figure
        className="wide"
        picture={pictures.mirror}
        alt="A man in a white shirt leans over a huge glass disc under a grinding machine."
        sizes="(max-width: 1000px) 100vw, 1000px"
      >
        Hubble’s main mirror being ground to shape.
      </Figure>

      <section>
        <h2 id="launch">Launch day</h2>
        <p>
          Hubble was due to launch in 1986, but the Challenger disaster that January grounded the
          Space Shuttles. It waited four more years. On 24 April 1990 it finally went up, folded
          inside the Space Shuttle Discovery with a crew of five.
        </p>
      </section>

      <Row>
        <RowFigure
          of={3}
          picture={pictures.pad}
          alt="The Space Shuttle rising from its launch pad on two columns of fire."
        >
          Discovery leaves the pad with Hubble on board.
        </RowFigure>
        <RowFigure
          of={3}
          picture={pictures.climb}
          alt="The shuttle high in a blue sky, on top of a tall pillar of smoke."
        >
          It was 8:33 in the morning in Florida.
        </RowFigure>
        <RowFigure
          of={3}
          picture={pictures.control}
          alt="A dim control room with tall windows, and the shuttle climbing in the distance."
        >
          The launch team watching it go, through the windows of the control room.
        </RowFigure>
      </Row>

      <section>
        <p>
          The next day the crew lifted Hubble out with the shuttle’s robot arm, and one of its solar
          panels jammed as it unrolled. Bruce McCandless and Kathryn Sullivan put on their
          spacesuits and waited in the airlock, ready to go out and wind it open by hand. Then, on
          the third try, it came free.
        </p>
        <ReadMore>
          <Source of="NASA" at="https://www.nasa.gov/mission/sts-31/">
            STS-31
          </Source>
          <Source
            of="NASA"
            at="https://www.nasa.gov/history/30-years-ago-hubble-launched-to-unlock-the-secrets-of-the-universe/"
          >
            30 years ago: Hubble launched
          </Source>
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/STS-31">
            STS-31
          </Source>
        </ReadMore>
      </section>

      <Figure
        className="full"
        picture={pictures.release}
        alt="Hubble held above the Space Shuttle by its robot arm, with gold solar panels open and the Sun glinting below."
        sizes="100vw"
      >
        Discovery’s robot arm lets go of Hubble in April 1990.
      </Figure>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.crew}
          alt="Three astronauts among the shuttle’s controls, looking up through a window in the roof."
        >
          Loren Shriver, Steven Hawley and Bruce McCandless watching Hubble through the window above
          them.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.adrift}
          alt="Hubble, small and dark, over brown mountains and a white salt flat, with the end of the robot arm beside it."
        >
          On its own at last, drifting away from the arm above the Andes.
        </RowFigure>
      </Row>

      <section>
        <h2>A very precise mistake</h2>
        <p>
          Within weeks it was clear that something was wrong. Every star had a fuzzy halo, and
          nobody could focus it away. The edge of the mirror was too flat by about 2 micrometres.
          That’s a fiftieth of the width of a hair, but far too much for a telescope.
        </p>
        <p>
          A device used to test the mirror had been put together with one lens 1.3 millimetres out
          of place. The mirror had been polished beautifully, to the wrong shape. Hubble became a
          joke on late-night television.{" "}
        </p>
        <ReadMore>
          <Source
            of="NASA"
            at="https://science.nasa.gov/mission/hubble/observatory/design/optics/hubbles-mirror-flaw/"
          >
            Hubble’s mirror flaw
          </Source>
          <Source of="NASA" at="https://science.nasa.gov/mission/hubble/observatory/design/optics/">
            Hubble’s optics
          </Source>
          <Source
            of="CBS News"
            at="https://www.cbsnews.com/news/an-ingenius-fix-for-hubbles-famously-flawed-vision/"
          >
            How NASA fixed Hubble’s vision
          </Source>
          <Source
            of="American Physical Society"
            at="https://www.aps.org/apsnews/2022/04/launch-hubble-space-telescope"
          >
            Launch of the Hubble Space Telescope
          </Source>
        </ReadMore>
      </section>

      <section>
        <h2 id="repair">Glasses for a telescope</h2>
        <p>
          The mirror couldn’t be swapped in space. But because the mistake was so exact, it could be
          cancelled out, the way glasses do for an eye.
        </p>
        <p>
          In December 1993 seven astronauts flew up on Endeavour. Over five spacewalks they fitted a
          new camera with the correction built in, and a box of small mirrors called COSTAR that
          corrected the light for everything else.
        </p>
      </section>

      <BeforeAfter
        before={pictures.blurred}
        after={pictures.sharp}
        beforeAlt="The middle of a spiral galaxy, so blurred that its stars run together."
        afterAlt="The same galaxy after the repair, with crisp arms full of separate stars."
        label="Show more of the picture from before the repair"
      >
        The middle of the galaxy M100, before the repair on the left and after it on the right. Drag
        the line to compare.
      </BeforeAfter>

      <section>
        <p>
          It worked. Every instrument fitted since has had its own correction, so COSTAR was brought
          home in 2009. It’s now in the National Air and Space Museum in Washington.{" "}
        </p>
        <ReadMore>
          <Source
            of="NASA"
            at="https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/servicing-mission-1/"
          >
            Servicing Mission 1
          </Source>
          <Source of="NASA" at="https://www.nasa.gov/mission/sts-61/">
            STS-61
          </Source>
          <Source
            of="NASA"
            at="https://www.jpl.nasa.gov/news/nasa-provides-venerable-hubble-hardware-to-smithsonian/"
          >
            Hubble hardware goes to the Smithsonian
          </Source>
        </ReadMore>
      </section>

      <section>
        <h2 id="pillars">The Pillars of Creation</h2>
        <p>
          These are three towers of cold gas and dust in the Eagle Nebula, about 6,500 light-years
          away. The tallest is about as long as the distance from the Sun to the next star. New
          stars are forming inside, while the glare of bigger ones out of shot slowly wears the
          towers away.
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures["pillars-1995"]}
          alt="Three dark pillars of gas against green, with a stepped black corner at the top right."
        >
          1995. The corner is missing because one of the camera’s four sensors was zoomed in further
          than the others.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.pillars}
          alt="The same pillars, wider and sharper, glowing at the edges against blue."
        >
          2014, with a newer camera that astronauts had fitted in 2009.
        </RowFigure>
      </Row>

      <section>
        <p>
          The first picture ended up on T-shirts, in films and on a postage stamp. Its colours are a
          kind of map. Hubble’s cameras only see in black and white, so it takes several pictures
          through different filters, and each gets a colour on the ground. Here green is hydrogen,
          red is sulphur and blue is oxygen.{" "}
        </p>
        <ReadMore>
          <Source
            of="NASA"
            at="https://science.nasa.gov/missions/hubble/hubble-goes-high-def-to-revisit-the-iconic-pillars-of-creation/"
          >
            Hubble revisits the Pillars
          </Source>
          <Source
            of="PhotographyTalk"
            at="https://www.photographytalk.com/pillars-of-creation-hubble-1995-photo"
          >
            How the 1995 photo was made
          </Source>
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/Pillars_of_Creation">
            Pillars of Creation
          </Source>
        </ReadMore>
      </section>

      <section>
        <h2>Ten days looking at nothing</h2>
        <p>
          In December 1995 Robert Williams, who ran the institute in charge of Hubble’s observing,
          pointed it at an empty patch of sky near the Plough and left it there for ten days. The
          patch was the size of a pinhead held at arm’s length. Some leading astronomers had doubted
          that Hubble would see much in a place like that.
        </p>
      </section>

      <DeepFieldZoom />

      <section>
        <p>
          The picture held about 3,000 galaxies. Hubble has looked longer and deeper since, and this
          is the view it had built up by 2014 of a different empty patch, with about 10,000 of them.
        </p>
      </section>

      <Figure
        className="full"
        picture={pictures.deep}
        alt="Black sky crowded with thousands of small galaxies: spirals, ovals and specks in every colour."
        sizes="100vw"
      >
        The Hubble Ultra Deep Field. Almost every speck is a whole galaxy. Light from the farthest
        set out a few hundred million years after the Big Bang.{" "}
      </Figure>
      <section>
        <ReadMore>
          <Source
            of="NASA"
            at="https://science.nasa.gov/mission/hubble/science/universe-uncovered/hubble-deep-fields/"
          >
            Hubble’s deep fields
          </Source>
          <Source of="ESA" at="https://esahubble.org/science/deep_fields/">
            The Hubble Deep Fields
          </Source>
          <Source of="ESA" at="https://esahubble.org/images/opo9601c1/">
            The picture in the zoom
          </Source>
          <Source
            of="NASA"
            at="https://science.nasa.gov/asset/hubble/hubble-ultra-deep-field-2014/"
          >
            Ultra Deep Field 2014
          </Source>
        </ReadMore>
      </section>

      <section>
        <h2>Five visits</h2>
        <p>
          Hubble was built to be looked after in space, from parts that could be taken out and
          swapped.
        </p>
        <ol className="visits">
          <li>
            <h3>1993</h3>
            <p>
              The repair, along with new solar panels.{" "}
              <Source
                of="NASA"
                at="https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/servicing-mission-1/"
              />
            </p>
          </li>
          <li>
            <h3>1997</h3>
            <p>
              Two new instruments. One let Hubble see infrared light for the first time.{" "}
              <Source
                of="NASA"
                at="https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/servicing-mission-2/"
              />
            </p>
          </li>
          <li id="christmas">
            <h3>1999</h3>
            <p>
              The gyroscopes that hold it steady kept failing. When the fourth of six stopped, just
              weeks before the visit, Hubble had to stop work too. The crew replaced all six, and
              let Hubble go again on Christmas Day.{" "}
              <Source
                of="NASA"
                at="https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/servicing-mission-3a/"
              />
            </p>
          </li>
          <li>
            <h3>2002</h3>
            <p>
              A much more powerful camera, and new solar panels.{" "}
              <Source
                of="NASA"
                at="https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/servicing-mission-3b/"
              />
            </p>
          </li>
          <li>
            <h3>2009</h3>
            <p>
              Two more instruments. The crew also opened up two broken ones and repaired them on the
              spot, which nobody had done in space before.{" "}
              <Source
                of="NASA"
                at="https://science.nasa.gov/mission/hubble/observatory/missions-to-hubble/servicing-mission-4/"
              />
            </p>
          </li>
        </ol>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.repair}
          alt="Two astronauts in white suits at work on the side of the telescope, one on the end of a robot arm."
        >
          Fitting the new optics in 1993.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.visit}
          alt="Hubble standing upright in the shuttle’s cargo bay, with bright blue sea and clouds behind it."
        >
          Steven Smith and John Grunsfeld replacing the gyroscopes in 1999. They’re the small
          figures near the bottom.
        </RowFigure>
      </Row>

      <section>
        <p id="last-visit">
          The last visit nearly didn’t happen. In 2003 the shuttle Columbia broke up on its way
          home, killing the seven people on board, and NASA decided another trip to Hubble was too
          dangerous. People objected, and thousands of schoolchildren wrote letters. In 2006 NASA
          changed its mind, and when the crew flew in 2009 a second shuttle stood ready on the
          launch pad in case they needed rescuing.{" "}
        </p>
        <ReadMore>
          <Source
            of="NASA"
            at="https://www.nasa.gov/history/15-years-ago-sts-125-the-final-hubble-servicing-mission/"
          >
            The final Hubble servicing mission
          </Source>
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/Hubble_Space_Telescope">
            Hubble Space Telescope
          </Source>
        </ReadMore>
      </section>

      <section>
        <h2>More of what it saw</h2>
      </section>

      <div className="gallery">
        <Figure
          className="reef"
          picture={pictures.reef}
          alt="A wide red cloud of gas beside a small, round blue one."
          sizes="min(100vw, 1400px)"
        >
          <strong>The Cosmic Reef</strong> Two clouds of gas in a small galaxy next to ours. The
          blue one was blown off by a single star, about 200,000 times brighter than the Sun. This
          was Hubble’s 30th birthday picture.{" "}
          <Source of="NASA" at="https://science.nasa.gov/asset/hubble/cosmic-reef/" />
        </Figure>
        <Row>
          <RowFigure
            of={3}
            picture={pictures.crab}
            alt="A tangle of orange and green threads around a blue glow."
          >
            <strong>The Crab Nebula</strong> What’s left of a star that Chinese and Japanese
            astronomers saw explode in the year 1054. It’s six light-years wide and still growing.{" "}
            <Source
              of="NASA"
              at="https://science.nasa.gov/asset/hubble/a-giant-hubble-mosaic-of-the-crab-nebula/"
            />
          </RowFigure>
          <RowFigure
            of={3}
            picture={pictures.butterfly}
            alt="Two glowing wings of gas spreading from a bright waist."
          >
            <strong>The Butterfly Nebula</strong> A dying star throwing off its outer layers. The
            wings are more than two light-years from tip to tip.{" "}
            <Source
              of="NASA"
              at="https://science.nasa.gov/asset/hubble/butterfly-emerges-from-stellar-demise-in-planetary-nebula-ngc-6302/"
            />
          </RowFigure>
          <RowFigure
            of={3}
            picture={pictures.echo}
            alt="A red star inside swirling rings of lit-up dust."
          >
            <strong>An echo of light</strong> In 2002 the red star flared up to 600,000 times the
            brightness of the Sun. Here the flash is still travelling outwards, lighting up dust as
            it goes.{" "}
            <Source of="NASA" at="https://science.nasa.gov/asset/hubble/v838-monocerotis/" />
          </RowFigure>
        </Row>
        <Row>
          <RowFigure
            of={2}
            picture={pictures.sombrero}
            alt="A glowing oval galaxy seen almost from the side, crossed by a thin dark band."
          >
            <strong>The Sombrero Galaxy</strong> We see it almost edge-on. The dark brim is dust,
            and there’s a massive black hole in the bright middle.{" "}
            <Source
              of="NASA"
              at="https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-104/"
            />
          </RowFigure>
          <RowFigure
            of={2}
            picture={pictures.orion}
            alt="A cave of pink and brown gas with a bright heart."
          >
            <strong>The Orion Nebula</strong> You can see this one yourself on a dark night, as a
            fuzzy spot just below Orion’s belt. There are more than 3,000 stars in this view.{" "}
            <Source of="ESA" at="https://esahubble.org/images/heic0601a/" />
          </RowFigure>
        </Row>
        <Row>
          <RowFigure
            of={2}
            picture={pictures.mystic}
            alt="Craggy peaks of gas and dust, with thin jets shooting from the highest."
          >
            <strong>Mystic Mountain</strong> A pillar three light-years tall in the Carina Nebula.
            The streaks from its peaks are jets fired by stars being born inside.{" "}
            <Source of="ESA" at="https://esahubble.org/images/heic1007a/" />
          </RowFigure>
          <RowFigure
            of={2}
            picture={pictures.whirlpool}
            alt="A spiral galaxy seen face-on, one arm reaching towards a smaller yellow galaxy."
          >
            <strong>The Whirlpool Galaxy</strong> A spiral 31 million light-years away, with a
            smaller galaxy passing behind it.{" "}
            <Source
              of="NASA"
              at="https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-51/"
            />
          </RowFigure>
        </Row>
      </div>

      <section>
        <h2>What it taught us</h2>
        <h3>How old everything is</h3>
        <p>
          Before Hubble, the best anyone could say was that the universe was between 10 and 20
          billion years old. Hubble helped bring that down to about 13.8 billion.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/mission/hubble/science/science-highlights/discovering-a-runaway-universe/"
          />
        </p>
        <h3>That it’s growing faster and faster</h3>
        <p>
          Gravity ought to be slowing the universe’s growth. In 1998 two teams watching distant
          exploding stars, with Hubble’s help, found that it’s speeding up. Their leaders shared a
          Nobel Prize. Whatever is behind it is called dark energy, and nobody knows what that is.{" "}
          <Source
            of="The Nobel Prize"
            at="https://www.nobelprize.org/uploads/2019/05/popular-physicsprize2011.pdf"
          />
        </p>
        <h3>What’s in the middle of galaxies</h3>
        <p>
          Hubble showed that almost every large galaxy has a giant black hole at its centre.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/mission/hubble/science/science-highlights/monster-black-holes-are-everywhere/"
          />
        </p>
        <h3>What the air is like on other worlds</h3>
        <p>
          In 2001 it picked up sodium in the air of a planet going round another star. Nobody had
          ever detected the air of such a distant world before.{" "}
          <Source
            of="NASA"
            at="https://astrobiology.nasa.gov/news/atmosphere-of-an-extrasolar-planet-detected-for-the-first-time/"
          />
        </p>
        <h3>What a comet can do</h3>
        <p>
          In July 1994, months after the repair, pieces of a comet called Shoemaker-Levy 9 crashed
          into Jupiter one after another. Hubble was ready, and watched the dark scars they left.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/missions/hubble/how-historic-jupiter-comet-impact-led-to-planetary-defense/"
          />
        </p>
        <Figure
          picture={pictures.jupiter}
          alt="The edge of Jupiter, with a line of dark smudges across its southern half."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          Jupiter in 1994. The dark spots are where the pieces hit.
        </Figure>
      </section>

      <section>
        <h2 id="today">Hubble today</h2>
        <p>
          More than 36 years on, it’s still working. Only two of its six gyroscopes still do, so
          since June 2024 it has steered with just one and kept the other as a backup.
        </p>
        <LookingAt clock={clock} />
        <p>
          {height === undefined ? "It’s " : `It’s about ${Math.round(height)} km up, and `}
          slowly sinking. The shuttles that used to lift it retired in 2011. Left alone, it would
          fall back to Earth in the 2030s. In October 2026 NASA asked companies how they would push
          it higher, so this story may have another visit in it yet.
        </p>
        <SinceOpened name="Hubble" clock={clock} measure={measure} />
        <div className="story-actions">
          <button type="button" onClick={onApproach}>
            Fly alongside it
          </button>
          <ShareButton name="The story of Hubble" target={20580} clock={clock} view="story" />{" "}
        </div>
        <ReadMore>
          <Source of="Space Telescope Science Institute" at="https://hst-docs.stsci.edu/hstos">
            Hubble’s status
          </Source>
          <Source
            of="NASA"
            at="https://science.nasa.gov/missions/hubble/nasa-to-change-how-it-points-hubble-space-telescope/"
          >
            Why it steers with one gyroscope
          </Source>
          <Source
            of="Slashdot, from Ars Technica"
            at="https://science.slashdot.org/story/26/10/31/1817218/nasa-seeks-proposals-for-reboosting-the-hubble-space-telescope"
          >
            The search for a way to push it higher
          </Source>
          <Source
            of="NASA"
            at="https://science.nasa.gov/mission/hubble/overview/hubble-by-the-numbers/"
          >
            Hubble by the numbers
          </Source>
        </ReadMore>
      </section>

      <footer>
        <p>Links open in a new tab. None of the organisations linked here endorses this project.</p>
        <PictureCredits pictures={pictures}>
          <li>
            <a href="https://esahubble.org/images/opo9601c1/">The Hubble Deep Field, 1995</a>: R.
            Williams (STScI), the Hubble Deep Field Team and NASA/ESA,{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Cut out and
            turned.
          </li>
          <li>
            <a href="https://skyserver.sdss.org/dr18/">The same spot from the ground</a>: Sloan
            Digital Sky Survey, CC BY. Colours softened.
          </li>
        </PictureCredits>
      </footer>
    </article>
  );
}
