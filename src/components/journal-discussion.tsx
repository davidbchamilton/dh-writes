"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FastCommentsProps } from "fastcomments-nextjs";
import { isCommentOrigin, journalOrigin, tenantId, threadId } from "@/lib/comments";
import { useThread } from "./comment-counts";

const options: FastCommentsProps = {
  tenantId,
  hasDarkBackground: false,
  wrap: false,
  countAll: true,
  // Clear the dashboard's legacy "Show [count] comments" label as well as
  // the newer toggle so readers can write their first comment immediately.
  hideCommentsUnderCountTextFormat: "",
  useShowCommentsToggle: false,
  allowAnon: false,
  disableEmailInputs: false,
  hideAvatars: true,
  disableProfiles: true,
  showBadgesInTopBar: false,
  voteStyle: 1, // Heart
  noImageUploads: false, // FastComments requires this for the GIF picker.
  gifRating: "pg-13",
  pageReactConfig: {
    showUsers: false,
    reacts: ["love", "applause", "laugh", "thinking"].map(id => ({
      id, src: `${journalOrigin}/images/reactions/${id}.webp`,
    })),
  },
  // The widget lives in its own iframe, outside the journal stylesheet.
  customCSS: `
    :root{--fc-input-border-color:#b9beb7;--fc-input-border-color-focus:#3a4f36;
      --fc-input-border-radius:3px;--fc-input-border-start-start-radius:3px}
    .fast-comments{color:#242424;font-size:14px}
    .fast-comments .page-reacts{justify-content:flex-start;margin:10px 0 0;gap:12px}
    .fast-comments .page-react{margin:0;min-width:44px}
    .fast-comments .page-react img{width:36px;height:36px}
    .fast-comments .comment-reply.root{padding:0}
    .fast-comments .toolbar :is(.img-up,.code,.s,.ul){display:none}
    .fast-comments .user-info-input button.fast-comments-reply{background:#3a4f36;border-radius:3px}
    .fast-comments input,.fast-comments textarea{font-size:16px}
    .fast-comments .comment-text{font:17px/1.6 Georgia,serif}
    .fast-comments a{color:#3a4f36}
    .fast-comments .badges{display:none}
  `,
};

type Widget = typeof import("fastcomments-nextjs").FastComments;

export function JournalDiscussion({ slug, title }: { slug: string; title: string }) {
  const thread = useThread(slug);
  const target = useRef<HTMLElement>(null);
  const [Widget, setWidget] = useState<Widget>();
  const [state, setState] = useState<"waiting" | "ready" | "failed">("waiting");
  const enabled = Boolean(thread);

  useEffect(() => {
    if (!enabled || !target.current || !isCommentOrigin(window.location.origin)) return;
    let cancelled = false;
    let timer: number;
    let observer: IntersectionObserver | undefined;
    function load() {
      observer?.disconnect();
      timer = window.setTimeout(() => {
        setState(current => current === "ready" ? current : "failed");
      }, 15000);
      import("fastcomments-nextjs")
        .then(({ FastComments }) => { if (!cancelled) setWidget(() => FastComments); })
        .catch(() => { if (!cancelled) setState("failed"); });
    }
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) load();
      }, { rootMargin: "500px" });
      observer.observe(target.current);
    } else load();
    return () => {
      cancelled = true;
      observer?.disconnect();
      window.clearTimeout(timer);
    };
  }, [enabled]);

  if (!thread) return null;
  const url = threadId(slug);
  return (
    <section ref={target} className="journal-discussion" id="comments" aria-labelledby="comments-heading">
      <h2 id="comments-heading">Join the Conversation</h2>
      <p>I review your first comment before it appears. <Link href="/privacy#comments" prefetch={false}>Comment privacy</Link></p>
      {state === "failed" ? (
        <p role="status">Comments couldn’t load. <button type="button" onClick={() => window.location.reload()}>Reload the page</button> to try again.</p>
      ) : (
        <>
          {state === "waiting" && <p role="status">Loading comments… <noscript>Enable JavaScript to join the discussion.</noscript></p>}
          {Widget && <Widget {...options} urlId={url} url={url} pageTitle={title}
            onRender={() => setState("ready")}
            commentCountUpdated={count => thread.update(slug, count)} />}
        </>
      )}
    </section>
  );
}
