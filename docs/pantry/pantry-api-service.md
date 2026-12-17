# Pantry API service - Ticket #75

## Purpose

The pantry API service provides server-side, user-scoped CRUD operations
against the Noroff Recipe Book API. It centralizes authentication,
request handling, response validation and error classification without
introducing UI or route dependencies.

## API contracts

Base endpoint: `https://v2.api.noroff.dev/recipe-book/pantry`

| Operation          | Method | Response                           |
| ------------------ | ------ | ---------------------------------- |
| List pantry items  | GET    | Item array and pagination metadata |
| Create pantry item | POST   | Created item and metadata          |
| Update pantry item | PUT    | Updated item and metadata          |
| Delete pantry item | DELETE | HTTP 204 with no response body     |

Writable properties are `name`, `quantity`, `unit` and `category`.
Creation requires all four properties. Updates require a non-empty
subset of writable properties.

Requests require a bearer access token and an `X-Noroff-API-Key` header.
One application API key can serve multiple authenticated users.

Pagination defaults to page 1 and limit 100. Omitted options preserve
the API defaults. Sorting supports model properties and `asc` or `desc`.

## Module structure

| File                     | Responsibility                                  |
| ------------------------ | ----------------------------------------------- |
| `types/Pantry.ts`        | Request, response and pagination models         |
| `lib/pantry.ts`          | CRUD operations, credentials and HTTP transport |
| `lib/pantry-response.ts` | JSON parsing and runtime response validation    |
| `lib/pantry-error.ts`    | Shared `PantryApiError` class                   |
| `lib/pantry.test.ts`     | Service regression tests                        |

The service and response parser are marked `server-only`.
The error class is shared between both modules to avoid circular
dependencies.

`PantryApiError` remains publicly exported from `lib/pantry.ts`
to preserve compatibility with existing consumers.

## Public service interface

```typescript
getPantryItems(credentials, options?): Promise<PantryItemsResponse>
createPantryItem(credentials, data): Promise<PantryItemResponse>
updatePantryItem(credentials, id, data): Promise<PantryItemResponse>
deletePantryItem(credentials, id): Promise<void>
```

Every operation receives credentials explicitly through
`{ accessToken, apiKey }`.

The service does not read cookies, environment variables or browser
storage directly. It does not maintain shared authentication state.

## Request handling and security

A private request helper centralizes:

- Bearer authentication and application API key headers.
- JSON request serialization.
- Credential and request validation.
- HTTP and network error classification.
- `cache: "no-store"` to prevent shared response caching.
- Redirect rejection to avoid forwarding credentials to unexpected
  destinations.

Mutations are not automatically retried because a network failure
may occur after the upstream API has already applied a write.

Unsafe identifiers, malformed payloads, unsupported sorting options
and invalid pagination values are rejected before fetching.

## Runtime response validation

Successful JSON responses are validated before being returned to callers.

GET, POST and PUT share the same pantry item validator. Required fields
are checked for their expected runtime types, including:

- Non-empty string identifier.
- String name, unit and category.
- Finite numeric quantity.
- String creation and update timestamps.
- Owner name, email and nullable biography.
- Nullable avatar and banner objects containing string `url` and `alt`
  properties.

List responses additionally require valid pagination metadata:

- Boolean `isFirstPage` and `isLastPage` flags.
- Positive safe integer `currentPage`.
- Non-negative safe integer `pageCount` and `totalCount`.
- Positive safe integers or null for `previousPage` and `nextPage`.

Mutation metadata uses `Record<string, unknown>` to support additional
properties without assuming their types.

Additional response fields are tolerated and preserved for forward
compatibility.

Malformed JSON, invalid response envelopes and invalid required item
fields produce a `PantryApiError` with kind `response`.

DELETE requires HTTP 204 and does not parse a response body.

## Error handling

`PantryApiError` exposes a `kind` and nullable HTTP `status`.

| Kind          | Description                         |
| ------------- | ----------------------------------- |
| `credentials` | Missing or malformed credentials    |
| `validation`  | Invalid local request input         |
| `http`        | Unsuccessful upstream HTTP response |
| `network`     | Network or transport failure        |
| `response`    | Invalid successful response         |

Local credential, validation and network failures have no HTTP status.
Upstream HTTP failures retain their status, including authentication
failures with HTTP 401.

HTTP error bodies and raw network exceptions are deliberately not
exposed or logged. This prevents sensitive upstream content from
being propagated to callers.

Callers are responsible for translating service errors into appropriate
route responses or user-facing feedback.

## Integration guidance

Server-side callers must obtain the authenticated user's access token
from the current request and the application API key from server-side
configuration.

Credential objects must never be passed to Client Components.

The service is compatible at the interface level with an HTTP-only
access token cookie and a server-side application API key. It does
not depend directly on a particular authentication implementation.

GET intentionally returns one page. Callers requiring all items must
follow `meta.nextPage` until null while preserving the original limit
and sorting options.

Caller routes and actions remain responsible for authentication,
mutation protection and error presentation.

## Assumptions and limitations

- The create model conservatively requires all four documented writable
  properties.
- No undocumented category enum, quantity range, string length,
  maximum pagination limit or UUID restriction is imposed.
- JSON timestamps remain strings. Their format and chronological
  relationships are not validated.
- Relationships between pagination metadata values are not validated.
- Upstream API validation remains authoritative for domain-specific rules.
- No authenticated live API requests were performed.
- Production API compatibility and integration with consuming routes
  require separate verification.

## Testing

`lib/pantry.test.ts` contains 141 passing mocked regression tests covering:

- CRUD transport and response handling.
- Empty lists, pagination and consistent sorting.
- Partial updates and user credential isolation.
- Missing or malformed credentials.
- HTTP and network failures.
- Invalid JSON and malformed response envelopes.
- Required item and nested owner field validation across GET, POST
  and PUT.
- Additional response fields and mutation metadata.
- Invalid identifiers, request payloads, sorting and pagination.
- Empty HTTP 204 deletion responses.

Tests mock `fetch` and the `server-only` marker. They verify service
behavior but do not exercise live API requests or actual Next.js
client/server boundary enforcement.

A successful application build alone does not establish that a Client
Component is prevented from importing this service.

## References

- [Noroff Pantry API](https://docs.noroff.dev/docs/v2/recipe-book/pantry)
- [Noroff Authentication](https://docs.noroff.dev/docs/v2/authentication)
- [Noroff API keys](https://docs.noroff.dev/docs/v2/auth/api-key)
- [Noroff Pagination and sorting](https://docs.noroff.dev/docs/v2/pagination-sorting)
- [Noroff Errors](https://docs.noroff.dev/docs/v2/errors)
- [Noroff Login response](https://docs.noroff.dev/docs/v2/auth/login)
- [Next.js server/client boundaries](https://nextjs.org/docs/app/getting-started/server-and-client-components#preventing-environment-poisoning)
