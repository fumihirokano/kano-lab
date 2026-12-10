# Media archive updates

The source of truth is `assets/media.json`. Dates are written as YYYY-MM-DD, YYYY-MM or YYYY when only those details are confirmed, or `undated` if the source has no publication date. The bilingual topic appears in `topicJa` and `topicEn`. Use the original headline and publisher URL, or explicitly label a print-only record as `archive`; optional bilingual source notes describe indirect evidence or access limitations.

Kinds:
- `media`: editorial coverage, including journal news/highlights
- `broadcast`: television/radio coverage
- `press`: research institution or publisher announcement
- `repost`: clearly identified republication of a press release
- `archive`: documented print coverage with a confirming archive URL
- `outreach`: researcher's public-facing article
- `profile`: dated or undated researcher profile
- `activity`: verified lab activity/Instagram post (home feed only)

Add the verified item to the JSON, then run `node tools/render-media.mjs` from the repository. Commit JSON and generated HTML together. `node tools/render-media.mjs --check` verifies that generated pages are up to date. The home feed includes all records from the newest record's calendar year and the preceding year; the archive includes all media records, newest first.

External sources are opened only when a visitor selects a link. Do not embed third-party trackers or fetch social media content automatically.
