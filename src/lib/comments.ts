import type { JournalPost } from "./journal";

export const tenantId = "avebN2q7KFY";
export const journalOrigin = "https://davidhamiltonwrites.com";

export function commentSlugs(posts: Pick<JournalPost, "slug" | "draft" | "comments">[], siteUrl?: URL) {
  if (siteUrl?.origin !== journalOrigin) return [];
  return posts.filter(post => !post.draft && post.comments !== false).map(post => post.slug);
}

export function isCommentOrigin(origin: string) {
  return origin === journalOrigin || origin === "https://www.davidhamiltonwrites.com";
}

// Use the same ID for counts, reactions and replies, regardless of tracking links or host.
export function threadId(slug: string) {
  return `${journalOrigin}/journal/${slug}`;
}

export async function fetchCounts(slugs: string[], signal: AbortSignal) {
  const endpoint = new URL(`https://fastcomments.com/widgets/comment-count-bulk/${tenantId}`);
  endpoint.searchParams.set("urlIds", slugs.map(threadId).join(","));
  const response = await fetch(endpoint, { signal, credentials: "omit", referrerPolicy: "origin" });
  if (!response.ok) throw new Error("Comment counts unavailable");
  const { status, counts } = await response.json();
  if (status !== "success" || !counts || typeof counts !== "object" || Array.isArray(counts)) {
    throw new Error("Invalid comment counts");
  }
  // FastComments omits threads with zero comments from a successful response.
  return Object.fromEntries(slugs.map(slug => {
    const count = counts[threadId(slug)] ?? 0;
    if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid comment count");
    return [slug, count as number];
  }));
}
