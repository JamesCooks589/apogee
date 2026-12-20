import type { ReactNode } from "react";

export interface StoryPicture {
  /** In public/stories, without the width and ending. */
  file: string;
  /** Of the larger copy. */
  width: number;
  height: number;
  by: string;
  /** Its name on Wikimedia Commons. */
  source: string;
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
}

export function StoryImage({ picture, alt, sizes, first }: StoryImageProps) {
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

interface PictureCreditsProps {
  pictures: Record<string, StoryPicture>;
  /** Any that didn't come from Commons. */
  children?: ReactNode;
}

/** Who made each picture, and where it came from. */
export function PictureCredits({ pictures, children }: PictureCreditsProps) {
  // Two crops of the same one only need one credit.
  const bySource = new Map(Object.values(pictures).map(({ source, by }) => [source, by]));
  return (
    <details>
      <summary>Picture credits</summary>
      <ul>
        {[...bySource].map(([source, by]) => (
          <li key={source}>
            <a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(source)}`}>
              {source.replace(/\.\w+$/, "")}
            </a>
            : {by}
          </li>
        ))}
        {children}
      </ul>
    </details>
  );
}
