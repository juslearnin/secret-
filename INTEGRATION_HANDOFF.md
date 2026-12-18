# Integration handoff — pending dependencies

## Required from Person 1 (backend)

Please provide the deployed API contract or OpenAPI document, including exact request and response examples for all 12 routes, error codes, authorization requirements, and whether successful mutations return JSON or an empty response. The current client follows the requested route families, but it is not safe to infer backend payloads from the frontend brief alone.

Contract points needing confirmation:

- Whether `POST /groups/{id}/join` uses the invitation code as `{id}` or accepts a group ID plus invitation code in a body.
- Create/settings field names and date/budget formats.
- Wishlist and restriction payload schemas; how current values are retrieved (the requested API list has only PUT for both).
- Group details participant fields and whether organizer identity is returned.
- Draw result/status/error schema, including impossible matching and repeated draw behavior.
- Assignment response schema and not-yet-drawn response.
- Leave/dropout frozen-draw behavior and success response.
- Profile schema required by `POST /auth/profile`.

The UI never calculates assignments, fabricates API success, or fetches a complete draw map. The backend must own matching validity, authorization, dropout repair, and reveal privacy.

## Required from Person 3 (infrastructure)

- Cognito region, User Pool ID, and public App Client ID.
- Deployed API Gateway base URL, allowed frontend origin/CORS configuration, and authorizer expectations (access token vs ID token, required scopes).
- Amplify Hosting environment variable configuration and deployed frontend URL.

Populate the values in `.env.example` locally/hosting settings. Do not supply AWS secrets or Cognito client secrets to the browser.

## Verification still pending

No AWS resources or endpoint URL are configured in this repository, and no backend contract is present. Therefore live Cognito/API integration, persistence, authorization boundaries, CORS, draw algorithm, and Amplify deployment remain untested. Git branch/worktree status was not available through this coding session's tools; confirm integration occurs on `feature/frontend` before merging.

## Current frontend integration

The client centralizes HTTP requests in `src/lib/api.ts`, retrieves a current Cognito access token through Amplify for each request (allowing Amplify session refresh), parses JSON/empty responses, reports network/401/403 errors, and never accesses DynamoDB. The client has methods for all requested endpoint families; contract alignment is still required before treating them as production-ready.

The read-only demo is isolated from real API requests. It has no persistent or generated assignments.
