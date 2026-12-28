"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type PropsWithChildren } from "react";
import { fetchCounts, isCommentOrigin } from "@/lib/comments";

const Counts = createContext<{
  slugs: string[];
  counts: Record<string, number>;
  update: (slug: string, count: number) => void;
} | null>(null);

// Keep the fragment target in the production HTML. A copy served on a preview
// host must never contact the live tenant, even with a production build.
const subscribe = () => () => {};
const liveHost = () => isCommentOrigin(window.location.origin);
const server = () => true;

export function CommentCounts({ slugs, children }: PropsWithChildren<{ slugs: string[] }>) {
  const live = useSyncExternalStore(subscribe, liveHost, server);
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!liveHost() || !slugs.length) return;
    const controller = new AbortController();
    function load() {
      fetchCounts(slugs, controller.signal)
        .then(result => setCounts(current => ({ ...result, ...current })))
        .catch(() => { /* Keep a usable Comments link when counts are unavailable. */ });
    }
    if (document.readyState === "complete") load();
    else window.addEventListener("load", load, { once: true });
    return () => {
      controller.abort();
      window.removeEventListener("load", load);
    };
  }, [slugs]);

  function update(slug: string, count: number) {
    setCounts(current => ({ ...current, [slug]: count }));
  }
  return <Counts.Provider value={live ? { slugs, counts, update } : null}>{children}</Counts.Provider>;
}

export function useThread(slug: string) {
  const context = useContext(Counts);
  return context?.slugs.includes(slug) ? context : null;
}

export function CommentLink({ slug, article = false }: { slug: string; article?: boolean }) {
  const thread = useThread(slug);
  if (!thread) return null;
  const count = thread.counts[slug];
  const label = count === undefined ? "Comments" : `${count} ${count === 1 ? "comment" : "comments"}`;
  return (
    <span className="comment-link">
      <span aria-hidden="true"> · </span>
      {article ? <a href="#comments">{label}</a> :
        <Link href={`/journal/${slug}#comments`} prefetch={false}>{label}</Link>}
    </span>
  );
}
