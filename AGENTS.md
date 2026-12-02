# Website asset and performance rules

- Use `.webp` for all new or modified website images, including artwork,
  favicons, social sharing images, and reference image masters. Convert images
  before adding them; do not introduce JPEG, PNG, GIF, or SVG image files.
- Preserve artwork masters as lossless WebP in `references/`. Generate deployed
  derivatives from those masters, rather than recompressing smaller derivatives.
- For the hero, run `npm run images:generate` after changing its master. Keep
  responsive candidates, intrinsic dimensions, accurate `sizes`, and one matching
  high-priority responsive preload. Serve these pre-encoded assets directly.
- Run `npm run images:social` after editing the social image generator. Keep
  its shared alt text in `src/lib/site.ts` accurate.
- Keep images out of the critical JavaScript path. Avoid automatic route
  prefetches from shared navigation and retain deferred analytics loading.
- Historical files inside the original ZIP archive, its ignored `references/stitch/`
  extraction, and ignored QA screenshots
  are archival material, not website assets. Do not rewrite archives to satisfy
  the website format rule.
- Validate with `npm test`, `npm run typecheck`, `npm run build`, and the
  production smoke checks. Report measured savings separately from Lighthouse
  scores; do not claim that a collapsed audit is fixed without a fresh trace.
- When a page is ready for search, remove its placeholder metadata flag and add
  its path to `indexablePaths` in `src/lib/site.ts`. Keep empty/draft pages excluded.
  Verify both configured-production and unconfigured-preview indexing behavior.

# Journal SEO and publication rules

- Apply these rules to every new or migrated article in `content/journal/`.
  Follow the frontmatter example and publication checklist in `README.md`.
- Give each article a specific title, an accurate description, a category, and
  a lowercase kebab-case slug matching its filename. Keep `draft: true` until
  the writing, metadata, links, and images are ready for publication.
- Use the actual original publication date for `publishedAt`, including migrated
  articles. Add `updatedAt` only for an actual substantive revision, on or after
  `publishedAt`; never reset the publication date or advance update dates merely
  because of a build or deployment. Do not invent missing dates.
- Supply approved article-specific WebP artwork using `socialImage` and
  descriptive `socialAlt`, or use the article's `coverImage` and `coverAlt` as
  the sharing fallback. Cover and sharing artwork may use the same file. Flag
  missing artwork rather than treating the generic book-promotion image as
  completed article SEO. Preserve lossless WebP masters in `references/`, read
  real dimensions, and do not let image generators overwrite supplied artwork.
- Keep Open Graph and Twitter/X titles, descriptions, image URLs, alt text,
  and dimensions specific to the article. Generate these through the shared
  journal metadata code; do not inherit unrelated site-wide book copy.
- Use the shared `BlogPosting` JSON-LD helper. Its headline, description, author,
  canonical URL, publication/update dates, and representative image must agree
  with the article and metadata. Escape JSON-LD safely; do not add duplicate
  handwritten schema blocks to individual MDX files.
- In production, set `NEXT_PUBLIC_SITE_URL` to
  `https://davidhamiltonwrites.com` before building. Let journal routes generate
  self-referencing canonicals by default; set the optional `canonical` field
  only for an intentional, confirmed override. Unconfigured previews must
  remain noindex with no production canonical or production JSON-LD.
- When publishing, register the completed path in `indexablePaths` as required
  above. Published MDX drives sitemap article entries: keep each URL unique,
  exclude drafts, and use `updatedAt ?? publishedAt` for sitemap `lastmod`.
  Confirm the article is discoverable from the journal and homepage previews.
- Validate with the required tests, typecheck, build, and production smoke
  checks, including configured-production and unconfigured-preview behavior.
  Verify rendered sharing tags, valid JSON-LD, the selected WebP resource,
  publication/update dates, canonical, robots rules, and sitemap entry.
- For migrations, activate a permanent redirect on the old host only after the
  new article returns 200 and is indexable. Redirect the exact old article URL
  directly to the new article, including old links with tracking parameters;
  verify the HTTP status and destination. Keep the existing sitemap URL stable.
