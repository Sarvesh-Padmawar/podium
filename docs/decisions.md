# Architecture Decisions

## 1. Health check development routing

Decision: Use the Vite proxy for `/api` requests in development.

Reason: The browser uses relative API paths such as `/api/v1/health`, while Vite forwards those requests to the Express server on port 5000.

Alternative rejected: Calling `http://localhost:5000` directly from the browser. CORS still remains configured for deployed clients and direct API consumers, but a proxy makes local development simpler.

## 2. JWT transport and client persistence

Decision: Send JWTs in the `Authorization: Bearer` header and persist them in browser localStorage for this phase.

Reason: The Vite proxy makes local API calls same-origin, while Vercel and Render may use separate production origins. An explicit authorization header works across those origins with CORS and is not automatically attached to cross-site requests.

Alternative rejected: An HttpOnly cookie is less accessible to injected JavaScript, but the separate production hosts require cross-site cookie settings and can be affected by third-party-cookie restrictions; cookie authentication also requires CSRF protections. Revisit cookies with a same-site production domain or proxy.

Trade-off: A successful XSS could read a localStorage token. Logout removes the browser's copy but does not revoke already-issued stateless JWTs before expiry.

## 3. Authentication data and public user responses

Decision: Hash passwords with bcryptjs, normalize email and handle to lowercase, and use unique MongoDB indexes for both fields. Auth responses expose only the user id, handle, avatar seed, introvert mode, and creation time; email and password hash are not part of the public-user serializer.

Reason: Lowercase normalization makes uniqueness consistent, bcrypt stores a one-way password hash, and a field allowlist avoids accidentally exposing private account data.

Alternative rejected: Returning the whole Mongoose document and relying on callers to remove private fields, which is easy to get wrong.

## 4. Authentication error privacy

Decision: Return one generic conflict response for duplicate registration details and one generic login error for unknown email or incorrect password.

Reason: The response does not reveal whether a particular email is registered, while unique indexes still prevent duplicate accounts during concurrent registrations.

Alternative rejected: Field-specific duplicate messages, which would expose account existence.

## 5. API origin across deployments

Decision: Keep relative `/api` requests when `VITE_API_BASE_URL` is unset, and use that public Vite setting to point the deployed client at the Render API.

Reason: Vite's development proxy handles the relative path locally; production Vercel does not inherit that proxy, so it needs the Render origin. The bearer header can then be sent cross-origin with the server's configured `CLIENT_ORIGIN` CORS allowlist.

Alternative rejected: Hardcoding the Render URL in client code, which would tie source code to one deployment.

## 6. Daily topic selection and IST calendar date

Decision: Use a deterministic topic index derived from the IST calendar date and the active topics sorted by creation time and id. Keep the topic list in MongoDB but do not store one document per day.

Reason: Every user sees the same topic for the same track on an IST day, with no per-day database writes. The IST utility shifts the current UTC timestamp by 330 minutes and reads UTC fields from the shifted value, so it does not depend on the server's host timezone.

Alternative rejected: Storing a topic-of-the-day document, which would make the daily assignment explicit but would require writes, keying, cleanup, and consistency handling for each track and date.

## 7. Research and opinion topic track

Decision: Add `research` as a fourth topic track and provide its label through the tracks API. The Prep selector continues to render the API-provided track list.

Reason: Research prompts invite preparation and evidence-based opinions while keeping the client track list aligned with server configuration. The seed script upserts topics by the `{ track, text }` pair, so rerunning it updates existing matching records instead of inserting duplicates.

Alternative rejected: Hard-coding the research option only in the client or inserting seed records unconditionally, which could cause client/server mismatch or duplicate topics on repeated runs.

## 8. Local practice recording lifecycle

Decision: Keep research notes and up to two practice recordings in page memory, without uploading. Use timestamp-based countdowns, browser-detected recording MIME types, and release camera tracks and playback object URLs when the session ends.

Reason: This phase needs a complete practice experience without introducing upload or storage behavior. Timestamp-derived timers remain accurate when browser callbacks are delayed, and capability checks accommodate different browser recording formats.

Alternative rejected: Adding a recording library or persisting media before the upload flow is designed; the browser APIs already provide the required capture and playback behavior.

## 9. Pausable practice recordings

Decision: Let the user pause/resume a take or finish early and review it. Anchor the countdown and progress indicator to the recorder's `start` event, and pause both together.

Reason: Starting the clock when capture actually begins keeps its elapsed progress aligned with the recorded clip. Pausing the clock with capture makes the selected speaking duration represent active speaking time.

Alternative rejected: Letting a paused recording consume its remaining time, which would stop the take while the user is not recording.

## 10. Signed Cloudinary uploads

Decision: Sign only server-chosen Cloudinary parameters with Node's built-in crypto. Use the `asset_folder` upload parameter for `podium/<userId>` and a random public ID beneath the same prefix, with an authenticated delivery type; the API key and secret come from server environment variables.

Reason: The upload signature does not require the Cloudinary SDK, and `asset_folder` works with Cloudinary's dynamic folder mode without having the legacy `folder` parameter prepend the folder a second time to the public ID. Keeping upload choices on the server prevents clients from requesting another user's namespace.

Alternative rejected: Using the deprecated `folder` parameter (which only applies to legacy fixed-folder environments), accepting client-selected folders, public IDs, or delivery types, or adding an SDK solely for the upload signature.

## 11. Expiring private video URLs

Decision: Use the official Cloudinary Node.js SDK's `private_download_url` helper for owner-authorized video links, with the authenticated type and a five-minute expiry. Keep Node crypto for upload signatures.

Reason: The SDK correctly signs Cloudinary's expiring private-download request, including the authenticated type and expiration. These links are bearer URLs and should not be logged or persisted.

Alternative rejected: Hand-building the private-download signature, which duplicates Cloudinary's canonicalization rules, and ordinary authenticated CDN signatures, which do not themselves expire.

## 12. Attempt creation and retry behavior

Decision: Derive attempt ownership and IST date on the server, resolve topic text from MongoDB, enforce a per-user Cloudinary public-ID prefix, and uniquely index the Cloudinary public ID so retrying attempt creation does not create duplicates. Persist which take was submitted.

Reason: Server-derived identity and topic data prevent client-side attribution changes, while the unique asset ID makes the post-upload save retry safe.

Alternative rejected: Trusting client-supplied user/topic text or storing duplicate Attempt records when a successful response is lost.

## 13. Shared editorial authentication layout

Decision: Render login and registration inside one shared auth route layout, with a stationary branding panel and transitions limited to the form.

Reason: A shared parent route keeps branding mounted during auth navigation, while scoped CSS and existing motion/theme components deliver the editorial layout without affecting the dashboard or adding dependencies.

Alternative rejected: Duplicating the branding markup in each auth page, which can drift and cannot keep the panel mounted across route changes.

## 13. Gemini attempt analysis and structured scorecards

Decision: Use the official Gemini Interactions API with the stable `gemini-helium` model. Upload the downloaded attempt through Gemini's Files API once, wait for the file to become active, reference it for both transcript and scorecard calls, request JSON Schema-constrained output, and delete the temporary Gemini file afterward. Keep the provider behind `services/llm/geminiProvider.js`.

Reason: The same short video is needed for speech transcription and visual body-language feedback. The current Gemini video guidance recommends the Files API when reusing one video across prompts. Zod validation remains local even with model-side structured output, and `store: false` avoids retaining the interactions.

Alternative rejected: Sending base64 inline data in each prompt, which repeats the video payload and is less suitable for reuse; tightly coupling analysis logic to a Gemini-only route, which would make future providers harder to add.

## 14. Speech metrics derived from transcript timestamps

Decision: Calculate word count, WPM, filler breakdown, active segment duration, and approximate pauses in server code. Count `you know` as one filler phrase; count the other configured fillers as standalone matches. Treat gaps of at least 0.5 seconds between segments as approximate pauses.

Reason: These metrics should be consistent and testable rather than generated as subjective model estimates. WPM uses the union of segment durations so overlapping segments are not double-counted.

Alternative rejected: Asking the LLM to estimate numerical metrics, which is not reproducible and can vary across calls. Transcript recognition and timestamp quality can still affect these derived estimates.

## 15. Attempt analysis state and request limits

Decision: Persist `uploaded`, `analyzing`, `analyzed`, and `failed` states. Claim work with an owner-scoped atomic update, allow retries after failure, recover an `analyzing` attempt if its start time is more than ten minutes old, and cap downloaded analysis videos at 100 MB. Limit each user to three analysis starts per fifteen minutes in the current server process.

Reason: The atomic claim prevents concurrent duplicate model calls, while persisted failures let the owner see a useful error and retry. A stale claim can be recovered after a server interruption, and the download cap bounds per-request memory use for this short-recording phase.

Alternative rejected: Relying on client-side button disabling, which cannot prevent parallel requests; adding Redis-based distributed quotas now, which would be more infrastructure than this phase needs. The in-memory limit resets on restart and is not shared across multiple server instances.

## 16. Progress-aware coaching history

Decision: Store a one-profile-per-user `CoachingProfile`, load the last five analyzed attempts in server code, and build a compact history block containing only track, take, date, validated scores, approved mistake tags, and the previous focus. Compute score deltas and same-track averages in Node rather than asking the model to calculate them.

Reason: Server-computed deltas are reproducible, and limiting history to code-validated fields reduces prompt injection and prevents raw transcripts or free-form attempt data from becoming model instructions. Cross-track attempts may appear as labeled context but are excluded from same-track comparisons.

Alternative rejected: Sending raw transcripts or full attempt documents to the scorecard prompt, or asking Gemini to infer progress from a text-only conversation history. Both approaches make progress claims less verifiable and expose more stored content.

## 17. Gemini cost metadata and model configuration

Decision: Sum Gemini `usageMetadata` across transcript and scorecard calls and persist `promptTokenCount`, `outputTokenCount`, and `totalTokenCount` on each successful `Attempt`. Read the model name from `GEMINI_MODEL`, defaulting to `gemini-helium`.

Reason: Usage is provider-returned data and should be stored separately from the scorecard. A server-side model constant and environment override keep model changes in configuration rather than source edits.

Alternative rejected: Counting provider calls or estimating cost locally, which would not represent Gemini's reported token usage.

## 18. Mobile-first Tailwind v4 visual system

Decision: Define the pass-1 visual system in `client/src/index.css` with Tailwind v4 `@theme` variables, and reuse small plain-JavaScript React primitives for buttons, cards, inputs, selects, badges, alerts, spinners, headers, and empty states. Use one indigo accent, reserve teal/amber/red for status feedback, preserve existing API calls and state handlers, and wrap protected pages in a shared responsive navbar.

Reason: Theme variables create consistent values for colors and typography, while reusable primitives keep spacing, 44px tap targets, focus rings, loading states, and dark surface treatments consistent across Login, Register, Prep, Practice, and Scorecard.

Alternative rejected: Restyling each page independently with separate arbitrary utility values. That would be faster for one pass but would make future color, spacing, and component behavior harder to keep consistent.

## 19. Personal shuffle topics and attempt source

Decision: Keep the daily-topic endpoint unchanged and add a protected shuffle endpoint. Build the user's spoken-topic map from Attempts grouped by `topicId` and latest `createdAt`, restricted to the authenticated user, track, and active topic IDs. Select randomly in application code from eligible active topics; honor session exclusions and, when all active topics have been spoken, return the least recently spoken non-excluded topic with `exhausted: true`. Store `topicSource` as `daily` or `shuffle` on each Attempt, defaulting to `daily` for existing request compatibility.

Reason: The aggregation returns one recency record per active topic rather than transferring all Attempt documents to the application, and the compound `{ user: 1, track: 1, topicId: 1, createdAt: -1 }` index narrows the lookup by user, track, and topic. Application-side random selection keeps the rules directly unit-testable and fits the current curated topic pool. Practice receives the selected topic through router state so the shuffle result remains the one submitted.

Alternative rejected: Adding a collection to track spoken topics would duplicate data already in Attempts. Database `$sample` avoids transferring candidate topic documents, but sampling after eligibility filters can still scan the matching set and makes the selection rules harder to unit-test in isolation. If the topic pool grows substantially, database sampling can be reconsidered.

## 20. Google Identity Services ID-token sign-in

Decision: Use Google's official Identity Services script to return an ID-token credential to the browser, send it to the server, verify it with `google-auth-library` against `GOOGLE_CLIENT_ID`, and issue Oratrum's own JWT with only the user id in `sub`. Require Google's issuer, audience, expiry, a stable `sub`, and `email_verified === true`. Store only the Google subject, verified email status, and email; do not persist Google name or profile picture. Limit Google sign-in/link attempts to ten per IP per minute.

Reason: The server, not the browser, is the trust boundary. The ID token proves the Google identity for this client; Oratrum's JWT remains the only credential used for Oratrum APIs. The official script avoids another client dependency and the access-token flow is unnecessary because Oratrum does not call Google APIs.

Alternative rejected: Trusting an email or Google profile supplied by the client, accepting an ID token without checking its audience/issuer/expiry, storing Google profile data without a product need, or adding `@react-oauth/google` as a wrapper around the same official script.

## 21. Explicit dual-proof account linking

Decision: Do not automatically link a Google identity when its verified email matches a password account. Require the user to authenticate the existing password account, re-enter its password, and prove the Google identity with a verified ID token whose email matches that account. Use atomic updates and a unique sparse `googleId` index.

Reason: Password registration does not verify email ownership. Automatic matching could join a victim's Google identity to an account pre-registered by someone else while leaving that attacker's password usable. Requiring both credentials avoids a silent merge. A handle-less Google account receives an Oratrum JWT but must set its handle once before using practice, upload, or attempt APIs.

Alternative rejected: Automatic email-based linking, which can preserve an attacker's password access; out-of-band email verification, which needs a mail provider and recovery policy; or permanently blocking collisions, which removes self-service linking.

## 22. Optional handles and authentication index migration

Decision: Make `handle` optional with a sparse unique index, keep it set-once through an authenticated Zod-validated endpoint, and guard practice-related APIs until a handle exists. Run `npm run migrate:google-auth-indexes -w server` once before deploying the new server version so the existing non-sparse unique handle index is replaced safely and the sparse Google subject index is present.

Reason: MongoDB's existing non-sparse unique handle index permits only one document without a handle. Replacing it is required for multiple Google-created accounts to exist before onboarding. The one-time migration preserves existing handle values and lets MongoDB reject any duplicates rather than silently changing them.

Alternative rejected: Giving Google-created users a placeholder public handle, which violates the no-handle onboarding requirement, or dropping handle uniqueness and relying on client-side checks, which is race-prone.

## 24. Paper responsive layouts and visual streak calendar

Decision: Keep mobile as the default layout, retain the centered 560px tablet column through 1023px, and switch the protected app shell and Prep, Practice, and Scorecard to wide desktop layouts at 1024px. The `/streak` route began as a visual-only calendar; decision 25 connects it to persisted streak and calendar APIs.

Reason: The requested desktop compositions need more room while the mobile and tablet layouts remain readable and avoid horizontal scrolling. The initial visual pass did not invent completion data; the later streak feature supplies authoritative practice history.

Alternative rejected: Hardcoding streak data during the initial visual pass or making the 768px tablet layout use the wide desktop composition.

## 25. IST practice streaks, freeze ledger, and calendar

Decision: Count a practice day from any submitted Attempt of at least 30 seconds, regardless of analysis status. Recompute the streak and its distinct freeze-date ledger deterministically from eligible attempt dates on streak/calendar GETs, successful attempt submission, and deletion; do not use a cron job. A missed day before the current IST day is covered by one held freeze when available. Five practice days earn one freeze, capped at two; freezes do not increase the practice-day streak count. Days before the user's IST signup date display as `none`; later non-practice dates display as missed, freeze, or future as applicable.

Reason: The attempt record and its server-assigned `istDate` are the durable source of truth, so analysis failures do not erase practice. Rebuilding and replacing the complete state makes repeated reads idempotent and keeps `freezeDatesUsed` unique by date. The current IST day remains eligible for practice until it ends, so it does not consume a freeze while the user is still able to practice.

Alternative rejected: Incrementing/decrementing stored streak counters per request, which can consume a freeze more than once after retries or fail to repair state after deleting an attempt; a scheduled job, which is unnecessary for lazy updates.

## 26. Owner-only attempt deletion and derived coaching data

Decision: Add an owner-scoped attempt DELETE endpoint. Mark the record pending deletion before calling Cloudinary, delete its authenticated video first, and leave the record pending if media deletion fails so the endpoint can be retried. Pending records are hidden from reads and excluded from streak/profile calculations. After media deletion, rebuild streak and coaching-profile data without the pending attempt, then remove the database record. Rebuild coaching profiles from remaining analyzed attempts after analysis and deletion.

Reason: Cloudinary-first deletion avoids losing the database reference while media still exists. The pending marker makes a failed or interrupted deletion recoverable, while the derived data matches the logical deletion before final record removal.

Alternative rejected: Deleting the database record before deleting media, which can orphan an inaccessible Cloudinary asset, and incrementally editing profile totals after deletion, which cannot reliably reverse aggregates.

## 23. Paper pass 1 visual foundation

Decision: Define the pass-1 visual system with Tailwind v4 `@theme` variables in `client/src/index.css`, use Fraunces/Inter/Caveat through Google Fonts, and adopt `motion` as the only animation dependency. Wrap the application in `MotionConfig reducedMotion="user"` and keep route, press, hover, skeleton, and primitive animations transform/opacity-based.

Reason: The theme variables provide a single contrast-checked paper palette, and MotionConfig plus reduced-motion CSS fallbacks preserve calm behavior for users who request less motion. Shared components keep future stages consistent without changing APIs or application state.

Alternative rejected: Restoring the old dark palette primitives, adding a second animation library, or changing server/routes/models for visual work.

## 27. Single-page topic and practice flow

Decision: Keep topic selection and the full practice session under `/`, passing the chosen topic and track as in-memory session state rather than navigating through `/prep` and `/practice`. Legacy paths redirect to `/`. Shuffle requests exclude the currently displayed topic, allow unlimited re-spins, and do not show a remaining-spin indicator. Preserve Google account linking as an account-menu action.

Reason: The session stays in one page without changing recording, upload, or scorecard behavior. Excluding only the current topic avoids immediate repeats while leaving the server's existing unspoken-topic selection in control.

Alternative rejected: Keeping separate prep/practice routes or adding a client-side spin limit that the requested flow does not have.

## 28. Research concept topic pool

Decision: Seed 200 unique, concept-based research prompts that ask users to examine each concept's definition, supporting or challenging evidence, implications, and practical applications. Deactivate superseded research topics instead of deleting them.

Reason: A curated concept pool supports evidence-led exploration while retaining existing Attempt references to historical topic documents and copied topic text. Daily and shuffle selection continue to use the existing active-topic behavior.

Alternative rejected: Deleting old topics, which could break historical Attempt references, or leaving superseded topics active, which would mix the old opinion prompts into the new pool.

## 29. Research topic exploration questions

Decision: Store three concept-specific exploration questions on each research Topic and return them only for the Research & Opinion track. Display them in the existing Prep description area beneath the concept title.

Reason: Keeping questions on the existing Topic records preserves the current selection model and historical Attempt references while allowing concise headings and focused research prompts. Research-only flow layout keeps the longer content in normal document order without changing other tracks.

Alternative rejected: Encoding questions into the topic title, which makes headings repetitive, or adding a separate collection and lookup path for supporting questions.

## 30. Rebrand from Podium to Oratrum

Decision: Rebrand the public-facing application name to Oratrum while preserving existing internal identifiers, authentication storage keys, API routes, database names, Cloudinary prefixes, and environment variables.

Reason: The visible brand can change consistently without invalidating stored sessions or data and without changing backend behavior.

Alternative rejected: Renaming internal package names, storage keys, folders, or API integrations, which would add migration and compatibility risk without a user-facing benefit.
