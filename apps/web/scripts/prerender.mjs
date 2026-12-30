// Writes each story out as a page of its own, readable without JavaScript, along with the
// sitemap and llms.txt. Runs after both builds: `vite build` for the browser, then `vite build
// --ssr` for src/story/prerender.tsx, which this uses to render the stories to HTML.

import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const SITE = "https://apogee.jamescooks.dev";
const PREVIEW = { width: 1200, height: 630 };

const web = fileURLToPath(new URL("..", import.meta.url));
const dist = `${web}dist/`;
const { render, storyPages } = await import(pathToFileURL(`${web}dist-ssr/prerender.js`).href);
const manifest = JSON.parse(await readFile(`${dist}.vite/manifest.json`, "utf8"));
const template = await readFile(`${dist}story.html`, "utf8");

const escape = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

/** The scripts and styles a module needs, beyond what the page already loads. */
function needs(key, seen = new Set()) {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const next of manifest[key]?.imports ?? []) needs(next, seen);
  return seen;
}

const base = needs("story.html");
const storyKey = (story) =>
  Object.keys(manifest).find(
    (key) =>
      manifest[key].isDynamicEntry &&
      story.load.toString().includes(key.split("/").pop().replace(".tsx", "")),
  );

/** A crop of the story's first picture, the shape link previews want. */
async function preview(story, to) {
  const source = sharp(`${dist}stories/${story.page.preview}-1800.webp`);
  const { width, height } = await source.metadata();
  const scale = Math.max(PREVIEW.width / width, PREVIEW.height / height);
  const [across, down] = (story.page.focus ?? "50% 50%")
    .split(" ")
    .map((part) => parseFloat(part) / 100);
  const wide = Math.round(width * scale);
  const tall = Math.round(height * scale);
  await source
    .resize(wide, tall)
    .extract({
      left: Math.round((wide - PREVIEW.width) * across),
      top: Math.round((tall - PREVIEW.height) * down),
      ...PREVIEW,
    })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(to);
}

const today = new Date().toISOString().slice(0, 10);
const pages = [];

for (const story of storyPages) {
  const { slug, description } = story.page;
  const url = `${SITE}/story/${slug}`;
  // Its preview picture goes in a folder of the same name.
  const folder = `${dist}story/${slug}/`;
  await mkdir(folder, { recursive: true });
  await preview(story, `${folder}preview.jpg`);

  const key = storyKey(story);
  if (!key) throw new Error(`No chunk found for ${slug}`);
  const extra = [...needs(key)].filter((one) => !base.has(one));
  const scripts = extra.map(
    (one) => `<link rel="modulepreload" crossorigin href="/${manifest[one].file}">`,
  );
  const styles = extra
    .flatMap((one) => manifest[one].css ?? [])
    .map((file) => `<link rel="stylesheet" crossorigin href="/${file}">`);
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: story.title,
    description,
    image: `${url}/preview.jpg`,
    url,
    author: { "@type": "Person", name: "James Cooks", url: "https://jamescooks.dev" },
    isPartOf: { "@type": "WebSite", name: "Apogee", url: SITE },
  };
  const head = [
    `<title>${escape(story.title)} · Apogee</title>`,
    `<meta name="description" content="${escape(description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="article" />`,
    `<meta property="og:site_name" content="Apogee" />`,
    `<meta property="og:title" content="${escape(story.title)}" />`,
    `<meta property="og:description" content="${escape(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${url}/preview.jpg" />`,
    `<meta property="og:image:width" content="${PREVIEW.width}" />`,
    `<meta property="og:image:height" content="${PREVIEW.height}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">${JSON.stringify(article).replaceAll("<", "\\u003c")}</script>`,
    ...scripts,
    ...styles,
  ].join("\n    ");

  const html = template
    .replace("<!--head-->", head)
    .replace(
      '<div id="root"><!--story--></div>',
      `<div id="root" data-story="${slug}">${await render(slug)}</div>`,
    );
  // Served at /story/<slug> by cleanUrls in vercel.json.
  await writeFile(`${dist}story/${slug}.html`, html);
  pages.push({ story, url });
  console.log(`story/${slug}: ${Math.round(html.length / 1024)} kB`);
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}/</loc><lastmod>${today}</lastmod></url>
${pages.map(({ url }) => `  <url><loc>${url}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`;
await writeFile(`${dist}sitemap.xml`, sitemap);

// A plain summary for AI assistants, as suggested at llmstxt.org.
const llms = `# Apogee

> A live 3D globe of every active satellite, out to the Webb telescope. Free, with no sign-up.

Apogee shows every active satellite where it is right now, worked out from public orbit data that refreshes four times a day. You can search and filter them, fly alongside the space station, Hubble, Chandra and Webb as 3D models, see what Webb, Hubble and Chandra are scheduled to look at, check what's in the sky over you, and move time up to 30 days either way. It runs in the browser at ${SITE}.

Links to the globe: ${SITE}/?sat=25544 opens the space station by its NORAD catalogue number, and ${SITE}/?craft=webb opens Webb.

## Stories

Long reads about the history of some spacecraft, with photos and sources.

${pages.map(({ story, url }) => `- [${story.title}](${url}): ${story.page.description}`).join("\n")}

## About

Made by James Cooks. The code is open source: https://github.com/JamesCooks589/apogee
`;
await writeFile(`${dist}llms.txt`, llms);

await rm(`${dist}story.html`);
await rm(`${web}dist-ssr`, { recursive: true, force: true });
console.log(`${pages.length} stories, sitemap.xml and llms.txt written`);
