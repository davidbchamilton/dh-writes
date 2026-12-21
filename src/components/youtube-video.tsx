"use client";

import { useState, type MouseEvent } from "react";

export function YouTubeVideo({ id, title }: { id: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;

  function play(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setPlaying(true);
  }

  return (
    <figure className="journal-video">
      {playing ? (
        <>
          <iframe
            className="journal-videoFrame"
            title={title}
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            ref={(frame) => { frame?.focus({ preventScroll: true }); }}
          />
          <figcaption>
            <a href={watchUrl} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${title} on YouTube`}>
              Watch on YouTube
            </a>
          </figcaption>
        </>
      ) : (
        <a
          className="journal-videoPreview"
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Play ${title}`}
          onClick={play}
        >
          {/* YouTube supplies the WebP thumbnail directly. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`https://i.ytimg.com/vi_webp/${id}/hqdefault.webp`}
            alt=""
            width={480}
            height={360}
            loading="lazy"
            decoding="async"
            onError={(event) => { event.currentTarget.style.visibility = "hidden"; }}
          />
          <span className="journal-videoPlay" aria-hidden="true">Play video</span>
        </a>
      )}
    </figure>
  );
}
