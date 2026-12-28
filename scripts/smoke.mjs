import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import matter from "gray-matter";

const posts = (await Promise.all((await readdir("content/journal")).filter((file) => file.endsWith(".mdx")).map(async (file) => matter(await readFile(`content/journal/${file}`, "utf8")).data))).filter((post) => post.draft === false)
  .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
const indexablePaths = ["/", "/books", "/books/bois", "/about", "/contact", "/newsletter", "/privacy", ...(posts.length ? ["/journal"] : []), ...posts.map((post) => `/journal/${post.slug}`)];

const origin = process.argv[2] ?? "http://127.0.0.1:3100";
const subscribeHref = "https://davidhamiltonwrites.substack.com/subscribe";
const socaVideoCounts = new Map([
  ["the-top-100-soca-songs-of-the-2000s", 100],
  ["the-top-100-soca-songs-of-the-2010s", 101],
]);
const routes = [
  "/",
  "/books",
  "/books/bois",
  "/about",
  "/journal",
  "/newsletter",
  "/contact",
  "/privacy",
  ...posts.map((post) => `/journal/${post.slug}`),
];
let publicOrigin;

for (const route of routes) {
  const response = await fetch(new URL(route, origin));
  assert.equal(response.status, 200, `${route} must load`);
  const html = await response.text();
  if (route === "/") {
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
    if (canonical) publicOrigin = new URL(canonical[1]).origin;
  }
  assert.match(
    html,
    /<title>[^<]*David Hamilton/,
    `${route} needs a branded title`,
  );
  assert.match(html, /id="main-content"/, `${route} needs a main landmark`);
  const liveComments = publicOrigin === "https://davidhamiltonwrites.com";
  assert.doesNotMatch(html, /<script[^>]+src="https:\/\/cdn\.fastcomments\.com/, "comments must load on demand");
  assert.match(html, /property="og:image" content="[^"]*\.webp"/);
  if (route.startsWith("/journal/")) {
    assert.match(html, /class="prose journal-prose"/);
    assert.match(html, /property="og:type" content="article"/);
    const post = posts.find(post => route === `/journal/${post.slug}`);
    const discussion = liveComments && post.comments !== false;
    assert.equal(html.includes('href="#comments"'), discussion);
    assert.equal(html.includes('<section class="journal-discussion" id="comments"'), discussion);
    if (discussion) {
      assert.ok(html.indexOf('id="comments"') > html.indexOf('id="journal-subscribe-heading"'));
      assert.ok(html.indexOf('id="comments"') < html.indexOf('class="journal-endNavigation"'));
    }
    const videoCount = socaVideoCounts.get(post.slug);
    if (videoCount) {
      const videos = html.match(/<figure class="journal-video">.*?<\/figure>/gs) ?? [];
      assert.equal(videos.length, videoCount, `${route} must have a player for every video`);
      assert.equal((html.match(/<h3>/g) ?? []).length, 100);
      assert.doesNotMatch(html, /Listen on YouTube|journal-videoPreview/i);
      for (const video of videos) {
        const id = video.match(/href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/)?.[1];
        assert.ok(id, "the player needs its original YouTube link as a fallback");
        const iframe = video.match(/<iframe\b[^>]*>/)?.[0] ?? "";
        assert.ok(iframe.includes(`src="https://www.youtube-nocookie.com/embed/${id}"`));
        assert.match(iframe, /loading="lazy"/);
        assert.doesNotMatch(iframe, /autoplay/i);
        assert.match(iframe, /title="[^"]+"/);
      }
      assert.ok(html.includes(`<meta property="article:modified_time" content="${post.updatedAt}"`));
    }
    const escapeHtml = value => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    assert.ok(html.includes(`<meta name="twitter:title" content="${escapeHtml(post.title)}"`));
    assert.ok(html.includes(`<meta name="twitter:description" content="${escapeHtml(post.description)}"`));
    const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    if (publicOrigin) {
      assert.ok(jsonLd, `${route} needs article structured data`);
      const schema = JSON.parse(jsonLd);
      assert.equal(schema["@type"], "BlogPosting");
      assert.equal(schema.headline, post.title);
      assert.equal(schema.datePublished, post.publishedAt);
      assert.equal(schema.dateModified, post.updatedAt);
      assert.equal(schema.url, post.canonical ?? new URL(route, publicOrigin).href);
    } else assert.equal(jsonLd, undefined, "unconfigured previews omit production structured data");
    if (post.socialImage) {
      assert.ok(html.includes(`<meta property="og:image" content="${new URL(post.socialImage, publicOrigin ?? origin).href}"`) || !publicOrigin);
      const sharingImage = await fetch(new URL(post.socialImage, origin));
      assert.equal(sharingImage.status, 200);
      assert.match(sharingImage.headers.get("content-type"), /image\/webp/);
    }
    assert.doesNotMatch(html, /article layout will be implemented/);
    const cover = html.match(/<figure class="article-cover"><img[^>]*src="([^"]+)"/);
    if (cover) {
      const image = await fetch(new URL(cover[1], origin));
      assert.equal(image.status, 200);
      assert.match(image.headers.get("content-type"), /image\/webp/);
    }
  }
  if (route === "/journal" || route === "/") {
    for (const post of posts.slice(0, route === "/" ? 3 : undefined)) {
      assert.ok(html.includes(`href="/journal/${post.slug}"`));
      assert.equal(html.includes(`href="/journal/${post.slug}#comments"`), liveComments && post.comments !== false);
    }
  }
  assert.doesNotMatch(html, /href="#"/, `${route} must not contain fake links`);
  assert.doesNotMatch(html, /data-kit-embed=|[/.](?:kit|convertkit)\.com\//i, `${route} must be free of Kit links and embeds`);
  if (["/", "/newsletter", "/books/bois"].includes(route) || route.startsWith("/journal/")) {
    const subscribeLinks = html.match(/<a\b[^>]*\bdata-analytics="substack"[^>]*>/g) ?? [];
    assert.equal(subscribeLinks.length, route === "/" ? 2 : 1, `${route} needs its Substack signup buttons`);
    assert.ok(subscribeLinks.every((tag) => tag.includes(` href="${subscribeHref}"`)), `${route} needs the Substack signup destination`);
  }
  if (route === "/privacy") {
    assert.ok(html.includes('href="https://substack.com/privacy"'));
    assert.ok(html.includes('href="https://fastcomments.com/privacy-policy"'));
    assert.ok(html.includes('id="comments"'));
  }
  assert.doesNotMatch(
    html,
    /<form[\s>]/,
    `${route} must not present a fake form`,
  );
  if (route === "/") {
    const hero = html.match(/<img[^>]*>/)?.[0] ?? "";
    assert.match(hero, /fetchPriority="high"/i);
    assert.match(hero, /loading="eager"/);
    assert.match(hero, /width="1280" height="1920"/);
    assert.doesNotMatch(hero, /\/_next\/image\?/);
    const src = hero.match(/src="([^"]+)"/)?.[1];
    assert.ok(src?.endsWith(".webp"), "hero must use static WebP");
    const preload = html.match(/<link[^>]*as="image"[^>]*>/)?.[0] ?? "";
    assert.match(preload, /imageSrcSet=/i);
    assert.match(preload, /fetchPriority="high"/i);
    for (const [, candidate] of hero.matchAll(/([^\s",]+\.webp) \d+w/g)) {
      const image = await fetch(new URL(candidate, origin));
      assert.equal(image.status, 200);
      assert.match(image.headers.get("content-type"), /image\/webp/);
      assert.match(image.headers.get("cache-control"), /immutable/);
    }
  }
  if (indexablePaths.includes(route) && publicOrigin) {
    assert.doesNotMatch(response.headers.get("x-robots-tag") ?? "", /noindex/i);
    assert.match(html, /name="robots" content="index, follow"/);
    assert.doesNotMatch(html, /content="[^"]*noindex/);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
    assert.ok(canonical, `${route} needs its canonical URL`);
    assert.equal(new URL(canonical[1]).href, new URL(route, publicOrigin).href);
  } else if (route !== "/" || !publicOrigin) {
    assert.match(
      html,
      /name="robots" content="noindex, follow"/,
      `${route} must stay noindex while incomplete or unconfigured`,
    );
  }
  console.log(`PASS ${route}`);
}

for (const route of [
  "/journal/internal-example",
  "/journal/not-published",
  "/not-a-page",
]) {
  assert.equal(
    (await fetch(new URL(route, origin))).status,
    404,
    `${route} must not be public`,
  );
  console.log(`PASS ${route} → 404`);
}

const sitemap = await fetch(new URL("/sitemap.xml", origin));
assert.equal(sitemap.status, 200);
const sitemapXml = await sitemap.text();
assert.doesNotMatch(
  sitemapXml,
  /internal-example|not-published/,
);
if (publicOrigin) {
  for (const path of indexablePaths) {
    assert.ok(sitemapXml.includes(`<loc>${new URL(path, publicOrigin).href}</loc>`));
  }
  for (const post of posts) {
    assert.ok(sitemapXml.includes(`<lastmod>${post.updatedAt ?? post.publishedAt}</lastmod>`));
  }
} else {
  assert.doesNotMatch(sitemapXml, /<loc>/);
}
assert.equal((await fetch(new URL("/robots.txt", origin))).status, 200);
const og = await fetch(new URL("/opengraph-image.webp", origin));
assert.equal(og.status, 200);
assert.match(og.headers.get("content-type"), /image\/webp/);
const icon = await fetch(new URL("/icon.webp", origin));
assert.equal(icon.status, 200);
assert.match(icon.headers.get("content-type"), /image\/webp/);
console.log("PASS sitemap, robots, Open Graph image");
