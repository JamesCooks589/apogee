import { ShareButton } from "../ShareButton";
import { SinceOpened } from "./SinceOpened";
import { ReadMore, Source } from "./Sources";
import type { StoryProps } from "./stories";
import { Figure, PictureCredits, Row, RowFigure, StoryImage } from "./StoryPicture";
import { TiangongDocking } from "./TiangongDocking";
import { pictures } from "./tiangongPictures";
import { Timeline, type Moment } from "./Timeline";

const moments: Moment[] = [
  { to: "plan", when: "1992", what: "A plan" },
  { to: "first", when: "2003", what: "First flight" },
  { to: "practice", when: "2011", what: "Practice" },
  { to: "core", when: "2021", what: "The core" },
  { to: "together", when: "2022", what: "A T shape" },
  { to: "window", when: "2025", what: "A cracked window" },
  { to: "today", when: "Now", what: "Visitors" },
];

const CAS = "https://english.cas.cn/Special_Reports/rd/2021/202210/t20221017_321657.shtml";
const PAPER = "https://www.eurekalert.org/news-releases/1051342";
const MOVED = "https://www.space.com/china-moves-module-tiangong-space-station-video";

const MENGTIAN_ALT =
  "A white rocket lifting off between four tall towers, with orange flame and clouds of smoke.";
const SIX_ALT = "Six astronauts in blue flight suits giving a thumbs up inside a white module.";
const INSIDE_ALT =
  "Two astronauts in a bright white module, one at a laptop and one pedalling an exercise bike.";
const LIFEBOAT_ALT = "Close up of a grey spacecraft marked Z-21, with the Sun blazing behind it.";
const SKY_ALT = "A thin straight streak of light crossing a starry sky full of red glowing clouds.";

/** Its catalogue number, the same as Tianhe's. */
export const TIANGONG = 48274;

export function TiangongStory({ clock, measure }: StoryProps) {
  return (
    <article>
      <header className="story-top">
        <StoryImage
          first
          picture={pictures.rear}
          alt="A long white space station seen end on against black space, with a round module in the middle, tall solar panels at each end and a small spacecraft below."
          focus="50% 80%"
          sizes="(max-aspect-ratio: 3/2) 150vh, 100vw"
        />
        <div>
          <h1>Tiangong</h1>
          <p>
            China’s space station, put together in 18 months. Its name means “heavenly palace”, and
            it took China thirty years of careful steps to build.
          </p>
        </div>
      </header>

      <Timeline label="Timeline of the Tiangong space station" moments={moments} />

      <dl className="story-facts">
        <div>
          <dt>Modules</dt>
          <dd>3</dd>
        </div>
        <div>
          <dt>Crew</dt>
          <dd>3, or 6 at handover</dd>
        </div>
        <div>
          <dt>Each module</dt>
          <dd>About 17 m long</dd>
        </div>
        <div>
          <dt>Meant to last</dt>
          <dd>10 years</dd>
        </div>
      </dl>

      <section>
        <h2 id="plan">Three steps</h2>
        <p>
          In 1992 China’s government approved a plan for people in space, called Project 921. It had
          three steps: a spacecraft to carry people, then a small laboratory to practise in, and
          finally a space station.{" "}
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/China_Manned_Space_Program" />
        </p>
      </section>

      <section>
        <h2 id="first">The first step</h2>
        <p>
          On 15 October 2003 Yang Liwei flew round the Earth 14 times in Shenzhou 5, in a little
          over 21 hours. China became the third country to send a person into space on its own
          rocket, after the Soviet Union and the United States.{" "}
          <Source of="Spaceflight Now" at="https://spaceflightnow.com/news/n1310/15shenzhou/" />
        </p>
      </section>

      <section>
        <h2 id="practice">Practice</h2>
        <p>
          The second step was Tiangong-1, a small laboratory launched in 2011. Two crews docked with
          it and lived aboard for about two weeks each.{" "}
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/Tiangong-1" /> In 2013 Wang
          Yaping taught a class from it, live, to schoolchildren in Beijing. More than 60 million
          students and teachers watched on television.{" "}
          <Source
            of="NBC News"
            at="https://www.nbcnews.com/news/all/chinese-students-get-lesson-about-space-space-flna6c10394425"
          />
        </p>
        <p>
          Once its work was done it was left to sink, and in April 2018 it burned up over the South
          Pacific.{" "}
          <Source
            of="NPR"
            at="https://www.npr.org/2018/04/02/598756605/as-predicted-chinese-space-lab-falls-from-the-sky"
          />
        </p>
      </section>

      <section>
        <h2>On its own</h2>
        <p>
          China isn’t one of the countries that run the International Space Station. And since 2011
          an American law, the Wolf Amendment, has stopped NASA from working directly with China. So
          China built a station of its own.{" "}
          <Source of="NASA" at="https://www.nasa.gov/researchsecurity/wolfamendment/" />
        </p>
      </section>

      <section>
        <h2 id="core">The core</h2>
        <p>
          The first piece, Tianhe, went up on 29 April 2021 on a Long March 5B rocket, from Wenchang
          on the island of Hainan. It’s 16.6 metres long and 4.2 metres wide, and the crew live in
          it. <Source of="Chinese Academy of Sciences" at={CAS} />
        </p>
      </section>

      <Figure
        className="wide"
        picture={pictures.built}
        alt="A white module wrapped in pipes and fittings, with a round red-rimmed hatch, held in a yellow frame in a bright white hall."
        sizes="min(100vw, 1000px)"
      >
        Tianhe being got ready at Wenchang, the week before launch.
      </Figure>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.launch}
          alt="A white rocket lifting off between four tall towers, in clouds of smoke."
        >
          Lift-off.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.climb}
          alt="The rocket rising on a bright flame into a grey sky."
        >
          Climbing away from Wenchang.
        </RowFigure>
      </Row>

      <section>
        <p>
          The rocket’s main stage went all the way into orbit with it, and fell back ten days later
          wherever it happened to come down. It landed in the Indian Ocean near the Maldives.{" "}
          <Source
            of="NPR"
            at="https://www.npr.org/2021/05/09/995150827/china-says-most-rocket-debris-burned-up-during-reentry"
          />{" "}
          <Source of="CelesTrak" at="https://celestrak.org/events/48275-reentry/" />
        </p>
        <blockquote>
          “It is clear that China is failing to meet responsible standards regarding their space
          debris.”
          <cite>Bill Nelson, then in charge of NASA</cite>
        </blockquote>
        <p>
          <Source
            of="NASA"
            at="https://www.nasa.gov/news-release/nasa-administrator-statement-on-chinese-rocket-debris/"
          />
        </p>
      </section>

      <section>
        <h2>The first crew</h2>
        <p>
          On 17 June 2021 Nie Haisheng, Liu Boming and Tang Hongbo flew up in Shenzhou 12 and became
          the first people aboard. They stayed 90 days.{" "}
          <Source
            of="Space.com"
            at="https://www.space.com/shenzhou-12-astronaut-mission-lands-safely"
          />
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures["crew-launch"]}
          alt="A slim white rocket lifting off beside its launch tower, with flat desert behind."
        >
          Shenzhou 12 leaving Jiuquan, in the Gobi Desert.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.crew}
          alt="Three men in dark blue flight suits, side by side."
        >
          Nie Haisheng, Liu Boming and Tang Hongbo.
        </RowFigure>
      </Row>

      <section>
        <h2>Close calls</h2>
        <p>
          That July, and again in October, the station had to move out of the way of Starlink
          satellites. In December China told the United Nations that the satellites had put its
          astronauts in danger.{" "}
          <Source
            of="United Nations"
            at="https://www.unoosa.org/oosa/oosadoc/data/documents/2021/aac.105/aac.1051262_0.html"
          />{" "}
          The United States replied that neither had come close enough to count as an emergency.{" "}
          <Source
            of="South China Morning Post"
            at="https://www.scmp.com/news/china/diplomacy/article/3166290/spacex-satellites-encounters-chinese-space-station-were-not"
          />
        </p>
        <p className="aside-note">
          Both are on the globe: search for Starlink, or choose Internet and phones in Filter.
        </p>
      </section>

      <section>
        <h2>The first woman outside</h2>
        <p>
          On 7 November 2021 Wang Yaping, the teacher from Tiangong-1, went outside with Zhai
          Zhigang for six and a half hours. She was the first Chinese woman to walk in space.{" "}
          <Source
            of="Al Jazeera"
            at="https://www.aljazeera.com/news/2021/11/8/wang-yaping-becomes-first-chinese-woman-to-walk-in-space"
          />
        </p>
      </section>

      <Row>
        <RowFigure
          of={2}
          picture={pictures.spacewalk}
          alt="An astronaut in a white suit waving, standing on the end of a robotic arm, with the Sun blazing behind."
        >
          Zhai Zhigang on the end of Tianhe’s robotic arm, on the same spacewalk.
        </RowFigure>
        <RowFigure
          of={2}
          picture={pictures.outside}
          alt="An astronaut in a white suit beside folded orange solar panels, with the Earth’s blue edge behind."
        >
          Fei Junlong outside in February 2023.
        </RowFigure>
      </Row>

      <section>
        <h2 id="together">Putting it together</h2>
        <p>
          Two laboratories followed: Wentian on 24 July 2022 and Mengtian on 31 October, each on
          another Long March 5B. Each docked at the front of Tianhe’s round hub and was then swung
          round to a side, a move China had never made before. <Source of="Space.com" at={MOVED} />{" "}
          <Source
            of="Space.com"
            at="https://www.space.com/china-completes-tiangong-space-station"
          />
        </p>
        <p>Put it together yourself, in the order it happened.</p>
      </section>

      <TiangongDocking />

      <Row>
        <RowFigure
          of={2}
          picture={pictures.wentian}
          alt="A white rocket with four side boosters lifting off past its tower under a blue sky."
        >
          Wentian going up, in July 2022.
        </RowFigure>
        <RowFigure of={2} picture={pictures.mengtian} alt={MENGTIAN_ALT}>
          Mengtian going up, that October.
        </RowFigure>
      </Row>

      <section>
        <p>
          Its builders call it “moderate” in size next to the International Space Station and Mir.{" "}
          <Source of="Space: Science & Technology" at={PAPER} /> A crew of three lives aboard for
          six months. When the next crew arrives, all six live together for a few days to hand over.{" "}
          <Source
            of="Space.com"
            at="https://www.space.com/china-six-astronauts-space-station-at-once"
          />
        </p>
      </section>

      <Row>
        <RowFigure of={2} picture={pictures.six} alt={SIX_ALT}>
          Two crews together for the first time, in November 2022.
        </RowFigure>
        <RowFigure of={2} picture={pictures.inside} alt={INSIDE_ALT}>
          Inside Wentian.
        </RowFigure>
      </Row>

      <section>
        <h2 id="window">A cracked window</h2>
        <p>
          In November 2025, hours before the crew of Shenzhou 20 were due to fly home, they found
          tiny cracks in their capsule’s window, probably made by a piece of space junk. They came
          home in the next crew’s spacecraft instead.{" "}
          <Source
            of="Space.com"
            at="https://www.space.com/space-exploration/human-spaceflight/chinas-shenzhou-20-astronauts-head-home-to-earth-after-space-debris-scare"
          />
        </p>
        <p>
          That left the new crew without a way home, so a few days later China sent up Shenzhou 22
          with nobody aboard, to be their lifeboat.{" "}
          <Source
            of="The Register"
            at="https://www.theregister.com/2025/11/25/tiangong_astronauts_lifeboat/"
          />
        </p>
        <Figure
          picture={pictures.lifeboat}
          alt={LIFEBOAT_ALT}
          sizes="(max-width: 700px) 100vw, 660px"
        >
          Shenzhou 21 just after it docked, two weeks before it took the Shenzhou 20 crew home.
        </Figure>
      </section>

      <section>
        <h2 id="today">Tiangong today</h2>
        <p>
          In November 2026 Shenzhou 24 brought Muhammad Zeeshan Ali, Pakistan’s first astronaut. He
          was the station’s first visitor from another country.{" "}
          <Source
            of="Space.com"
            at="https://www.space.com/space-exploration/human-spaceflight/china-shenzhou-24-first-international-astronaut-launch-tiangong-space-station"
          />
        </p>
        <p>
          It may yet grow to six modules, and a survey telescope called Xuntian is planned to fly
          alongside it and dock with it now and then.{" "}
          <Source of="Space: Science & Technology" at={PAPER} />
        </p>
        <Figure picture={pictures.sky} alt={SKY_ALT} sizes="(max-width: 700px) 100vw, 660px">
          Tiangong crossing the stars of Cygnus, seen from Italy. You can see it yourself: Over me
          shows when it next passes over you.
        </Figure>
        <SinceOpened name="Tiangong" clock={clock} measure={measure} />
        <div className="story-actions">
          <ShareButton name="The story of Tiangong" target={TIANGONG} clock={clock} view="story" />
        </div>
        <ReadMore>
          <Source of="China Manned Space Agency" at="https://en.cmse.gov.cn/">
            News from the station, in English
          </Source>
          <Source of="Space: Science & Technology" at="https://doi.org/10.34133/space.0035">
            How it was designed, by the people who built it
          </Source>
          <Source of="Wikipedia" at="https://en.wikipedia.org/wiki/Tiangong_space_station">
            Every crew and mission so far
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
