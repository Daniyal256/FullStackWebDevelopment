# ShopEase React + NestJS Lab

ShopEase uses React components with Bootstrap 5 and its existing orange theme, backed by the existing NestJS 11 and PostgreSQL API. The frontend uses basic React components, props, `useState`, and `useEffect`.

The original pages cover browsing eight products, signup and login, viewing and editing a cart, entering delivery details, and confirming a cash-on-delivery order. The backend has Products, Categories, Cart, and Orders modules. The category endpoints manage the catalog’s category names. The homepage reads categories and products from the API.

Signup and login use the PostgreSQL `users` table. Passwords are stored as salted scrypt hashes. The browser stores the current user and checkout drafts. Existing browser-only accounts are not imported; register again. The server stores catalog changes, carts, and orders in PostgreSQL and preserves them across restarts. The previous `data/store.json`, if present, is left on disk and isn’t used by this version.

## Run with Docker Compose

From this folder, with Docker Desktop or Docker Engine and Compose running, use the following commands. The first command creates a local password only on first use.

```bash
test -f .env.docker || (umask 077 && echo "SHOP_DB_PASSWORD=$(openssl rand -hex 32)" > .env.docker)
docker compose --env-file .env.docker up -d --build --wait
docker compose --env-file .env.docker ps
```

Open [ShopEase](http://127.0.0.1:3000). This deployment uses a separate PostgreSQL volume. Keep the password file with the volume. Stop the stack with `docker compose --env-file .env.docker down`. Leave out `-v` to preserve the data.

See the [Docker and CI/CD report](DOCKER-REPORT.md) for tests, GitHub Actions setup, deployment and rollback.

## Run locally without Docker

Use Node.js 22 or newer. From the project directory:

```bash
npm install
cp .env.example .env
# Set PGPASSWORD in .env to your PostgreSQL password.
npm start
```

The default database is `ShopEase` (case-sensitive), host `localhost`, port `5432`, user `postgres`. Create it in pgAdmin 4 before starting. The app connects directly to PostgreSQL; pgAdmin is the administration tool. Startup creates tables and seeds the eight starter products once. The database user needs permission to create tables. You can override settings through `.env` or `DATABASE_URL`. Never commit `.env`. Tests create and remove isolated schemas in the configured database and require schema creation permission.

Open [the storefront](http://localhost:3000/) or [the products API](http://localhost:3000/products). The same server serves both. Run `npm run build` to bundle React and compile TypeScript, or `npm test` to build and run the React interaction tests and API integration tests.

## Folder structure

```text
ShopEase/
├── assets/
│   └── js/
│       ├── app.js       # Generated React bundle
│       └── app.css      # Generated stylesheet
├── frontend/            # Editable React components and styles
├── src/
│   ├── app.controller.ts
│   ├── app.module.ts
│   ├── main.ts
│   ├── cart/
│   │   ├── cart.controller.ts
│   │   ├── cart.module.ts
│   │   └── cart.service.ts
│   ├── categories/
│   │   ├── categories.controller.ts
│   │   ├── categories.module.ts
│   │   └── categories.service.ts
│   ├── orders/
│   │   ├── orders.controller.ts
│   │   ├── orders.module.ts
│   │   └── orders.service.ts
│   └── products/
│       ├── products.controller.ts
│       ├── products.module.ts
│       └── products.service.ts
├── tests/
│   └── api.test.js
├── .gitignore
├── cart.html
├── checkout.html
├── edit-cart.html
├── index.html
├── login.html
├── package-lock.json
├── package.json
├── README.md
├── review-order.html
├── signup.html
└── tsconfig.json
```

`dist/` and `node_modules/` are generated locally and excluded from Git.

## How the files fit together

- `main.ts` starts NestJS. `app.module.ts` imports the four feature modules. `app.controller.ts` serves the existing pages and frontend script.
- Each feature controller defines its routes and calls its service. Each feature module registers its controller and service. The Categories module exports its service for Products. Products exports its service for Cart and Orders. Cart exports its service for Orders.
- The feature services use a PostgreSQL connection pool and parameterized SQL. Checkout locks the cart and products, calculates totals, reduces stock, saves an order snapshot, and clears the cart in one transaction. Startup uses a versioned seed so restarts do not reset stock or duplicate products.
- `frontend/App.jsx` owns shared session, cart, loading, busy, and message state with `useState`. It passes state and event handlers to child components through props. `useEffect` loads the cart when the shopper changes.
- `Home.jsx` renders `ProductCard` and `AddButton` components, with state for searching, category selection, and sorting. It loads products and categories with `useEffect`.
- `Cart.jsx` renders cart rows and controlled quantity inputs. API responses update the shared cart state, which automatically updates the cart count and totals.
- `Auth.jsx` uses controlled login/signup fields and loading state. It preserves the existing guest-cart merge before switching accounts.
- `Checkout.jsx` uses delivery form state and persists drafts. Review and confirmation call the existing orders API, then display the returned order and clear the cart state.
- `components.jsx` contains reusable `Header`, `Footer`, `Notice`, `Field`, `OrderSummary`, loading, and empty-cart components. `store.js` contains plain helper functions for API calls, storage, filtering, and currency formatting.
- `Marketing.jsx` preserves the original homepage hero, story, and reviews as simple React components.
- `scripts/build-client.js` bundles JSX and CSS with esbuild into `assets/js/app.js` and `app.css`. Edit files in `frontend/`, then run `npm run build:client` or restart with `npm start`. Do not edit the generated bundle directly.
- The existing `.html` URLs are retained as React entry pages, so the same NestJS server continues to serve the whole application. No additional frontend server or routing library is required.

## React and Axios

`frontend/store.js` creates a shared Axios client for the React frontend. The client uses relative URLs because NestJS serves the pages and the API on the same origin. Axios sends JSON bodies and includes `cartId` as a query parameter for cart and checkout requests. The helper returns the API response data and passes backend error messages to the existing notices.

| Storefront action | API request |
| --- | --- |
| Load the catalog and categories | `GET /products`, `GET /categories` |
| Sign up, log in, and merge a guest cart | `POST /auth/signup`, `POST /auth/login`, `POST /cart/merge` |
| View or add to the cart | `GET /cart`, `POST /cart` |
| Update or remove a cart item | `PATCH /cart/items/:id`, `DELETE /cart/items/:id` |
| Confirm a cash-on-delivery order | `POST /orders` |

Open the browser's Network tab and filter by Fetch/XHR to see the requests, JSON payloads, status codes, and responses as you use the storefront.

The implementation uses only basic React features; there is no Redux, Context, or additional state library.

```jsx
// App.jsx: shared state is passed to child components as props.
const [cart, setCart] = useState(emptyCart);

// A successful API request updates the UI by changing state.
setCart(await request(path, method, body, cartId));

// Auth.jsx: a controlled input reads its value from state.
const [values, setValues] = useState({ identifier: '', password: '' });
const change = event => setValues({
  ...values,
  [event.target.name]: event.target.value,
});
```

React owns the rendered UI and replaces the previous DOM cloning and manual event listeners. Business rules, database tables, and REST endpoints are unchanged. Tests in `tests/guest-flow.test.js` render the actual React bundle in a DOM environment to check searching, guest adds, quantity updates, removal, failed requests, form validation, guest-merge failure, delivery draft persistence, and order confirmation.

## Postman requests

Use `http://localhost:3000` as the base URL. For POST and PATCH, select **Body → raw → JSON**. Requests without a `cartId` query parameter use a shared demo cart and order list. In the storefront, each browser-local demo account supplies its own cart ID. The ID groups records and provides no access control.

| Method | Path | Sample JSON body or result |
| --- | --- | --- |
| GET | `/categories` | Lists category names. |
| POST | `/categories` | `{"name":"fitness"}` |
| GET | `/products` | Lists products. Try `/products?q=yoga&category=fitness` after adding the example product. |
| GET | `/products/1` | Returns Wireless Headphones. Use the returned ID to look up a newly added product. |
| POST | `/products` | `{"name":"Yoga Mat","price":1200,"category":"fitness","stock":10}` |
| GET | `/cart` | Returns items and totals. |
| POST | `/cart` | `{"productId":"1","quantity":1}` |
| PATCH | `/cart/items/1` | `{"quantity":2}` |
| DELETE | `/cart/items/1` | Removes the item. Send another POST to the cart before testing checkout. |
| GET | `/orders` | Lists orders for the demo cart. |
| POST | `/orders` | `{"delivery":{"name":"Demo User","phone":"03000000000","address":"House 12","city":"Islamabad"},"paymentMethod":"COD"}` |

Repeat the matching GET after each POST to see the saved record. Create the example category before the example product. Put at least one item in the cart before posting an order, then check that the order appears and the cart is empty.

To test the browser flow, create a demo account, add a product, edit its quantity, enter delivery details, review the order, and confirm it. The confirmation displays the new order ID.

## Nest request pipeline (Lab 8)

A request pipeline is the ordered set of steps Nest runs around a controller. It lets the app apply shared checks, logging, and error handling consistently rather than repeating them in every route.

```text
Request → JSON body parser → request middleware → guard
        → interceptor (before) → parameter/body pipes → controller → service
        → interceptor (after) → HTTP response
Uncaught error → exception filter → error response
```

The JSON parser runs before module middleware. A malformed JSON request can therefore reach the exception filter without a request ID. A failure skips the remaining normal steps. Filters handle uncaught exceptions; they are not a step on successful requests.

| Stage | Implementation in `src/common/` | Purpose in ShopEase |
| --- | --- | --- |
| Middleware | `request-context.middleware.ts` | Generates `X-Request-Id` and logs method, path, final status, and duration when the response finishes. Bodies and query strings are excluded from logs. |
| Guard | `json-content-type.guard.ts` | Allows POST/PUT/PATCH only with `Content-Type: application/json`; rejects other media types with 415. This is a request policy, not authentication. |
| Pipes | `validation.pipes.ts` | Validate and normalize controller inputs before services run. Trim text, normalize new category/product category names, validate integer prices/stock/quantities and nested delivery fields, and default an omitted cart ID to `demo`. |
| Controller/service | Existing feature folders | Controllers dispatch requests; services enforce business rules such as category existence, duplicate categories, stock availability, and nonempty carts. |
| Interceptor | `response-time.interceptor.ts` | Adds `X-Response-Time` to successful controller responses when headers have not already been sent. Successful JSON payloads keep their existing format. |
| Exception filter | `http-exception.filter.ts` | Formats errors with `statusCode`, `message`, `path`, `timestamp`, and, when available, `requestId`. Unexpected errors return a generic 500 message and are logged server-side. |

`AppModule` registers the guard, interceptor, and filter with Nest's `APP_*` providers and applies middleware to all routes. Controllers attach the appropriate pipes to individual parameters and bodies. This also runs when tests create `AppModule` directly. No new dependencies are needed: these are custom Nest pipes rather than decorator-based DTO validation.

For example, `POST /cart` with `{"productId":"1","quantity":2}` passes the JSON guard, is validated by `AddCartBodyPipe`, and reaches `CartService` to check stock and update the cart. A quantity of `0` fails in the pipe with 400 before the controller runs. The filter returns a readable `message`, which the existing frontend already displays. Omitting quantity still defaults to 1; omitting `cartId` still selects `demo`. String quantities such as `"2"` are rejected rather than silently converted.

The previous Lab 7 Node HTTP server manually parsed bodies, matched routes, authenticated server sessions, and formatted errors. The existing Lab 8 migration replaced that with Nest modules and browser-local demo accounts. This change builds on the current implementation; cart IDs still group records and do not prove identity. A real authentication guard would first require server-side login/session support.

Try these in Postman:

- `GET /products`: inspect `X-Request-Id` and `X-Response-Time` in response headers.
- `POST /cart` with JSON `{"productId":"1","quantity":0}`: expect 400 and a structured error.
- `POST /categories` with `Content-Type: text/plain`: expect 415.
- `GET /products/missing`: expect a consistent 404 error.

Reference: [Nest request lifecycle](https://docs.nestjs.com/faq/request-lifecycle) and [Nest pipes](https://docs.nestjs.com/pipes).

## Demo login and database users

Run `npm run seed:demo` to add a demo user without overwriting existing accounts.
Login email: `demo@shopease.com`; password: `ShopEase123!`.
In pgAdmin, refresh **ShopEase → Schemas → public → Tables → users**, then choose **View/Edit Data → All Rows**.
Or run `SELECT id, name, email, phone, created_at FROM public.users;` in the Query Tool.
Passwords are hashed and cannot be read back. This remains a local lab app: cart IDs group records and do not enforce authenticated access.

## Guest shopping

Visitors can browse products, add items, and edit their cart before signing in. A persistent guest cart ID in browser storage keeps each browser's cart separate. Checkout redirects guests to login or signup and then returns them to checkout. The server combines their guest cart with their existing account cart in one transaction; a repeated merge does not duplicate quantities. If combined quantities exceed stock or the 99-item limit, the merge leaves both carts intact and asks the shopper to reduce quantities.
