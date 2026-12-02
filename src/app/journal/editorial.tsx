import Link from "next/link";
import { substackUrl } from "@/lib/site";

// Count visible prose, excluding MDX imports, tags, link destinations and code.
// 225 words per minute is a deliberately unhurried estimate for literary prose.
export function readingTime(source: string) {
  const prose = source
    .replace(/^\s*(?:import|export)\s.*$/gm, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
  return Math.max(1, Math.ceil((prose.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu)?.length ?? 0) / 225));
}

export function PostDate({ date }: { date: string }) {
  return <time dateTime={date}>{new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date))}</time>;
}

export function JournalSubscription() {
  return (
    <section className="journal-subscription" aria-labelledby="journal-subscribe-heading">
      <h2 id="journal-subscribe-heading">Enjoyed this article?</h2>
      <p>Subscribe for free to receive new posts, book updates and insights into my writing journey.</p>
      {substackUrl ? (
        <a className="journal-subscribeButton" href={substackUrl.href} data-analytics="substack">Subscribe for free</a>
      ) : (
        <Link className="journal-subscribeButton" href="/newsletter" prefetch={false}>Get book updates</Link>
      )}
    </section>
  );
}
