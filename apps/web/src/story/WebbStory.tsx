import { useState } from "react";
import { ShareButton } from "../ShareButton";
import { BeforeAfter } from "./BeforeAfter";
import { ReadMore, Source } from "./Sources";
import type { StoryProps } from "./stories";
import { Figure, PictureCredits, Row, RowFigure, StoryImage } from "./StoryPicture";
import { Timeline, type Moment } from "./Timeline";
import { pictures } from "./webbPictures";
import { WebbSinceOpened } from "./WebbSinceOpened";
import { WebbUnfolder } from "./WebbUnfolder";

const moments: Moment[] = [
  { to: "idea", when: "1980s", what: "Three people" },
  { to: "axe", when: "2011", what: "Nearly cancelled" },
  { to: "screws", when: "2018", what: "Loose screws" },
  { to: "launch", when: "2021", what: "Christmas Day" },
  { to: "unfolding", when: "2022", what: "Unfolding" },
  { to: "first", when: "July", what: "First pictures" },
  { to: "farthest", when: "2026", what: "The farthest yet" },
  { to: "today", when: "Now", what: "Out there" },
];

export function WebbStory({ clock, distance, moment, onApproach }: StoryProps) {
  const [away] = useState(() => distance?.() ?? 1_500_000);
  return (
    <article>
      <header className="story-top">
        <StoryImage
          first
          picture={pictures.mirror}
          alt="Webb’s huge gold mirror, made of hexagons, hanging in a white hall above people in white suits."
          sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
        />
        <div>
          <h1>Webb</h1>
          <p>
            A telescope too big for any rocket, so it was folded up to fit. Then it had to unfold
            itself, far beyond the reach of anyone who could help.
          </p>
        </div>
      </header>

      <Timeline label="Timeline of the Webb telescope" moments={moments} />

      <dl className="story-facts">
        <div>
          <dt>Width of its mirror</dt>
          <dd>6.5 m</dd>
        </div>
        <div>
          <dt>Sunshield</dt>
          <dd>21 by 14 m</dd>
        </div>
        <div>
          <dt>Coldest instrument</dt>
          <dd>−266 °C</dd>
        </div>
        <div>
          <dt>Cost</dt>
          <dd>About $10 billion</dd>
        </div>
      </dl>

      <section>
        <h2 id="idea">“It’s going to take a long time”</h2>
        <p>
          In the late 1980s Hubble hadn’t even been launched. One morning an astronomer named Garth
          Illingworth was told by his boss to start planning what would come after it. He said they
          were far too busy. “Trust me,” said his boss, “it’s going to take a long time.”{" "}
          <Source of="NPR" at="https://www.npr.org/transcripts/1066377182" />
        </p>
        <p>
          It began with about three people and sketches on bits of paper. What astronomers wanted
          was a telescope that sees heat. Light from the first galaxies has been travelling for so
          long that space has stretched it past anything our eyes can see, into infrared.
        </p>
        <p>
          Everything warm glows in infrared, though, including telescopes. So this one would have to
          be huge, to catch such faint light, and kept below −223 °C, or its own glow would drown it
          out. <Source of="NASA" at="https://science.nasa.gov/mission/webb/webbs-sunshield/" />
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.segments}
          alt="Six gold hexagons on a frame, being lifted out of a round test chamber by people in white suits."
        >
          Six of the mirror’s 18 pieces, after a test in the cold. They’re coated in gold because it
          reflects infrared so well.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.chamber}
          alt="The telescope lying on its back in front of the round door of an enormous steel chamber."
        >
          Outside Chamber A in Houston, which is as cold and airless inside as space.
        </RowFigure>
      </Row>

      <section>
        <p>
          The mirror is 6.5 metres across, wider than the rocket that carried it. So it’s made of 18
          pieces, with three on each side that fold back. They’re lined up with each other to a
          ten-thousandth of the thickness of a hair.{" "}
          <Source of="NASA" at="https://science.nasa.gov/mission/webb/webbs-mirrors/" />
        </p>
        <p>
          In 2002 it was named after James Webb, who ran NASA for most of the 1960s. Many
          astronomers have objected, because gay people were being forced out of government jobs in
          his time. NASA’s historian found no evidence that he was directly involved, and the name
          stayed.{" "}
          <Source
            of="Space.com"
            at="https://www.space.com/james-webb-space-telescope-wont-be-renamed"
          />
        </p>
      </section>

      <section>
        <h2 id="axe">Nearly cancelled</h2>
        <p>
          The first budget was about a billion dollars, for a launch in 2007. Both were far too
          hopeful. By July 2011 about $3 billion had been spent, and members of Congress voted to
          cancel it.{" "}
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/James_Webb_Space_Telescope" />
        </p>
        <p>
          Teachers and schoolchildren wrote in to defend it.{" "}
          <Source of="NPR" at="https://www.npr.org/transcripts/1066377182" /> That November Congress
          changed its mind, and set a limit of $8 billion. It went over that too.
        </p>
        <ReadMore>
          <Source
            of="Space.com"
            at="https://www.space.com/12187-nasa-budget-bill-cancels-space-telescope-house.html"
          >
            The plan to cancel it, reported that week
          </Source>
          <Source
            of="The Planetary Society"
            at="https://www.planetary.org/articles/cost-of-the-jwst"
          >
            What it cost, and when
          </Source>
        </ReadMore>
      </section>

      <section>
        <h2 id="screws">Loose screws</h2>
        <p>
          The sunshield was meant to be one of the easier parts. It’s the size of a tennis court,
          with five layers of silvery plastic, each about as thin as a human hair. It tore in a
          practice unfolding.{" "}
          <Source
            of="PBS"
            at="https://www.pbs.org/newshour/science/james-webb-space-telescope-hubbles-8-8-billion-successor-faces-lengthy-delay"
          />
        </p>
        <p>
          Then in spring 2018, after another round of testing, screws and washers were found to have
          come off its cover.{" "}
          <Source
            of="SpaceNews"
            at="https://spacenews.com/jwst-suffers-new-problem-during-spacecraft-testing/"
          />{" "}
          The launch slipped to 2021. Reviewers counted 344 things that each had to work, with no
          second chance at any of them.{" "}
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/James_Webb_Space_Telescope" />
        </p>
      </section>

      <Figure
        className="wide"
        picture={pictures.shield}
        alt="A row of people in white suits beside a huge silver sheet with five layers."
        sizes="min(100vw, 1000px)"
      >
        A full-size sunshield being tested in California in 2014.
      </Figure>

      <section>
        <p>
          In 2021 it was packed up and driven through Los Angeles at night with a police escort.
          Then it went to South America by ship, through the Panama Canal: 16 days at sea.{" "}
          <Source
            of="NASA"
            at="https://www.nasa.gov/news-release/nasas-webb-space-telescope-arrives-in-french-guiana-after-sea-voyage"
          />
        </p>
      </section>

      <section>
        <h2 id="launch">Christmas Day</h2>
        <p>
          Bad weather put it off one last time. Then, on 25 December 2021, an Ariane 5 rocket took
          off from French Guiana with Webb folded inside. The launch was part of Europe’s share of
          the project.
        </p>
      </section>

      <Row>
        <RowFigure
          of={3}
          picture={pictures.pad}
          alt="A white rocket standing on its pad at night under floodlights."
        >
          The Ariane 5 on its pad, two days before.
        </RowFigure>
        <RowFigure
          of={3}
          picture={pictures.launch}
          alt="The rocket climbing on a column of bright fire into a dark cloudy sky."
        >
          Lift-off, at 9:20 in the morning there.
        </RowFigure>
        <RowFigure
          of={3}
          picture={pictures.reflection}
          alt="The rocket’s flame above a line of trees, reflected in a still lake."
        >
          The view across the water.
        </RowFigure>
      </Row>

      <section>
        <p>
          The rocket’s aim was so good that Webb needed less fuel than planned to correct its
          course. It was meant to carry enough for ten years, and should now last much longer.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/blogs/webb/2021/12/29/nasa-says-webbs-excess-fuel-likely-to-extend-its-lifetime-expectations/"
          />
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.relief}
          alt="People in masks in red seats, clapping and giving a thumbs up."
        >
          Watching the launch, with the heads of ESA and of science at NASA at the front.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.goodbye}
          alt="A glittering silver spacecraft against black space, with the blue edge of the Earth above it."
        >
          One of the last views of Webb, from a camera on the rocket.
        </RowFigure>
      </Row>

      <section>
        <h2 id="unfolding">Two weeks to unfold</h2>
        <p>
          Hubble could be mended by astronauts. Webb was going about four times as far away as the
          Moon, and if something jammed, nobody could go and free it. Here’s everything it had to do
          on the way. Drag it to look from another side.
        </p>
      </section>

      <WebbUnfolder />

      <section>
        <p className="aside-note">
          This is NASA’s model, cut into pieces that move much as the real ones did. The sunshield
          is simpler here. The real one was folded back and forth, and held under covers that rolled
          out of the way.
        </p>
        <ReadMore>
          <Source
            of="NASA"
            at="https://science.nasa.gov/blogs/webb/2021/12/31/with-webbs-mid-booms-extended-sunshield-takes-shape/"
          >
            The sunshield opens
          </Source>
          <Source
            of="NASA"
            at="https://science.nasa.gov/blogs/webb/2022/01/05/secondary-mirror-deployment-confirmed/"
          >
            “The world’s most sophisticated tripod”
          </Source>
          <Source
            of="NASA"
            at="https://www.nasa.gov/news-release/nasas-webb-telescope-reaches-major-milestone-as-mirror-unfolds/"
          >
            The mirror is complete
          </Source>
          <Source of="NASA" at="https://github.com/nasa/NASA-3D-Resources">
            The 3D model
          </Source>
        </ReadMore>
        <Figure
          picture={pictures.folding}
          alt="The telescope half folded in a factory, with its gold mirror standing between two tall silver and purple frames."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          The real one, partly folded, in July 2020. The two tall frames hold the sunshield.
        </Figure>
      </section>

      <section>
        <h2>Eighteen stars</h2>
        <p>
          On 24 January 2022 it reached its new home, a point about 1.5 million km away on the side
          of the Earth that faces away from the Sun. Then it was pointed at a single star, and saw
          18 of them. Each piece of the mirror was looking in a slightly different direction, and it
          took months to make them work as one.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/blogs/webb/2022/02/11/photons-received-webb-sees-its-first-star-18-times/"
          />
        </p>
        <Figure
          picture={pictures.selfie}
          alt="A grainy black and white view of a mirror made of hexagons, with one glowing bright white."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          Webb’s selfie, through a lens in one of its instruments that looks back at the mirror. The
          bright piece is the one lined up with the star.
        </Figure>
      </section>

      <section>
        <h2 id="first">Behind a grain of sand</h2>
        <p>
          The first picture was shown at the White House on 11 July 2022. It covers a patch of sky
          you could hide behind a grain of sand held at arm’s length, and there are thousands of
          galaxies in it. Webb took 12.5 hours over it. Hubble’s deepest pictures took weeks.{" "}
          <Source
            of="NASA"
            at="https://www.nasa.gov/news-release/president-biden-reveals-first-image-from-nasas-webb-telescope/"
          />
        </p>
      </section>

      <Figure
        className="wide"
        picture={pictures.deep}
        alt="Hundreds of galaxies on black, some of them stretched into thin orange arcs around a bright white group."
        sizes="min(100vw, 1000px)"
      >
        The stretched ones are far behind the white ones in the middle, whose gravity bends their
        light and magnifies them.
      </Figure>

      <section>
        <p>More came the next day, including this one.</p>
      </section>

      <Figure
        className="full"
        picture={pictures.cliffs}
        alt="Orange clouds shaped like a mountain ridge under a deep blue sky full of stars."
        sizes="100vw"
      >
        The Cosmic Cliffs, the edge of a bubble in the gas 7,600 light years away. Hot young stars
        above the picture are slowly wearing it away.{" "}
        <Source
          of="NASA"
          at="https://science.nasa.gov/asset/webb/cosmic-cliffs-in-the-carina-nebula-nircam-image/"
        />
      </Figure>

      <section>
        <h2>Through the dust</h2>
        <p>
          Dust that blocks ordinary light lets some infrared through. So when Webb looked at the
          Pillars of Creation, which Hubble had made famous, they turned partly see-through, with
          newborn stars around their edges.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/missions/webb/nasas-webb-takes-star-filled-portrait-of-pillars-of-creation/"
          />
        </p>
      </section>

      <BeforeAfter
        before={pictures["pillars-hubble"]}
        after={pictures["pillars-webb"]}
        beforeAlt="Three dark brown towers of dust against a hazy green and blue sky, with few stars."
        afterAlt="The same towers, glowing orange and partly see-through, with stars all around."
        label="Show more of Hubble’s picture"
      >
        Hubble’s view on the left, and Webb’s on the right. Drag the line to compare. Webb’s picture
        doesn’t reach into the two dark corners.
      </BeforeAfter>

      <section>
        <h2>Closer to home</h2>
        <p>
          It looks at our own neighbourhood too. It took the clearest picture of Neptune’s rings in
          more than 30 years, since Voyager 2 flew past.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/missions/webb/new-webb-image-captures-clearest-view-of-neptunes-rings-in-decades/"
          />{" "}
          At Jupiter it caught the glow of auroras at both poles.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/blogs/webb/2022/08/22/webbs-jupiter-images-showcase-auroras-hazes/"
          />
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.neptune}
          alt="Neptune glowing pale violet, with thin bright rings around it."
        >
          Neptune and its rings.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.jupiter}
          alt="Jupiter in blues and pinks, with orange glows at the top and bottom and a white oval storm."
        >
          Jupiter. The white oval is the Great Red Spot.
        </RowFigure>
      </Row>

      <section>
        <h2>The air of another world</h2>
        <p>
          When a planet crosses in front of its star, a little starlight shines through the planet’s
          air, and each gas leaves its own mark on it. In July 2022 Webb watched a hot, puffy planet
          700 light years away, WASP-39 b, and found carbon dioxide. Nobody had ever had clear
          evidence of it on a planet outside our solar system.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/missions/webb/nasas-webb-detects-carbon-dioxide-in-exoplanet-atmosphere/"
          />
        </p>
        <blockquote>
          “As soon as the data appeared on my screen, the whopping carbon dioxide feature grabbed
          me.”
          <cite>Zafar Rustamkulov, a student on the team</cite>
        </blockquote>
      </section>

      <section>
        <h2 id="farthest">The farthest yet</h2>
        <p>
          This smudge was the farthest galaxy ever seen when it was announced in January 2026. Its
          light set off only 280 million years after the Big Bang, and travelled for about 13.5
          billion years to reach us.
        </p>
        <p>
          It’s also a puzzle. Webb has found about 100 times more bright galaxies that early than
          anyone expected. “It looks nothing like what we predicted,” said Rohan Naidu, who led the
          work, “which is both challenging and exciting.”{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/missions/webb/nasa-webb-pushes-boundaries-of-observable-universe-closer-to-big-bang"
          />
        </p>
        <Figure
          picture={pictures.distant}
          alt="A small blurred yellow-green smudge on black."
          sizes="(max-width: 700px) 100vw, 660px"
        >
          MoM-z14, as Webb saw it.
        </Figure>
      </section>

      <section>
        <h2 id="today">Webb today</h2>
        <p>
          It’s about {(away / 1_000_000).toFixed(1)} million km away. Its sunshield always faces the
          Sun, so one side is hotter than boiling water while the other is colder than anywhere on
          Earth. <Source of="NASA" at="https://science.nasa.gov/mission/webb/webbs-sunshield/" />
        </p>
        <p>
          Specks of dust hit it now and then. In May 2022 one was big enough to leave a mark on a
          piece of the mirror. Engineers moved that piece slightly to make up for some of the
          damage, and Webb was still working better than it was designed to.{" "}
          <Source
            of="NASA"
            at="https://science.nasa.gov/blogs/webb/2022/06/08/webb-engineered-to-endure-micrometeoroid-impacts/"
          />
        </p>
        <WebbSinceOpened clock={clock} moment={moment} />
        <div className="story-actions">
          <button type="button" onClick={onApproach}>
            Fly alongside it
          </button>
          <ShareButton name="The story of Webb" target="webb" clock={clock} view="story" />
        </div>
        <ReadMore>
          <Source of="NASA" at="https://science.nasa.gov/mission/webb/fact-sheet/">
            Facts and figures
          </Source>
          <Source
            of="Space Telescope Science Institute"
            at="https://www.stsci.edu/jwst/science-execution/observing-schedules"
          >
            What it’s looking at each week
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
