# Test Plan: Toolshop

Application under test: https://practicesoftwaretesting.com, a demo online store with a web UI and a REST API.

## Goal
Give a fast, repeatable answer to one question: is it safe to release this store?

The suite answers it by checking three things:

1. **Customers can buy.** Login, cart, checkout and payment work from start to finish. If any of them breaks, the store stops selling.
2. **Customers are charged correctly.** Line totals and cart totals match the prices and quantities chosen.
3. **Customers only reach their own data.** Protected data requires a login, admin functions require an admin, and one customer cannot see another customer's orders.

**Out of scope:** performance, visual design, accessibility, Google sign-in and translations.

## Priorities

| Priority | Meaning | If it fails |
|---|---|---|
| P1 | Customers cannot buy, are charged the wrong amount, or data can be seen or changed by the wrong person | Stop the release |
| P2 | The main flow still works, but the store handles a user mistake badly | Log the defect and decide with the team before release |

## Test data
- Each run registers its own customers through the API, with unique emails. **Customer A** owns the data. **Customer B** tries to reach it.
- Shared demo accounts are not used, because anyone can change them and break the tests.
- Security tests only touch accounts and orders created by this suite.
- No real personal or card data is used.

## Test cases

### Login

| ID | Priority | Scenario | Expected result | Why this priority |
|---|---|---|---|---|
| AUTH-01 | P1 | Customer A is registered. Open the login page, enter A's correct email and password, and click Login. | The customer lands on the account page. The menu shows the customer's name instead of "Sign in". | Customers who cannot log in lose access to their account and orders. |
| AUTH-02 | P1 | Open the login page, enter a correctly formatted email that is not registered (`nadie@example.com`) and any password, and click Login. | "Invalid email or password" is shown. The API responds 401. The user stays on the login page and is not logged in. The message does not reveal whether the email exists. | Login must reject unknown users. If it does not, accounts are exposed. |
| AUTH-03 | P2 | Open the login page, enter an email without a valid format (`inventado123`) and any password, and click Login. | "Email format is invalid" is shown next to the field. No login request is sent. "Invalid email or password" is not shown. **Fails today: see BUG-001.** | Nobody gets in, but the user sees two conflicting messages. |

### Cart

| ID | Priority | Scenario | Expected result | Why this priority |
|---|---|---|---|---|
| CART-01 | P1 | Open an in-stock product, note its name and price, add one unit to the cart, and open the cart. | The cart has one line with the same name, the same unit price and quantity 1. The cart icon shows 1. | It is the first step of every purchase. |
| CART-02 | P1 | With one product in the cart, reload the page and open the cart again. | The same product, quantity and price are still there. | Losing the cart means losing the sale. |
| CART-03 | P1 | Add two products with different prices. Change the quantity of the first one to 3. | The first line total equals its unit price x 3. The second line does not change. The cart total equals the sum of both lines. | A wrong total charges the customer the wrong amount. |

### Checkout and payment

| ID | Priority | Scenario | Expected result | Why this priority |
|---|---|---|---|---|
| PAY-01 | P1 | Customer A is logged in with one product in the cart. Complete the address, choose a payment method, enter valid test data and confirm. | A payment confirmation is shown. A new order appears in A's account with the same product, quantity and total as the cart. | It is the flow that brings in revenue. |
| PAY-02 | P2 | Customer A reaches the address step, clears the required fields and tries to continue. | The customer cannot reach the payment step. No order is created. | Valid purchases still work, but incomplete orders could get through. |
| PAY-03 | P2 | Customer A reaches the payment step, chooses credit card, enters a card number with too few digits and tries to confirm. | An error is shown for the card number. The payment is not confirmed and no order is created. | Valid payments still work, but bad data could reach the payment step. |

### Security

| ID | Priority | Scenario | Expected result | Why this priority |
|---|---|---|---|---|
| SEC-01 | P1 | Without logging in, request the list of orders directly from the API, with no access token. | The API responds 401. The response contains no order or customer data. | Anyone on the internet could read private data. |
| SEC-02 | P1 | Log in as customer B and type the admin dashboard URL directly in the browser. | B is redirected or sees an access denied message. No admin menu or data is shown. | Regular customers could see business and customer data. |
| SEC-03 | P1 | Using customer B's token, send an admin-only request to the API: delete customer A's account. | The API responds 401 or 403. Customer A can still log in afterwards. | Hiding the admin page is not enough. If the API does not check permissions, any customer could delete accounts. |
| SEC-04 | P1 | Customer A places an order. Logged in as customer B, request that order from the API using its ID. | The API responds 403 or 404. The response contains none of A's data: no name, address, products or total. | One customer could read every other customer's orders by changing an ID. |

## Known defects
- **BUG-001:** the login form sends the request even when the email format is invalid, so both error messages appear. AUTH-03 is marked as an expected failure with `test.fail()`. When the bug is fixed, the test will alert us to remove the mark.

## Assumptions
- No written requirements were available. Expected results are based on observed behavior and common practice for online stores.
- Exact messages, endpoints and the admin URL are confirmed against the application and its API documentation before each test is automated.
