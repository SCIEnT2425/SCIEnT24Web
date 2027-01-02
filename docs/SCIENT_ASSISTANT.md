# SCIEnT Assistant V1

A read-only, deterministic assistant for approved public SCIEnT website text. It has no LLM, no embeddings or GPU, no external AI service, no extra dependencies and no assistant DB queries. It matches curated aliases exactly or uses conservative token overlap. Responses are predetermined evidence-backed text, not generated text. Confidence reflects match/evidence type, not a calibrated probability or freshness guarantee.

## Review and activate

The assistant is disabled by default. Set `SCIENT_ASSISTANT_ENABLED=true` in the existing **server-only** environment configuration to enable it. Restart the backend after changing the environment setting. Remove the setting or set it to false to disable the API and hide the launcher on the next page load. There is no change to the existing authentication system or database. The UI is mounted only in the existing public SiteLayout, not standalone legacy routes or admin pages. Requests use the same-origin CRA proxy in development (server port 5000 to match the existing root package.json) or the existing `/api` reverse proxy in production. Verify this mapping in your deployment. If the site is hosted at a subpath, adapt source paths and endpoint paths before enabling.

Local setup from repository root (after installing existing dependencies):

```powershell
# Terminal 1: server
cd server
$env:PORT='5000'
$env:SCIENT_ASSISTANT_ENABLED='true'
npm start
# Terminal 2: root frontend
npm start
```

The existing app still requires its normal MongoDB configuration to start. Never commit a `.env` or use production database credentials for local testing. The assistant does not introduce any new credential. A developer may test the router without MongoDB using the integration test below.

## Tests

```sh
node --test server/assistant/engine.test.js
node --test server/assistant/router.test.js
npm run build
```

The second test needs the existing server dependencies installed. Run the full build, mobile and desktop smoke tests and site regression checks before deployment. Test navigation, source links, keyboard operation, screen readers, reduced motion, narrow screens, and verify the widget does not overlay existing important controls. Test the actual production reverse proxy using multiple independent visitors. Check that requests are not logged by the upstream proxy or monitoring stack if privacy policy disallows transcripts.

## Knowledge review

The snapshot is a hand-curated subset of text reviewed from upstream source files (not a live scrape or a complete site index). The public pages and source data used for the factual entries are:
- Home: `src/features/home/content.js`, `src/features/home/ScrollStage.jsx`, `src/features/home/LandingFaq.jsx`.
- INVENTIVE: `src/features/inventive/components/FAQSection.jsx`.
- Contrive: `src/features/contrive/components/FAQ.jsx` (2025 FAQ, treated historically).
- Open House: `src/features/openhouse/pages/about.jsx` (2026 dates treated historically).
- Workshops: `src/pages/Workshops.jsx` (2026 workshop, treated historically; no personal contact details or form endpoints copied).
- Faculty Connect: `src/features/faculty-connect/ComingSoon.jsx`.
- Navigation: public routes from `src/App.js`.

Review all knowledge entries in `server/assistant/knowledge.js` against the **live approved site** before enabling. Re-review each time source pages change, especially dates, availability and recruitment. No student phone numbers, student IDs, private data or source code excerpts are indexed. The institutional mailbox is included because it appears in the homepage FAQ. Live club and project listings and live equipment availability are not available to the assistant; the links only navigate to the public pages. No automatic knowledge ingestion or source synchronization is included. Add entries only after review; add aliases and test cases for each new entry.

## Threat model and limits

- No LLM prompt execution or remote model calls. Requests cannot cause the assistant to execute commands or choose arbitrary source links. The engine never reflects question text back in its API answer. React renders text normally (no raw HTML). The browser displays the user's own question locally; messages are not persisted by this feature.
- The router accepts only small JSON requests, limits question length, blocks browser cross-site requests with Fetch Metadata, and uses random session tokens tied to a process-local HMAC of the request IP. No arbitrary URLs or DB connection are accepted. Rate limiting is 30 requests per minute per observed IP. High-risk requests close the session and trigger a 60-second IP cooldown; five consecutive insufficient answers also close the session. Closed sessions remain closed until expiration. Sessions expire after 20 minutes of inactivity. Maps have fixed capacity; at capacity requests fail closed rather than allocate without limit. No chat transcripts are stored on the server. HMAC IP identifiers and session metadata exist temporarily in memory.
- Filtering is heuristic and not a comprehensive sensitive-topic classifier. It can miss obfuscated words, multilingual queries or unusual wording, and can block benign questions. The predetermined public answer allowlist is the primary protection; filtering is secondary. No absolute security guarantee. This feature shares the existing Express process, so it is not an OS-level isolation boundary; for stricter isolation deploy it as a separate service without DB credentials after infrastructure review.
- Rate limiting is process-local and resets when the server restarts; it does not coordinate multiple replicas. `req.ip` follows the existing Express trust proxy configuration. Behind a reverse proxy, all visitors may appear to have the same IP. Do not enable unrestricted `trust proxy`; configure trusted proxy hops/addresses according to deployment, verify spoofing resistance and NAT/shared-IP effects, and use infrastructure rate limiting or a shared limiter before high-traffic deployment. Shared IP cooldowns can affect innocent users. The feature intentionally fails closed at capacity. Reverse proxy and global infrastructure limits still matter for floods. Browser Fetch Metadata is not an authentication mechanism.
- Future database integration must use authorization-checked, narrowly scoped read APIs. Do not give a language model direct credentials or arbitrary queries. Optional external LLM is NOT implemented in V1; adding one would require a separate security and privacy review.
