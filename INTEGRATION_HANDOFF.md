# Integration handoff

## Completed frontend work

- Public landing page and authenticated app at `/app`.
- `/app` waits for Amplify session restoration before rendering authenticated content, redirects unauthenticated visitors to `/`, and returns restored authenticated users from `/` to `/app`. This is a client-side route gate because the current Amplify session lives in browser storage; backend authorization remains mandatory.
- Cognito sign-up with a required username, email verification, sign-in, sign-out, password reset, username/email display, and access-token retrieval via `fetchAuthSession` (Amplify refreshes expiring sessions).
- Dedicated Profile view limited to username, email, and sign-out. Profile editing is intentionally not offered: existing contract documents only `POST /auth/profile`, not a profile-update operation or editable fields.
- Central client has methods for all 12 requested route families and handles JSON/empty responses, network errors, unauthorized and forbidden responses. 401/expired-session errors clear the local app session and return the user to sign-in.
- Group creation/join/details/settings, wishlist/restriction submission, draw, private assignment, leave, dropout, loading and error feedback. Wishlist drafts and restriction selections remain in component memory while navigating within a group; these are drafts, not confirmed persisted values.
- Invitation-code-only joining through the authenticated `/groups/lookup?inviteCode=...` endpoint and the existing join route. Group IDs are not displayed in organizer views. Budget validation, action locking, success feedback after successful HTTP responses, and explicit read-only demo isolation are present.
- Code quality: removed unused `api` import from the application component, fixed missing `useState` import in `restriction-picker.tsx`, added `overflow-x-hidden` to the main container to prevent horizontal scroll, added `.env.example` documenting required public configuration variables without AWS secrets.
- Reduced-motion-aware animation styles and responsive Tailwind layouts are present. `overflow-x-hidden` on the main container prevents horizontal scroll. No browser/device-based responsive QA has been completed.

## Person 1 — backend dependencies

Please provide the API contract/OpenAPI and deployed backend behavior, with example requests/responses and error codes for all 12 routes. In particular:

- The frontend resolves an invitation code through `GET /groups/lookup?inviteCode=...`, then calls `POST /groups/{id}/join` with the invitation code. Confirm this deployed lookup route is present and authorized in the target API.
- Confirm create/settings payload field names, number/date formats, and success responses.
- Provide a privacy-safe retrieval contract for the signed-in user's saved wishlist and restrictions. The specified API list has only `PUT /groups/{id}/wishlist` and `PUT /groups/{id}/restrictions`; no GET is defined. The frontend intentionally does not infer fields from a group response or retrieve other participants' private data.
- Confirm restriction payload/participant identifiers, group detail schema, organizer authorization, draw status/errors (including impossible and repeated draws), assignment response/not-yet-drawn response, and leave/dropout frozen-state behavior.
- Confirm profile fields accepted by `POST /auth/profile`. No profile edit endpoint is listed.

Matching correctness, draw permissions, dropout repair, and assignment privacy must be guaranteed by the backend. The frontend never makes assignments or requests the complete mapping.

## Person 3 — infrastructure dependencies

Provide Cognito region, User Pool ID, public App Client ID, API Gateway base URL, expected authorizer token type/scopes, CORS origins, Amplify Hosting environment configuration, and deployed app origin. Keep AWS credentials/client secrets out of browser configuration. `.env.example` lists the public variables.

A truly server-enforced route boundary also needs a server-readable session design (for example, Cognito Hosted UI with secure cookies). Current Amplify browser-storage sessions support the `/app` client route gate, not Next.js middleware authorization. Regardless, Lambda/API authorization is the security boundary.

## Work the frontend owner must finish after dependencies arrive

- Align every request/response type and payload with Person 1's published contract, then test all 12 routes.
- Implement saved wishlist/restriction hydration only after the privacy-safe read contract is supplied.
- Verify live Cognito sign-up/verification/login/refresh/logout and API calls, organizer/member permissions, CORS, expiry, persistence, draw errors, assignment privacy, and dropout cases.
- Run lint, TypeScript check, and production build; fix resulting issues.
- Browser-check mobile/tablet/desktop flows and deployed Amplify behavior.
- Confirm `feature/frontend` and inspect the working tree/teammate changes before integration. Git branch/worktree status was not available through the tools used for this task; no commit or push was made.

## Verification record for this task

**Passed:** source-level inspection of the app routes, central API client, environment example, and handoff; implementation changes described above were applied. This is not a build/test pass.

**Not performed:** lint, TypeScript compiler, production build, browser/runtime tests, mobile/tablet/desktop visual tests, Cognito/API Gateway integration tests, AWS persistence/security QA, Amplify deployment, and Git status/branch inspection. No AWS identifiers, deployed endpoint, backend contract, terminal/test runner, browser automation, or Git inspection tool were available in this session.

## Demo mode

The landing page's demo is explicitly labeled and read-only. Its sample group is created only by the demo action, remains in memory, and is never sent to the API. It does not contain generated assignments.
