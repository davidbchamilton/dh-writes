import type { JournalPost } from "./journal";
import { site } from "./site";

type ArticleImage = { src: string; width: number; height: number; alt: string };

export function journalStructuredData(post: JournalPost, origin: URL | undefined, image?: ArticleImage) {
  if (!origin) return undefined;
  const url = post.canonical ?? new URL(`/journal/${post.slug}`, origin).href;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    headline: post.title,
    description: post.description,
    author: { "@type": "Person", name: site.name, url: new URL("/", origin).href },
    datePublished: post.publishedAt,
    ...(post.updatedAt ? { dateModified: post.updatedAt } : {}),
    articleSection: post.category,
    inLanguage: "en-TT",
    ...(image ? { image: { "@type": "ImageObject", url: new URL(image.src, origin).href, width: image.width, height: image.height, caption: image.alt } } : {}),
  };
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
