# SCIEnT Assistant V2

## Activate only after review
Existing flags remain opt-in; set server-only environment variables and restart:
```env
SCIENT_ASSISTANT_ENABLED=true
SCIENT_PUBLIC_DATA_ENABLED=true
SCIENT_LLM_ENABLED=true
GROQ_API_KEY=<newly rotated key>
GROQ_MODEL=openai/gpt-oss-20b
SCIENT_LLM_DAILY_LIMIT=400
```
Never commit actual credentials. Groq model and free limits are configurable and need verification in the account console. If the LLM flag or key is absent, the assistant works without cloud AI. If public-data flag is absent, it does not access dynamic lists. The server itself still requires the normal website backend configuration. Development CRA proxy targets port 5000; start backend with PORT=5000 or use the existing deployment routing.

## Knowledge and privacy
Static curated public content is expanded and indexed with lexical relevance. Groq selects only approved static evidence IDs; the server validates IDs and returns the corresponding predetermined text, not generated prose. No tools, arbitrary URLs, admin data, model-written claims, or credentials are exposed. The model sees only the question and selected static public text, never raw API responses or roster names. Simple privacy filtering is heuristic and cannot detect all personal information; maintainers must review Groq retention/processing terms and obtain institutional approval before enabling. The UI warns visitors not to submit personal information.

Public roster, inventory and club lists optionally come from the existing public GET endpoints on loopback, no new DB driver or private database credentials. Only explicit field projections are retained, cached for ten minutes, with timeouts and bounded response size. The public Team page itself has a cached/mock fallback; this assistant does not index mock team records. Existing public API can itself return local fallback data, so results say latest published roster retrieved, not independently verified office holders. Counts deduplicate names, exclude faculty and facility staff, and default to latest published team year. Four student domains are defined in the public team structure; Core is separate. Public list reads still cause ordinary backend queries on cache misses and must be authorized by maintainers. No direct user DB access. Project detail and other dynamic pages are not comprehensively indexed yet.

## Security and capacity
Existing rate limiting and session expiry remain; missing evidence no longer closes chats. High-risk heuristic requests still terminate sessions and cause a 60-second IP cooldown. Only safe topic labels are kept for follow-ups. Groq defaults to 400 requests per UTC day, 10/minute, two concurrent calls, 4.5s timeout, cache and backoff; provider quotas can be lower, and process-local budgets reset at restart. No billable fallback or automatic local inference. Use infrastructure-level limits for multiple replicas. Existing reverse-proxy trust configuration and shared-IP effects require review. No assistant request transcript logging, but check surrounding proxy/service logs. This shares the existing Express process, not an OS isolation boundary. Model relevance is not guaranteed; displayed answers are sourced but may be mismatched. No claim of calibrated probabilities or perfect security.

## Test before release
```sh
node --test server/assistant/engine.test.js server/assistant/v2.test.js
node --test server/assistant/router.test.js
npm run build
```
Run browser smoke tests at desktop/mobile widths, enable public data only against approved public endpoints, test historical years and live API failure, and check Groq availability/quota with a newly rotated key in a private server environment. Review all static knowledge and live field projections. See repository history for V1 design. 
