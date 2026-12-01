# QA Test Plan

## Devices and browsers

- iPhone with Safari
- Android phone with Chrome
- Desktop with Chrome and Firefox

## What to test

| Feature       | How to test                                                                                                  | Expected result                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Recipe feed   | Open the feed on mobile and desktop. Click a recipe card, then use Tab and Enter to open a card on desktop.  | Cards fit the screen, keyboard focus is visible, and the correct recipe opens.                                                  |
| Search        | Search for part of a recipe title. Repeat with uppercase letters and extra spaces, then select Clear search. | Both queries find the same recipes. Clearing restores the results for the active filters and returns focus to the search field. |
| Filters       | Apply a filter, add a search query, then clear the filter.                                                   | Results match both the filter and the query. Clearing the filter keeps the search active.                                       |
| Loading state | Open the feed with a throttled connection.                                                                   | A loading message appears while recipes are being fetched and disappears when loading finishes.                                 |
| Empty state   | Search for a term with no matches, then clear the search.                                                    | A no-results message appears. Clearing the search brings the recipes back.                                                      |
| Error state   | Block the recipe request, then unblock it and select Retry.                                                  | An error message appears when the request fails. Retry loads the recipes once the request can succeed.                          |

## Bug report template

Post bug reports in the bug channel on Discord. Include:

- **What went wrong**
- **Steps to reproduce**
- **Expected result**
- **Actual result**
- **Device and browser**
- **Screenshot** (if applicable)

## QA sign-off

Run `npm run check` and test the cases relevant to the PR. Leave a short PR comment with the results and note anything that failed or couldn’t be tested. Apply `qa-approved` when the checks and the acceptance criteria covered by the PR pass.
