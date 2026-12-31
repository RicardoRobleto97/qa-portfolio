# Test Plan: Toolshop (practicesoftwaretesting.com)

## Goal
Check that the critical flows work and that customers cannot reach what is not theirs.

## Stack
Playwright + TypeScript, Page Object Model, GitHub Actions.

## Test data
- Users A and B are created through the API for each run. Shared demo accounts are avoided because other people can change them.
- Security tests only touch accounts and orders created by this suite.
- No real personal or card data.

## Cases
P1 ships first. "Hand" = written by me without AI. "AI" = drafted with Claude Code, then reviewed by me.

| ID | P | Author | Scenario | Expected result |
|---|---|---|---|---|
| AUTH-01 | 1 | AI | Log in with valid credentials | Account page is shown |
| AUTH-02 | 1 | Hand | Log in with a well-formed email that is not registered | "Invalid email or password" is shown |
| AUTH-03 | 2 | AI | Log in with a malformed email | Format error is shown and no request is sent (fails today: BUG-001) |
| BUY-01 | 1 | AI | Add a product to the cart | Cart shows the product and quantity 1 |
| BUY-02 | 1 | AI | Complete checkout and pay with valid test data | Payment is confirmed and an order is created |
| CART-01 | 1 | AI | Reload the page with a product in the cart | Product and quantity are still there |
| CART-02 | 1 | AI | Change the quantity of a product | Line total and cart total are correct |
| NEG-01 | 2 | AI | Submit checkout with required fields empty | Checkout is blocked |
| NEG-02 | 2 | AI | Pay with a badly formatted card number | Payment is blocked with an error |
| SEC-01 | 1 | AI | Call a protected API endpoint without a token | 401, no data returned |
| SEC-02 | 1 | AI | Open the admin page as a regular customer | Access is denied or redirected, no admin data shown |
| SEC-03 | 2 | AI | Call an admin-only API action with a customer token, on data created by this suite | 401 or 403, nothing changes |
| SEC-04 | 1 | Hand | As user B, request user A's order by ID | 403 or 404, no data from A returned |

## Known defects
- BUG-001: login form sends the request when the email format is invalid. AUTH-03 is marked with `test.fail()` and links to the report.

## Assumptions
- Expected behavior is based on common practice; no written requirements were available.
- API endpoints and the admin route are checked against the site's API documentation.
