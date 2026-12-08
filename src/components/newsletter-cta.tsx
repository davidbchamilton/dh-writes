import { substackSubscribeUrl } from "@/lib/site";
import { Arrow, Button } from "./ui";

export function SubscribeButton({ variant }: { variant?: "primary" | "secondary" }) {
  return (
    <Button href={substackSubscribeUrl} data-analytics="substack" variant={variant}>
      Subscribe on Substack <Arrow diagonal />
    </Button>
  );
}

export function NewsletterCTA({ direct = false }: { direct?: boolean }) {
  if (direct) {
    return (
      <section className="newsletter-signup" aria-label="Book updates signup">
        <SubscribeButton />
        <p className="small-note">Book updates are sent through Substack. Unsubscribe at any time.</p>
      </section>
    );
  }
  return (
    <section className="newsletter-panel" aria-labelledby="newsletter-heading">
      <div>
        <p className="eyebrow">
          <span aria-hidden="true">✉</span> From the author’s desk
        </p>
        <h2 id="newsletter-heading">Be part of the story.</h2>
        <p>
          Follow the journey of <em>Bois</em>, a young adult fantasy rooted in
          Trinidad and Tobago folklore. Sign up for book news and writing updates
          from David Hamilton.
        </p>
      </div>
      <div className="newsletter-action">
        <SubscribeButton />
      </div>
    </section>
  );
}
