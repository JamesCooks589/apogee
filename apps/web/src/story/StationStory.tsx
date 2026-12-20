import { useState } from "react";
import { ShareButton } from "../ShareButton";
import { SinceOpened } from "./SinceOpened";
import { ReadMore, Source } from "./Sources";
import { StationBuilder } from "./StationBuilder";
import { pictures } from "./stationPictures";
import type { StoryProps } from "./stories";
import { Figure, PictureCredits, Row, RowFigure, StoryImage } from "./StoryPicture";
import { Timeline, type Moment } from "./Timeline";

const moments: Moment[] = [
  { to: "order", when: "1984", what: "The order" },
  { to: "vote", when: "1993", what: "One vote" },
  { to: "launch", when: "1998", what: "First launches" },
  { to: "moving-in", when: "2000", what: "Moving in" },
  { to: "columbia", when: "2003", what: "The long wait" },
  { to: "tear", when: "2007", what: "The torn wing" },
  { to: "window", when: "2010", what: "The window" },
  { to: "flip", when: "2021", what: "Upside down" },
  { to: "today", when: "Now", what: "Still home" },
];

export function StationStory({ clock, measure, onApproach }: StoryProps) {
  const [height] = useState(() => measure()?.height);
  return (
    <article>
      <header className="story-top">
        <StoryImage
          first
          picture={pictures.docked}
          alt="The space station with a space shuttle docked to it, high above bright cloud and sea."
          sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
        />
        <div>
          <h1>The space station</h1>
          <p>
            It was too big to launch, so it was built in orbit, one piece at a time. Somebody has
            been home ever since 2000.
          </p>
        </div>
      </header>

      <Timeline label="Timeline of the space station" moments={moments} />

      <dl className="story-facts">
        <div>
          <dt>Lived in since</dt>
          <dd>November 2000</dd>
        </div>
        <div>
          <dt>From end to end</dt>
          <dd>109 m</dd>
        </div>
        <div>
          <dt>Weight on the ground</dt>
          <dd>About 420 tonnes</dd>
        </div>
        <div>
          <dt>Sunrises a day</dt>
          <dd>16</dd>
        </div>
      </dl>

      <section>
        <h2 id="order">“Within a decade”</h2>
        <p>
          In January 1984 President Ronald Reagan told NASA to build a space station that people
          would live on all the time, and to do it within ten years. He invited other countries to
          join in.{" "}
          <Source
            of="NASA"
            at="https://www.nasa.gov/history/40-years-ago-president-reagan-directs-nasa-to-build-a-space-station/"
          />
        </p>
        <p>
          Ten years later none of it had been launched. The plan had been redrawn again and again as
          the price went up, and it had picked up a name, Freedom, and plenty of people who wanted
          it gone.
        </p>
        <p id="vote">
          In June 1993 Congress voted on whether to cancel it. The station survived by a single
          vote, 216 to 215. The deciding one came from John Lewis, the civil rights leader.{" "}
          <Source
            of="SpacePolicyOnline"
            at="https://spacepolicyonline.com/news/rep-john-lewis-space-station-savior-passes-away/"
          />
        </p>
        <p>
          That December Russia was invited to join. Two countries that had spent decades racing each
          other in space would now build a house there together.
        </p>
        <ReadMore>
          <Source
            of="NASA"
            at="https://www.nasa.gov/history/40-years-ago-president-reagan-directs-nasa-to-build-a-space-station/"
          >
            How it began
          </Source>
          <Source
            of="American Institute of Physics"
            at="https://www.aip.org/fyi/1993/house-votes-against-ssc-and-space-stationits-not-over-until-its-over"
          >
            The vote, reported that week
          </Source>
          <Source
            of="American Institute of Physics"
            at="https://www.aip.org/fyi/1993/agreement-us-russian-space-cooperation-signed"
          >
            The agreement with Russia
          </Source>
        </ReadMore>
      </section>

      <section>
        <h2 id="launch">Two launches, two weeks apart</h2>
        <p>
          The first piece was Zarya, built in Moscow and paid for by the United States. A Proton
          rocket took it up from Kazakhstan on 20 November 1998.
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.factory}
          alt="Workers around the end of a large metal cylinder in a factory."
        >
          Zarya being put together in Russia.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.proton}
          alt="A tall white rocket rising from its pad in a cloud of orange smoke."
        >
          The first launch, on 20 November 1998.
        </RowFigure>
      </Row>

      <section>
        <p>
          Two weeks later the shuttle Endeavour followed with Unity, which has a doorway on each of
          its six sides. The two pieces had been built on opposite sides of the world and had never
          touched. On 6 December the crew caught Zarya with the shuttle’s robot arm and joined them
          together. <Source of="NASA" at="https://www.nasa.gov/mission/sts-88/" />
        </p>
      </section>

      <Figure
        className="wide"
        picture={pictures.endeavour}
        alt="A space shuttle lifting off at night, lighting up the smoke and the water in front of it."
        sizes="min(100vw, 1000px)"
      >
        Endeavour leaving Florida with Unity on board, on 4 December 1998.
      </Figure>
      <Figure
        className="wide"
        picture={pictures.joined}
        alt="Zarya with its solar panels spread, above the blue curve of the Earth."
        sizes="min(100vw, 1000px)"
      >
        Zarya and Unity about to meet, from inside Endeavour.
      </Figure>

      <section>
        <h2>Build it yourself</h2>
        <p>
          The large pieces took 42 flights: 37 by shuttle and five on Russian rockets. Here they are
          in the order they went up. Drag the station to turn it.{" "}
          <Source
            of="NASA"
            at="https://www.nasa.gov/international-space-station/space-station-facts-and-figures/"
          />
        </p>
      </section>

      <StationBuilder />

      <section>
        <p className="aside-note">
          Pieces are shown where they ended up, though a few started out somewhere else. Pirs, a
          Russian airlock that was taken away in 2021 to make room for Nauka, isn’t here. Nor are
          the visiting spacecraft. The solar wings look as they do now.
        </p>
        <ReadMore>
          <Source
            of="Wikipedia"
            at="https://en.wikipedia.org/wiki/Assembly_of_the_International_Space_Station"
          >
            Every piece and the flight it went up on
          </Source>
          <Source of="NASA" at="https://github.com/nasa/NASA-3D-Resources">
            The 3D model
          </Source>
        </ReadMore>
      </section>

      <section>
        <h2 id="moving-in">Moving in</h2>
        <p>
          On 2 November 2000 Bill Shepherd, Yuri Gidzenko and Sergei Krikalev floated in through the
          hatch. They stayed for more than four months. There has been somebody on board every day
          since, so anyone born after that has never known a day without people in space.{" "}
          <Source
            of="NASA"
            at="https://www.nasa.gov/image-article/november-2000-first-expedition-lived-space-station"
          />
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.boarding}
          alt="Three men in white spacesuits waving from the steps beside a rocket."
        >
          The first crew about to board their rocket, on 31 October 2000.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.fruit}
          alt="Three smiling men in blue inside the station, with oranges floating in front of them."
        >
          Fresh fruit a month later. From left: Gidzenko, Shepherd and Krikalev.
        </RowFigure>
      </Row>

      <section>
        <p>
          A month later they had visitors, who brought the first of the big solar wings. Each wing
          folds out of a box like a paper fan, to about the length of three buses.
        </p>
        <Figure
          picture={pictures.wings}
          alt="A huge golden solar wing stretching out into space, with clouds below."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          One of the first wings just after it opened, in December 2000.
        </Figure>
      </section>

      <section>
        <h2 id="columbia">The long wait</h2>
        <p>
          On 1 February 2003 the shuttle Columbia broke apart on its way home from a different
          mission, and all seven people on board died. The other shuttles stopped flying, and the
          station couldn’t be built without them.
        </p>
        <p>
          It was kept going by Russian spacecraft, with its crew cut from three people to two.
          Building only started again in September 2006, nearly four years after the last piece of
          the frame had gone up. <Source of="NASA" at="https://www.nasa.gov/mission/sts-115/" />
        </p>
        <ReadMore>
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/International_Space_Station">
            Crews of two
          </Source>
          <Source
            of="Space.com"
            at="https://www.space.com/2110-nasa-partners-set-space-station-construction-plan.html"
          >
            The plan for finishing it
          </Source>
        </ReadMore>
      </section>

      <section>
        <h2 id="tear">Mending a wing with cufflinks</h2>
        <p>
          In October 2007 a shuttle crew moved those first solar wings from the top of the station
          to the far end of the frame, and opened them out again. One snagged on a wire and tore in
          two places. The longer tear was about 80 cm.{" "}
          <Source
            of="ESA"
            at="https://www.esa.int/Our_Activities/Human_Spaceflight/Esperia/Fourth_spacewalk_to_repair_solar_array"
          />
        </p>
        <p>
          A spacewalk like this would normally take months to plan. They had a few days. While
          engineers on the ground worked out what to do, the crew made braces out of what they had
          on board. They called them cufflinks, because they held the two sides of the tear together
          the way cufflinks hold a sleeve.
        </p>
        <p>
          The damage was so far out that Scott Parazynski had to stand on the end of a boom, held by
          the robot arm, for a ride that took 45 minutes. The wing was still making electricity, so
          he couldn’t let himself touch it. He cut the wire, fitted five cufflinks, and watched as
          the wing opened all the way.{" "}
          <Source
            of="Space.com"
            at="https://www.space.com/4586-space-station-surgery-astronauts-mend-torn-solar-wing.html"
          />
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.reach}
          alt="An astronaut at the end of a long arm, reaching over the edge of a golden solar wing."
        >
          Parazynski on the end of the boom, on 3 November 2007.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.tear}
          alt="An astronaut in white working close to a damaged golden solar wing."
        >
          At the tear. The wing is about 33 metres long.
        </RowFigure>
      </Row>

      <section>
        <ReadMore>
          <Source
            of="Scientific American"
            at="https://www.scientificamerican.com/article/houston-weve-solved-the-problem/"
          >
            Houston, we’ve solved the problem
          </Source>
          <Source
            of="Gizmodo"
            at="https://gizmodo.com/history-of-spacewalks-nasa-space-station-1849036189/11"
          >
            The cufflinks, among other great spacewalks
          </Source>
        </ReadMore>
      </section>

      <section>
        <h2 id="window">The best window anywhere</h2>
        <p>
          Most of the station has little to look out of. Then in February 2010 the Cupola arrived: a
          small dome built by Europe, with six windows around the sides and a round one, 80 cm
          across, facing straight down. When it was fitted, that was the largest window ever flown
          in space.{" "}
          <Source
            of="ESA"
            at="https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/International_Space_Station/Cupola"
          />
        </p>
      </section>

      <Figure
        className="full"
        picture={pictures.cupola}
        alt="An astronaut in the dark, resting her head on her hand and looking down at the Earth through a ring of windows."
        sizes="100vw"
      >
        Tracy Caldwell Dyson in the Cupola in September 2010, near the end of her stay.
      </Figure>

      <section>
        <p>
          The station goes round the Earth about every 90 minutes, so the view goes from day to
          night and back 16 times a day. Crews have taken more than 3.5 million photos of it.{" "}
          <Source
            of="NASA"
            at="https://www.nasa.gov/international-space-station/space-station-facts-and-figures/"
          />
        </p>
        <Figure
          picture={pictures.aurora}
          alt="A bright green ribbon of light curling above dark clouds, seen from above."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          The southern lights, from above.
        </Figure>
      </section>

      <section>
        <h2>Yesterday’s coffee</h2>
        <p>
          Water is heavy and expensive to send up, so the station cleans what it has: sweat, the
          damp in people’s breath, and urine. In May 2009 the crew were told it was finally safe to
          drink, and raised their pouches.{" "}
          <Source
            of="Space.com"
            at="https://www.space.com/6733-astronauts-drink-recycled-urine-celebrate.html"
          />
        </p>
        <blockquote>
          “We’re going to be drinking yesterday’s coffee frequently up here, and happy to do it.”
          <cite>Mike Barratt, on the station</cite>
        </blockquote>
        <p>
          By 2023 the system was getting back 98% of the water, about what a crew would need on the
          long trip to Mars.{" "}
          <Source
            of="NASA"
            at="https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/"
          />
        </p>
        <Figure
          picture={pictures.water}
          alt="Three men floating in a laboratory, smiling and holding up drink pouches."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          The toast, in May 2009.
        </Figure>
      </section>

      <section>
        <h2 id="flip">The day it did a backflip</h2>
        <p>
          On 29 July 2021 a new Russian laboratory, Nauka, docked after a difficult week in orbit.
          About three hours later, with nobody asking them to, its thrusters fired. They began to
          push the whole station over.
        </p>
        <p>
          Zebulon Scoville was in charge in Houston, on what was meant to be his day off. He
          declared an emergency for the first time in seven years in the job. The station’s other
          engines pushed back, until Nauka’s finally stopped. By then it had turned one and a half
          times and was upside down, so it carried on with another half turn to get back.{" "}
          <Source
            of="The New York Times, in the NZ Herald"
            at="https://www.nzherald.co.nz/world/it-was-his-day-off-then-the-space-station-went-for-a-spin/QKTHVIIRP2BVI2R5YMPCP2HNAQ/"
          />
        </p>
        <p>
          The seven people on board were never in danger, and an hour after it started everything
          was back to normal.
        </p>
        <Figure
          picture={pictures.nauka}
          alt="A long white and brown module with two solar panels, docked to the station above the Earth."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          Nauka after it docked.
        </Figure>
        <ReadMore>
          <Source
            of="Space.com"
            at="https://www.space.com/nauka-module-thruster-fire-tilts-space-station"
          >
            The news that day
          </Source>
          <Source
            of="EarthSky"
            at="https://earthsky.org/space/nauka-module-mishap-that-sent-iss-tumbling-more-severe-than-reported/"
          >
            Why it was worse than first reported
          </Source>
        </ReadMore>
      </section>

      <Figure
        className="full"
        picture={pictures.today}
        alt="The whole station from below against black space, with its long frame and eight pairs of solar panels."
        sizes="100vw"
      >
        The station in November 2021, from a spacecraft flying around it.
      </Figure>

      <section>
        <h2 id="today">The station today</h2>
        <p>
          {height === undefined ? "Nearly" : `It’s about ${Math.round(height)} km up. Nearly`} 300
          people from 26 countries have been there.{" "}
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/International_Space_Station" /> A
          tunnel at the Russian end has been leaking a little air since 2019, and in June 2026 five
          of the crew waited in their spacecraft while the other two worked on it.{" "}
          <Source
            of="CBS News"
            at="https://www.cbsnews.com/news/space-station-crew-iss-safe-haven-leak-repair/"
          />
        </p>
        <p>
          It can’t stay up for ever, and it’s too big to be left to fall by itself. NASA has asked
          SpaceX to build a spacecraft that will push it down over an empty stretch of ocean. That
          was planned for around 2030. In December 2026 the House of Representatives voted to keep
          it going until 2032, though the Senate still has to agree.{" "}
          <Source
            of="Starlust"
            at="https://starlust.org/house-passes-nasa-authorization-act-2026-supporting-iss-extension/"
          />
        </p>
        <p>
          Until then you can see it for yourself. It’s one of the brightest things in the night sky,
          and “Over me” on the globe shows when it next passes over you.
        </p>
        <SinceOpened name="the station" clock={clock} measure={measure} />
        <div className="story-actions">
          <button type="button" onClick={onApproach}>
            Fly alongside it
          </button>
          <ShareButton
            name="The story of the space station"
            target={25544}
            clock={clock}
            view="story"
          />
        </div>
        <ReadMore>
          <Source
            of="NASA"
            at="https://www.nasa.gov/international-space-station/space-station-facts-and-figures/"
          >
            Facts and figures
          </Source>
          <Source
            of="NASA"
            at="https://www.nasa.gov/faqs-the-international-space-station-transition-plan/"
          >
            How it will come down, and why it can’t be saved
          </Source>
          <Source
            of="ScienceDaily, from NASA"
            at="https://www.sciencedaily.com/releases/2026/06/260608040006.htm"
          >
            The leak
          </Source>
        </ReadMore>
      </section>

      <footer>
        <p>Links open in a new tab. None of the organisations linked here endorses this project.</p>
        <PictureCredits pictures={pictures} />
      </footer>
    </article>
  );
}
