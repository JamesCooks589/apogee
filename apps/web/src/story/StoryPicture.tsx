import type { ReactNode } from "react";

export interface StoryPicture {
  /** In public/stories, without the width and ending. */
  file: string;
  /** Of the larger copy. */
  width: number;
  height: number;
  by: string;
  /** Its name on Wikimedia Commons, or the address of the page it came from. */
  source: string;
  /** What to call one that isn't from Commons, in the credits. */
  title?: string;
}

const SMALL = 900;
const LARGE = 1800;

interface StoryImageProps {
  picture: StoryPicture;
  alt: string;
  /** How wide it's drawn, as in the sizes of an img. */
  sizes: string;
  /** Load it straight away, for the one at the top. */
  first?: boolean;
  /** What to keep in view where it's cropped, as in object-position. */
  focus?: string;
}

export function StoryImage({ picture, alt, sizes, first, focus }: StoryImageProps) {
  const { file, width, height } = picture;
  const address = (size: number) => `${import.meta.env.BASE_URL}stories/${file}-${size}.webp`;
  return (
    <img
      // Ahead of the addresses, or some browsers start loading before they know they can wait.
      loading={first ? "eager" : "lazy"}
      sizes={sizes}
      srcSet={
        width > SMALL ? `${address(SMALL)} ${SMALL}w, ${address(LARGE)} ${width}w` : undefined
      }
      src={address(SMALL)}
      width={width}
      height={height}
      alt={alt}
      decoding="async"
      style={focus ? { objectPosition: focus } : undefined}
    />
  );
}

interface FigureProps extends StoryImageProps {
  className?: string;
  children: ReactNode;
}

/** A picture with a caption. */
export function Figure({ className, children, ...image }: FigureProps) {
  return (
    <figure className={className}>
      <StoryImage {...image} />
      <figcaption>{children}</figcaption>
    </figure>
  );
}

/** Pictures side by side at the same height, whatever their shapes. On phones they stack. */
export function Row({ children }: { children: ReactNode }) {
  return <div className="story-row">{children}</div>;
}

interface RowFigureProps {
  picture: StoryPicture;
  alt: string;
  /** How many share the row, for choosing which size to download. */
  of: number;
  children: ReactNode;
}

export function RowFigure({ picture, alt, of, children }: RowFigureProps) {
  const share = `min(${Math.round(100 / of)}vw, ${Math.round(1400 / of)}px)`;
  return (
    <figure style={{ flexGrow: picture.width / picture.height }}>
      <StoryImage picture={picture} alt={alt} sizes={`(max-width: 700px) 100vw, ${share}`} />
      <figcaption>{children}</figcaption>
    </figure>
  );
}

const linkTo = (source: string) =>
  source.startsWith("https://")
    ? source
    : `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(source)}`;

const credited = ({ source, title }: StoryPicture) => title ?? source.replace(/\.\w+$/, "");

interface PictureCreditsProps {
  pictures: Record<string, StoryPicture>;
  /** Any more to list. */
  children?: ReactNode;
}

/** Who made each picture, and where it came from. */
export function PictureCredits({ pictures, children }: PictureCreditsProps) {
  // Two crops of the same one only need one credit.
  const credits = new Map(Object.values(pictures).map((picture) => [credited(picture), picture]));
  return (
    <details>
      <summary>Picture credits</summary>
      <ul>
        {[...credits].map(([name, { source, by }]) => (
          <li key={name}>
            <a href={linkTo(source)}>{name}</a>: {by}
          </li>
        ))}
        {children}
      </ul>
    </details>
  );
}
