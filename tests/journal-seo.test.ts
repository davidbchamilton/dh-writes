import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { getPublishedPosts, parsePost } from "../src/lib/journal";
import { journalStructuredData, serializeJsonLd } from "../src/lib/journal-seo";
import Article, { generateMetadata } from "../src/app/journal/[slug]/page";
import sitemap from "../src/app/sitemap";
import { siteUrl } from "../src/lib/site";

const slug = "the-top-100-soca-songs-of-the-2000s";
const revisionDate = "2026-12-20";

test("article sharing metadata overrides site-wide book defaults using the selected article artwork", async () => {
  const metadata = await generateMetadata({ params: Promise.resolve({ slug }) });
  assert.equal(metadata.twitter.title, "The Top 100 Soca Songs of the 2000s");
  assert.equal(metadata.twitter.card, "summary_large_image");
  assert.equal(metadata.openGraph.publishedTime, "2024-07-25");
  assert.equal(metadata.openGraph.modifiedTime, revisionDate);
  assert.deepEqual(metadata.twitter.images, metadata.openGraph.images);
  assert.equal(metadata.openGraph.images[0].url, "/images/journal/TOP100of2000-0smaller1.webp");
  assert.equal(metadata.openGraph.images[0].width, 600);
  assert.equal(metadata.openGraph.images[0].height, 600);
});

test("published and modified dates remain distinct in markup and sitemap, with preview indexing disabled", async () => {
  const html = renderToStaticMarkup(await Article({ params: Promise.resolve({ slug }) }));
  assert.match(html, /dateTime="2024-07-25"/i);
  assert.ok(html.includes(`Updated <time dateTime="${revisionDate}"`));
  const serialized = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)?.[1];
  const entries = await sitemap();
  if (siteUrl) {
    assert.ok(serialized);
    const schema = JSON.parse(serialized);
    assert.equal(schema["@type"], "BlogPosting");
    assert.equal(schema.datePublished, "2024-07-25");
    assert.equal(schema.dateModified, revisionDate);
    assert.equal(schema.url, new URL(`/journal/${slug}`, siteUrl).href);
    assert.equal(schema.mainEntityOfPage["@id"], schema.url);
    assert.equal(schema.author.name, "David Hamilton");
    assert.equal(schema.image.url, new URL("/images/journal/TOP100of2000-0smaller1.webp", siteUrl).href);
    assert.equal(entries.find(entry => entry.url === schema.url)?.lastModified, revisionDate);
  } else {
    assert.equal(serialized, undefined);
    assert.deepEqual(entries, []);
  }
});

test("JSON-LD escapes closing script content and never invents a production origin", async () => {
  const post = (await getPublishedPosts()).find(post => post.slug === slug)!;
  assert.equal(journalStructuredData(post, undefined), undefined);
  const data = journalStructuredData({ ...post, title: '</script><script>alert("x")</script>' }, new URL("https://example.com"));
  const encoded = serializeJsonLd(data);
  assert.ok(!encoded.includes("<"));
  assert.equal(JSON.parse(encoded).headline, data?.headline);
});

test("optional update dates reject impossible dates and dates before publication", () => {
  const fixture = (updatedAt: string) => `---\ntitle: Test\nslug: test\ndescription: Test\ncategory: Music\npublishedAt: "2024-07-25"\nupdatedAt: "${updatedAt}"\ndraft: true\n---\nTest`;
  for (const value of ["2026-02-30", "2023-01-01", "not-a-date"])
    assert.throws(() => parsePost(fixture(value), "test.mdx"), /updatedAt/);
  assert.equal(parsePost(fixture("2026-12-02"), "test.mdx").updatedAt, "2026-12-02");
});
