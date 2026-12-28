import Link from "next/link";
import { getJournalCover, getPublishedPosts } from "@/lib/journal";
import { pageMetadata, siteUrl } from "@/lib/site";
import { commentSlugs } from "@/lib/comments";
import { CommentCounts, CommentLink } from "@/components/comment-counts";
import { PostDate, readingTime } from "./editorial";
export async function generateMetadata() {
  const posts = await getPublishedPosts();
  return pageMetadata(
  "Journal",
  "/journal",
  "The journal of author David Hamilton.",
  posts.length === 0,
  );
}
export default async function JournalPage() {
  const posts = await getPublishedPosts();
  const covers = await Promise.all(posts.map(getJournalCover));
  return (
    <div className="journal-archive">
      <header className="journal-archiveHeader">
        <p className="journal-kicker">From the author’s desk</p>
        <h1>Journal</h1>
        <p>Stories behind the stories. Essays, field notes, and reflections on writing.</p>
      </header>
      {posts.length ? (
        <section aria-labelledby="journal-list-heading">
          <h2 id="journal-list-heading" className="sr-only">Published articles</h2>
          <CommentCounts slugs={commentSlugs(posts, siteUrl)}>
            {posts.map((post, index) => (
              <article className="journal-preview" key={post.slug}>
                <div>
                  <p className="journal-kicker">{post.category}</p>
                  <h2><Link href={`/journal/${post.slug}`} prefetch={false}>{post.title}</Link></h2>
                  <p className="journal-summary">{post.description}</p>
                  <p className="journal-metadata"><PostDate date={post.publishedAt} /><span aria-hidden="true"> · </span>{readingTime(post.source)} min read<CommentLink slug={post.slug} /></p>
                </div>
                {covers[index] && (
                  // Pre-encoded WebP, kept outside the client JavaScript path.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img {...covers[index]} alt={covers[index]?.alt ?? ""} className="journal-thumbnail" loading="lazy" decoding="async" />
                )}
              </article>
            ))}
          </CommentCounts>
        </section>
      ) : <p className="journal-empty">No articles have been published yet. Check back for new writing.</p>}
    </div>
  );
}
