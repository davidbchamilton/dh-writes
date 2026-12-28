import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { CommentCounts, CommentLink } from "../src/components/comment-counts";
import { JournalDiscussion } from "../src/components/journal-discussion";
import { commentSlugs, fetchCounts, isCommentOrigin, journalOrigin, threadId } from "../src/lib/comments";
import { parsePost } from "../src/lib/journal";

const site = new URL(journalOrigin);
const post = { slug: "first-post", draft: false };

test("discussions require both a production build origin and a live browser origin", () => {
  assert.deepEqual(commentSlugs([post]), []);
  assert.deepEqual(commentSlugs([post], new URL("https://preview.example.com")), []);
  assert.deepEqual(commentSlugs([post, { slug: "draft", draft: true }], site), [post.slug]);
  for (const origin of ["http://localhost:3000", "https://preview.example.com", journalOrigin + ".example.com"]) {
    assert.equal(isCommentOrigin(origin), false);
  }
  assert.ok(isCommentOrigin(journalOrigin));
  assert.ok(isCommentOrigin("https://www.davidhamiltonwrites.com"));
});

test("comments default on and can be disabled per article with a boolean", () => {
  const source = '---\ntitle: Test\nslug: first-post\ndraft: false\npublishedAt: "2026-01-01"\ncategory: Test\ndescription: Test\n';
  const parse = (field: string) => parsePost(source + field + "\n---\nBody", "first-post.mdx");
  assert.deepEqual(commentSlugs([parse("")], site), [post.slug]);
  assert.deepEqual(commentSlugs([parse("comments: true")], site), [post.slug]);
  assert.deepEqual(commentSlugs([parse("comments: false")], site), []);
  assert.throws(() => parse('comments: "false"'), /comments/);
});

test("the comment link and fragment target are gated together without embedding scripts", () => {
  function render(slugs: string[]) {
    const content = createElement("div", null,
      createElement(CommentLink, { slug: post.slug }),
      createElement(JournalDiscussion, { slug: post.slug, title: "First" }));
    return renderToStaticMarkup(createElement(CommentCounts, { slugs }, content));
  }
  assert.equal(render([]), "<div></div>");
  const live = render([post.slug]);
  assert.match(live, /href="\/journal\/first-post#comments"/);
  assert.match(live, /id="comments"/);
  assert.doesNotMatch(live, /<iframe|<script|cdn\.fastcomments/);
});

test("counts use one public request with the same stable IDs as the widget", async t => {
  const id = threadId(post.slug);
  assert.equal(id, "https://davidhamiltonwrites.com/journal/first-post");
  const fetch = t.mock.method(globalThis, "fetch", async (url: URL, init: RequestInit) => {
    assert.equal(url.origin + url.pathname, "https://fastcomments.com/widgets/comment-count-bulk/avebN2q7KFY");
    assert.equal(url.searchParams.get("urlIds"), [id, threadId("other")].join(","));
    assert.equal(init.credentials, "omit");
    return Response.json({ status: "success", counts: { [id]: 5 } });
  });
  const counts = await fetchCounts([post.slug, "other"], new AbortController().signal);
  assert.equal(fetch.mock.callCount(), 1);
  assert.deepEqual(counts, { "first-post": 5, other: 0 });
});

test("failed count requests do not present an invented zero", async t => {
  t.mock.method(globalThis, "fetch", async () => Response.json({ status: "failed" }));
  await assert.rejects(fetchCounts([post.slug], new AbortController().signal), /Invalid comment counts/);
});

test("each page reaction has a WebP master and a small square derivative", async () => {
  for (const name of ["love", "applause", "laugh", "thinking"]) {
    const master = await sharp(`references/reaction-${name}-master.webp`).metadata();
    const icon = await sharp(`public/images/reactions/${name}.webp`).metadata();
    assert.equal(master.format, "webp");
    assert.ok(master.width > icon.width);
    assert.deepEqual([icon.format, icon.width, icon.height], ["webp", 96, 96]);
  }
});
