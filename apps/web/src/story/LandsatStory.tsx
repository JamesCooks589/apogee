import { ShareButton } from "../ShareButton";
import { LandsatYears } from "./LandsatYears";
import { pictures, vegas } from "./landsatPictures";
import { SinceOpened } from "./SinceOpened";
import { ReadMore, Source } from "./Sources";
import type { StoryProps } from "./stories";
import { Figure, PictureCredits, Row, RowFigure, StoryImage } from "./StoryPicture";
import { Timeline, type Moment } from "./Timeline";

const moments: Moment[] = [
  { to: "idea", when: "1966", what: "An idea" },
  { to: "launch", when: "1972", what: "Landsat 1" },
  { to: "sale", when: "1985", what: "For sale" },
  { to: "gap", when: "1999", what: "Landsat 7" },
  { to: "free", when: "2008", what: "Free" },
  { to: "two", when: "2021", what: "Landsat 9" },
  { to: "next", when: "Next", what: "Landsat 10" },
];

const USGS = "https://www.usgs.gov/landsat-missions/";
const NORWOOD =
  "https://www.technologyreview.com/2021/06/29/1025732/the-woman-who-brought-us-the-world/";
const EROS =
  "https://www.usgs.gov/centers/eros/news/eros-50th-history-landsat-unites-usgs-and-nasa";
const OPEN =
  "https://www.usgs.gov/centers/eros/news/opening-landsat-archive-helped-realize-its-true-value";
const NASA = "https://science.nasa.gov/mission/landsat/";

/** The newer of the two working now, for sharing. */
const LANDSAT_9 = 49260;

export function LandsatStory({ clock, measure, id }: StoryProps) {
  const name = id === 39084 ? "Landsat 8" : "Landsat 9";
  return (
    <article>
      <header className="story-top">
        <StoryImage
          first
          picture={pictures.launch}
          alt="A rocket rising on a bright flame past its launch tower into a grey sky, above a cloud of white smoke."
          focus="50% 30%"
          sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
        />
        <div>
          <h1>Landsat</h1>
          <p>
            Since 1972 there has always been a Landsat photographing the land: the longest record of
            Earth from space. Every picture is free for anyone to download.
          </p>
        </div>
      </header>

      <Timeline label="Timeline of the Landsat satellites" moments={moments} />

      <dl className="story-facts">
        <div>
          <dt>Working now</dt>
          <dd>Landsat 8 and 9</dd>
        </div>
        <div>
          <dt>Height</dt>
          <dd>705 km</dd>
        </div>
        <div>
          <dt>Sees each place</dt>
          <dd>Every 8 days</dd>
        </div>
        <div>
          <dt>Pictures since</dt>
          <dd>1972</dd>
        </div>
      </dl>

      <section>
        <h2 id="idea">An idea</h2>
        <p>
          In 1966 William Pecora, the head of the US Geological Survey, and two of its scientists
          asked the Interior Secretary, Stewart Udall, for a satellite to map the land: its rocks,
          water and other resources. Udall agreed, but his department had no money for a satellite,
          so it turned to NASA to build one. <Source of="USGS" at={EROS} />
        </p>
      </section>

      <section>
        <h2>Her scanner</h2>
        <p>
          NASA planned to give it three television cameras, like those flown to the Moon. Virginia
          Norwood, an engineer at Hughes Aircraft, thought a scanner that measured several colours
          of light would do better, and she designed one. Most people expected the cameras to be the
          useful part, and saw her scanner as an experiment. Her team tested it from the back of a
          truck, driving round California scanning Yosemite and San Francisco.{" "}
          <Source of="MIT Technology Review" at={NORWOOD} />
        </p>
        <blockquote>
          “Nobody expected it to work except my mom and some other people who worked on it.”
          <cite>Naomi Norwood, her daughter</cite>
        </blockquote>
        <Figure
          picture={pictures["half-dome"]}
          alt="A tall rounded cliff of grey rock with one sheer face, above slopes of bright red trees."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          Half Dome, scanned from the truck two months before launch. Trees show up red because the
          scanner sees infrared light.
        </Figure>
      </section>

      <section>
        <h2 id="launch">Launch</h2>
        <p>
          On 23 July 1972 the Earth Resources Technology Satellite went up from Vandenberg, in
          California, with Norwood watching from the stands. It was later renamed Landsat 1.{" "}
          <Source of="USGS" at={`${USGS}landsat-1`} /> Two days later the first pictures arrived, of
          the Ouachita Mountains in Oklahoma, and a geologist who had doubted the scanner owned up.{" "}
          <Source of="MIT Technology Review" at={NORWOOD} />
        </p>
        <blockquote>
          “I’m not going to eat crow. Not big enough. I’m going to eat raven.”
          <cite>A geologist, on seeing the first pictures</cite>
        </blockquote>
        <p>
          About two weeks after launch, power surges linked to the cameras nearly lost the
          satellite. The cameras were switched off for good, and Norwood’s scanner did the work. She
          went on to help with the next four Landsats.{" "}
          <Source of="MIT Technology Review" at={NORWOOD} /> She died in 2023, aged 96, known as the
          mother of Landsat.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/missions/landsat/bidding-farewell-to-virginia-t-norwood-the-mother-of-landsat/"
          />
        </p>
        <Figure
          picture={pictures.built}
          alt="Black and white photo of a satellite with two large flat solar panels, surrounded by people in white overalls."
          sizes="(max-width: 700px) 100vw, 520px"
        >
          Landsat 1 being tested at General Electric, in Valley Forge, Pennsylvania.
        </Figure>
      </section>

      <section>
        <h2>Built for one year</h2>
        <p>
          Landsat 1 was built to last a year. It worked for six, and photographed about three
          quarters of the Earth’s surface. <Source of="USGS" at={`${USGS}landsat-1`} /> Landsat 2,
          with the same instruments, followed in 1975. <Source of="USGS" at={`${USGS}landsat-2`} />
        </p>
      </section>

      <section>
        <h2 id="sale">For sale</h2>
        <p>
          In 1985 the government handed Landsat to a company, EOSAT, to run and to sell its
          pictures. <Source of="USGS" at={EROS} /> The price of a picture went from $650 to as much
          as $4,400, and many people stopped buying.{" "}
          <Source of="NASA" at="https://science.nasa.gov/mission/landsat-6/" />
        </p>
        <p>
          In March 1989 the money ran out, and the government ordered Landsat 4 and 5 switched off.{" "}
          <Source
            of="UPI"
            at="https://www.upi.com/Archives/1989/03/02/The-government-saying-it-ran-out-of-money-pulled/6994604818000/"
          />
        </p>
        <blockquote>
          “This is one of the most ridiculous policy decisions I have seen.”
          <cite>Senator Al Gore</cite>
        </blockquote>
        <p>
          Vice President Dan Quayle found emergency money, and they kept going.{" "}
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/Landsat_program" /> A law in 1992
          ended the selling off, and in 1993 the company’s own satellite, Landsat 6, never reached
          orbit. <Source of="USGS" at={EROS} /> <Source of="USGS" at={`${USGS}landsat-6`} />
        </p>
      </section>

      <section>
        <h2>The record breaker</h2>
        <p>
          Landsat 5 went up on 1 March 1984, built to last three years. It worked for nearly 29, and
          holds the Guinness World Record for the longest-working Earth-observing satellite.{" "}
          <Source of="USGS" at={`${USGS}landsat-5`} />
        </p>
        <p>
          When its main instrument, the Thematic Mapper, failed in November 2011, engineers switched
          its old scanner back on. It was a version of Norwood’s design, unused since 1999, and it
          took more than 15,000 more pictures before Landsat 5 was retired in June 2013.{" "}
          <Source of="USGS" at={`${USGS}landsat-5`} />{" "}
          <Source of="MIT Technology Review" at={NORWOOD} />
        </p>
        <Figure
          className="wide"
          picture={pictures.mapper}
          alt="Five people in white caps and gowns working on a large metal box in a clean room."
          sizes="min(100vw, 1000px)"
        >
          Landsat 5’s Thematic Mapper being put together.
        </Figure>
      </section>

      <section>
        <h2 id="gap">A gap in every picture</h2>
        <p>
          Landsat 7 went up in April 1999. In May 2003 a small part called the scan line corrector
          failed for good, leaving stripes of missing ground in every picture after that. Each still
          kept 78 percent of the ground, as sharp and accurate as ever, so it carried on for another
          20 years. It was switched off on 4 June 2025. <Source of="USGS" at={`${USGS}landsat-7`} />
        </p>
      </section>

      <section>
        <h2 id="free">Free</h2>
        <p>
          In 2008 the US Geological Survey decided to give away every Landsat picture, old and new.
          The busiest year before that had been 2001, with 25,000 pictures delivered. In 2009 more
          than a million were downloaded. <Source of="USGS" at={OPEN} />
        </p>
        <p>
          In 2013 researchers at the University of Maryland and Google used more than 650,000
          Landsat 7 pictures to map where the world’s forests had been lost and gained since 2000.
          What would have taken one computer 15 years took a few days.{" "}
          <Source
            of="Google"
            at="https://research.google/blog/the-first-detailed-maps-of-global-forest-change/"
          />{" "}
          OpenET uses Landsat to show farmers in the western United States how much water their
          fields use, down to patches a quarter of an acre in size.{" "}
          <Source
            of="NASA"
            at="https://www.nasa.gov/image-article/openet-satellite-based-water-data-resource/"
          />
        </p>
        <p>
          NASA puts the value of the free pictures to the American economy at $25.6 billion in 2023
          alone. <Source of="NASA" at={NASA} />
        </p>
      </section>

      <section>
        <h2>Fifty years of one city</h2>
        <p>
          NASA picked nine years of Las Vegas from across the record, all of the same view. Streets
          and roofs show up grey, and watered plants red.{" "}
          <Source of="NASA" at="https://science.nasa.gov/svs/50-years-of-landsat-las-vegas/" />
        </p>
      </section>

      <LandsatYears />

      <section>
        <h2 id="two">Two at a time</h2>
        <p>
          Landsat 8 went up on 11 February 2013, and Landsat 9 on 27 September 2021.{" "}
          <Source of="USGS" at={`${USGS}landsat-8`} /> Both fly 705 km up and cross the equator at
          about ten in the morning. Each comes back over the same place every 16 days, and they fly
          eight days apart, so between them every place is seen every eight days.{" "}
          <Source of="USGS" at={`${USGS}landsat-9`} />
        </p>
        <p className="aside-note">Both are on the globe: search for Landsat.</p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.eight}
          alt="A boxy satellite wrapped in gold foil, with a large dark solar panel, in a bright white room with technicians."
        >
          Landsat 8 being checked at Vandenberg, in December 2012.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.pad}
          alt="A rocket standing on a concrete launch pad at dawn, reflected in a pool of water."
        >
          Landsat 9’s rocket on the morning of its launch.
        </RowFigure>
      </Row>

      <section>
        <h2 id="next">Next</h2>
        <p>
          The next one, Landsat 10, is expected to launch in 2031. <Source of="NASA" at={NASA} />
        </p>
        <SinceOpened name={name} clock={clock} measure={measure} />
        <div className="story-actions">
          <ShareButton
            name="The story of Landsat"
            target={id ?? LANDSAT_9}
            clock={clock}
            view="story"
          />
        </div>
        <ReadMore>
          <Source of="USGS" at="https://earthexplorer.usgs.gov/">
            Download any Landsat picture, free
          </Source>
          <Source of="MIT Technology Review" at={NORWOOD}>
            Virginia Norwood’s life and work
          </Source>
          <Source of="NASA" at={NASA}>
            The latest news and pictures
          </Source>
        </ReadMore>
      </section>

      <footer>
        <p>Links open in a new tab. None of the organisations linked here endorses this project.</p>
        <PictureCredits pictures={{ ...pictures, vegas: vegas(2024) }} />
      </footer>
    </article>
  );
}
