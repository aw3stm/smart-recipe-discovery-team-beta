# Pantry API service — ticket 75

## Evidence and contracts

Investigation on 2026-12-08 started on `feat/75-pantry-api-service` with a clean
working tree. No `AGENTS.md` was found. README conventions place services in
`lib`, models in `types`, and colocated Vitest tests in the Node environment.

The local remote-tracking snapshot `origin/feature/login` at `12974bc` was inspected
using `git show`, without switching branches or merging it. Its login route sets
an HTTP-only `accessToken` cookie (secure in production, sameSite lax, path `/`)
and removes the token from the JSON response. This is evidence about that snapshot,
not a guarantee about future login integration.

Official documentation consulted:

- [Pantry](https://docs.noroff.dev/docs/v2/recipe-book/pantry): user-scoped CRUD;
  writable fields are name, quantity, unit and category. GET returns an array and
  pagination metadata; POST and PUT return one item and empty metadata. PUT allows
  any non-empty subset of writable fields. DELETE returns empty HTTP 204.
- [Authentication](https://docs.noroff.dev/docs/v2/authentication) and
  [API keys](https://docs.noroff.dev/docs/v2/auth/api-key): requests need a bearer
  token and `X-Noroff-API-Key`. One application key can serve multiple users.
- [Pagination and sorting](https://docs.noroff.dev/docs/v2/pagination-sorting):
  page defaults to 1, limit to 100; sorting accepts model properties and asc/desc,
  with desc the default. No maximum limit is specified on this page.
- [Errors](https://docs.noroff.dev/docs/v2/errors): error envelopes contain errors,
  status and statusCode. Actual HTTP status remains authoritative in this service.
- [Next.js server/client boundaries](https://nextjs.org/docs/app/getting-started/server-and-client-components#preventing-environment-poisoning):
  Next handles `server-only` imports internally; installing a package is optional.
  Unit tests mock this marker to load the service outside Next.js. They do not
  exercise actual Next.js client/server boundary enforcement. The application build
  passes, but no route currently imports this service and no negative build test
  imports it from a Client Component. Boundary enforcement is a documented framework
  guarantee, not an integration behavior verified by this test suite.

## Decisions

`types/Pantry.ts` defines separate input and response models. Update inputs require
at least one field in TypeScript and at runtime. JSON timestamps remain strings.
Pantry profile media is nullable, unlike the existing recipe owner type; keeping
these models independent avoids changing the recipe service or misrepresenting
the pantry example. Non-null media uses the url/alt shape shown in the official
[login response](https://docs.noroff.dev/docs/v2/auth/login).

`lib/pantry.ts` is marked server-only. Every function receives credentials explicitly:

```typescript
getPantryItems(credentials, options?): Promise<PantryItemsResponse>
createPantryItem(credentials, data): Promise<PantryItemResponse>
updatePantryItem(credentials, id, data): Promise<PantryItemResponse>
deletePantryItem(credentials, id): Promise<void>
```

The future server caller must read the current request's HTTP-only cookie and a
server-side application API key, then pass `{ accessToken, apiKey }`. No cookie
name, environment-variable name, login import, browser storage or shared token
state is embedded in the service. Never pass this credential object to client
components. This makes the service compatible with the inspected login design
without depending on unmerged code.

GET intentionally returns one page with metadata. Callers can follow `nextPage`
until null; automatic aggregation could create unexpectedly large request chains.
Omitted query options preserve API defaults. Positive safe integers are a local
pagination guard, not a claim about undocumented API limits.

A private request helper centralizes headers, serialization, error classification,
`cache: "no-store"` and redirect rejection. There is no module-level response cache.
Redirects are rejected to avoid forwarding credentials to unexpected destinations.
Mutations are not automatically retried because a network failure may occur after
the API has already applied a write.

`PantryApiError` exposes `kind` and nullable `status`. Local credential/validation
failures and network failures have no HTTP status; remote 401 remains an HTTP error
with status 401. The caller decides how to prompt login or translate errors into
route responses. HTTP error bodies and raw network exceptions are deliberately
not exposed or logged, so malformed JSON/HTML errors cannot hide the status or echo
credentials. This trades detailed upstream validation messages for predictable,
safe messages. Successful JSON parse or envelope failures have kind `response`. DELETE checks
for 204 and never parses a body.

## Assumptions and integration limits

- The create model requires all four properties shown in the documented request.
  The page does not identify optional create properties or defaults; this is a
  conservative client contract, not proof that the API rejects omissions.
- No undocumented length, category enum, quantity range, maximum limit or UUID
  restriction is imposed. Unsafe/empty path identifiers and malformed payloads
  are rejected locally; API validation remains authoritative for domain rules.
- Runtime checks require an object envelope and object metadata. List data must be
  an array of objects with non-empty string IDs; single data must be one such object.
  Pagination flags must be booleans, counts non-negative safe integers, currentPage
  a positive safe integer, and adjacent pages positive safe integers or null.
  Other item fields, nested profiles and relationships between pagination values
  are not schema-validated. Additional fields are tolerated for forward compatibility.
- No authenticated live request was made. Network and credential behavior is
  verified with mocks; production API compatibility and browser integration remain
  to be exercised after the login feature is integrated.
- Caller routes/actions still need request authentication, appropriate mutation
  protection and error presentation. This ticket adds no routes or UI.

## Regression coverage

`lib/pantry.test.ts` mocks fetch and credentials. It checks CRUD transport and
results, empty lists, page traversal, partial updates, user credential isolation,
missing/malformed credentials, HTTP 400/401/403/404/429/500 across all operations,
HTML error bodies, network failures, invalid JSON, empty deletion, unsafe IDs,
invalid payloads, invalid sorting and invalid pagination. Malformed successful
envelopes are covered for GET, POST and PUT. Existing services and tests are unchanged.

Initial verification passed: 50 targeted tests; full `npm run check`
(TypeScript, ESLint, Prettier, 205 tests across 27 files, production build).
This is the established baseline of 155 tests in 26 files plus the pantry suite.
Git whitespace checks also covered the new untracked files explicitly. No live
authenticated API requests, dependency changes, commits or pushes were performed.

## Independent review corrections

All five findings were accepted. The unchecked generic JSON cast provided no
runtime guarantee, so a minimal list/item envelope check now runs before the
documented response type is returned. Item identity and usable pagination metadata
are checked because callers rely on them; full profile/item schema validation would
exceed this correction's scope. Malformed envelopes use the same safe response error
as malformed JSON, preserving HTTP status without exposing upstream content.

The pagination test now retains limit and sorting while changing only page, uses
distinct items and verifies both page results and the terminating nextPage. Dropping
sort on a subsequent page could otherwise hide duplicate or skipped items in a real
traversal. Invalid sort/sortOrder values already had runtime guards; new tests prove
they reject before fetch. Envelope tests exercise missing/null/wrong-shaped data and
metadata, invalid pagination fields, and tolerance of additive fields.

The server-only mock is explicitly distinguished above from actual Next.js boundary
enforcement. Public signatures, credentials, caching, redirect behavior and HTTP
error handling are unchanged. No new dependencies or live requests were introduced.

Post-review verification passed: 94 pantry tests and full `npm run check`, including
249 tests across 27 files, TypeScript, ESLint, Prettier and production build.
Whitespace checks passed for the new files as well as the tracked diff.
