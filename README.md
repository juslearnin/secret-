# Secret Santa, Sorted

A Next.js frontend for creating and managing Secret Santa exchanges. Authentication uses Amazon Cognito via AWS Amplify Auth; all application data requests go through the configured API Gateway URL. The frontend never connects directly to DynamoDB.

## Required public configuration

Copy `.env.example` values into the hosting environment and provide the public Cognito region, user pool ID, app client ID, and API Gateway base URL. Region defaults in the client to `ap-southeast-2`; resource identifiers and API URL must be supplied by the infrastructure owner. Never put AWS credentials or app client secrets in `NEXT_PUBLIC_*` values.

## Backend contract dependency

No backend documentation, OpenAPI schema, or backend implementation was present in this repository when the UI was built. The API client therefore targets the requested HTTP methods and route families, but exact request/response payloads remain dependent on Person 1's contract. In particular, group join currently passes the invitation code as the `{id}` segment; wishlist/restrictions payloads use arrays and require confirmation against the backend; profile creation sends `{ email }`; and draw/assignment property names require confirmation. Adjust `src/lib/api.ts` and its callers to the real contract before deployment. API operations do not report success when an HTTP response fails.

## Read-only demo

Choose **Explore a read-only demo** on the landing page to browse a sample exchange without AWS configuration. Sample group details are in-memory only and are not persisted. All write/reveal API calls are explicitly blocked in demo mode; sign out using **Exit demo**.

## Motion and backend gating

Holiday ambience and interaction animations are CSS-based and honor `prefers-reduced-motion`. Confetti and the draw visualization are triggered only after their API request resolves successfully; assignment letter/reveal effects only appear after the authenticated assignment request returns data. Draw visuals represent completion only and never display the mapping. No animation invents or changes assignments.

## Supported frontend flows

Cognito sign up, email confirmation, sign in and sign out; group list/create/join; group details; settings, wishlist, restrictions; draw and private self-assignment retrieval; leave/dropout. Backend authorization remains authoritative. Assignment data is requested only from the authenticated user's assignment endpoint.

## Verification and AWS availability

This repository contains no configured AWS resource identifiers or deployed endpoint, so live Cognito and API Gateway calls cannot be verified until infrastructure values and backend contracts are provided. No assignments or group operations are simulated locally.
