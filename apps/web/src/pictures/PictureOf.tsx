import { useState } from "react";
import type { Picture } from "./pictures";
import "./PictureOf.css";

/** A picture with what it shows and who made it, which most of the licences ask for. */
export function PictureOf({ picture }: { picture: Picture }) {
  const { id, width, height, caption, author, license, licenseUrl, source } = picture;
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <figure className="picture">
      <img
        src={`${import.meta.env.BASE_URL}pictures/${id}.webp`}
        width={width}
        height={height}
        alt=""
        onError={() => setFailed(true)}
      />
      <figcaption>
        {caption}. <a href={source}>{author}</a>
        {", "}
        {licenseUrl ? <a href={licenseUrl}>{license}</a> : license}
      </figcaption>
    </figure>
  );
}
