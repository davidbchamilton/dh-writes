import { notFound } from "next/navigation";
import Link from "next/link";
import { JournalSubscription, PostDate, readingTime } from "../editorial";
import { YouTubeVideo } from "@/components/youtube-video";
import { CommentCounts, CommentLink } from "@/components/comment-counts";
import { JournalDiscussion } from "@/components/journal-discussion";
import { commentSlugs } from "@/lib/comments";
import { getJournalCover, getJournalSocialImage, getPublishedPosts } from "@/lib/journal";
import { compileLocalMdx } from "@/lib/mdx";
import { pageMetadata, site, siteUrl, socialImage } from "@/lib/site";
import { journalStructuredData, serializeJsonLd } from "@/lib/journal-seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export async function generateStaticParams() {
  return (await getPublishedPosts()).map(({ slug }) => ({ slug }));
}

async function findPost(params: Props["params"]) {
  const { slug } = await params;
  const post = (await getPublishedPosts()).find((post) => post.slug === slug);
  if (!post) notFound();
  return post;
}

export async function generateMetadata({ params }: Props) {
  const post = await findPost(params);
  const base = pageMetadata(
    post.title,
    `/journal/${post.slug}`,
    post.description,
  );
  const sharingImage = await getJournalSocialImage(post);
  const image = sharingImage
    ? { url: sharingImage.src, width: sharingImage.width, height: sharingImage.height, alt: sharingImage.alt }
    : socialImage;
  return {
    ...base,
    ...(post.canonical ? { alternates: { canonical: post.canonical } } : {}),
    openGraph: {
      ...base.openGraph,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [site.name],
      ...(post.canonical ? { url: post.canonical } : {}),
      images: [image],
    },
    twitter: { card: "summary_large_image" as const, title: post.title, description: post.description, images: [image] },
  };
}

export default async function JournalArticle({ params }: Props) {
  const post = await findPost(params);
  const [Content, cover] = await Promise.all([compileLocalMdx(post.source), getJournalCover(post)]);
  const sharingImage = await getJournalSocialImage(post);
  const structuredData = journalStructuredData(post, siteUrl, sharingImage);
  return (
    <CommentCounts key={post.slug} slugs={commentSlugs([post], siteUrl)}>
      <div className="journal-readingColumn">
        <Link href="/journal" prefetch={false} className="journal-back">Back to Journal</Link>
        <article aria-labelledby="article-title">
          {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />}
          <header className="journal-articleHeader">
            <p className="journal-kicker">{post.category}</p>
            <h1 id="article-title">{post.title}</h1>
            <p className="journal-subtitle">{post.description}</p>
            <div className="journal-byline">
              <p>{site.name}</p>
              <p className="journal-metadata"><PostDate date={post.publishedAt} /><span aria-hidden="true"> · </span>{readingTime(post.source)} min read<CommentLink slug={post.slug} article /></p>
              {post.updatedAt && <p className="journal-metadata">Updated <PostDate date={post.updatedAt} /></p>}
            </div>
          </header>
          {cover && (
            <figure className="article-cover">
              {/* Pre-encoded local WebP; native image keeps the article server rendered. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img {...cover} alt={cover.alt} loading="eager" fetchPriority="high" decoding="async" />
            </figure>
          )}
          <div className="prose journal-prose">
            <Content components={{ YouTubeVideo }} />
          </div>
        </article>
        <JournalSubscription />
        <JournalDiscussion key={post.slug} slug={post.slug} title={post.title} />
        <nav className="journal-endNavigation" aria-label="Article navigation"><Link href="/journal" prefetch={false}>Back to Journal</Link></nav>
      </div>
    </CommentCounts>
  );
}
