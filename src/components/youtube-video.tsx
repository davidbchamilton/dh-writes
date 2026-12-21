export function YouTubeVideo({ id, title }: { id: string; title: string }) {
  const watchUrl = `https://www.youtube.com/watch?v=${id}`;

  return (
    <figure className="journal-video">
      <iframe
        className="journal-videoFrame"
        title={title}
        src={`https://www.youtube-nocookie.com/embed/${id}`}
        loading="lazy"
        allow="encrypted-media; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <figcaption>
        <a href={watchUrl} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${title} on YouTube`}>
          Watch on YouTube
        </a>
      </figcaption>
    </figure>
  );
}
