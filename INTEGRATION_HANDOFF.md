# Integration handoff — pending dependencies

## Completed in the frontend

- Internal authenticated-view guard: protected app modes route back to sign-in if there is no signed-in user; session restore uses Amplify and API requests obtain a fresh Cognito access token.
- Dedicated account/profile screen with Cognito username, email, provider, and sign-out. Editing is intentionally absent until the backend offers a profile-update contract.
- The API client supports the requested 12 route families, including `GET /groups/{id}` for group details, and normalizes network/401/403/empty-response behavior.

This app currently uses one client-rendered page with screen state, not separate URL routes. The guard protects in-app navigation but is not a server-side route boundary; a real server route guard requires a server-readable session/cookie or a Cognito Hosted UI/callback design. Do not treat the client guard as backend authorization.

## Required from Person 1 (backend)

Please provide the deployed API contract or OpenAPI document, including exact request/response examples for all 12 routes, error codes, authorization requirements, and whether mutations return JSON or empty responses. It is unsafe to infer backend payloads from the frontend brief alone.

Contract points needing confirmation:

- Whether `POST /groups/{id}/join` uses the invitation code as `{id}` or accepts a group ID plus invitation code in the body. The current UI passes the code as the path segment as an explicit assumption.
- Create/settings field names and date/budget formats.
- Wishlist/restriction payload schemas, and **a supported way to GET the current user's saved wishlist and restrictions**. The supplied endpoint list includes PUT but no GET. The app must not request a full group payload and risk exposing other participants' private data.
- Group detail participant fields and organizer identity.
- Draw response/status/error schema, including impossible matching and repeat-draw behavior.
- Assignment response schema and not-yet-drawn response.
- Leave/dropout frozen-draw behavior and success response.
- Profile schema required by `POST /auth/profile`.

The UI never calculates assignments, fabricates API success, or fetches a complete draw map. The backend must own matching validity, authorization, dropout repair, and assignment privacy.

## Required from Person 3 (infrastructure)

- Cognito region, User Pool ID, and public App Client ID.
- Deployed API Gateway base URL, allowed frontend origin/CORS configuration, and authorizer expectations (access token vs ID token, required scopes).
- Amplify Hosting environment variable configuration and deployed frontend URL.

Populate `.env.example` in local/hosting settings. Do not supply AWS secrets or Cognito client secrets to the browser.

## Verification still pending

No AWS resources or endpoint URL are configured, and no backend contract is present. Live Cognito/API testing, persistence, authorization, CORS, draw algorithm, and Amplify deployment are unverified. Production build and responsive device QA were not executable with the available tools. Git branch/worktree status was not available through this coding session; confirm the working branch is `feature/frontend` and check for teammate changes before merging.

## Current API client

`src/lib/api.ts` obtains an Amplify Cognito access token per request (allowing Amplify session refresh), parses JSON/empty responses, reports network/401/403 errors, and never accesses DynamoDB. Methods exist for all requested route families, but exact contract alignment remains pending.

The read-only demo is isolated from real API requests and has no persistence or generated assignments.
