# EcoCart

**Shop Green. Live Clean. Make an Impact.**

EcoCart is a sustainable-products storefront built with React, Vite, Tailwind CSS, and Supabase.

## Screenshots

These are screenshots of the running application. They show public storefront pages and do not include customer account or order data.
Admin-only screens are documented below; no administrator session was available for a safe analytics screenshot.

<details>
  <summary>Homepage</summary>
  <img src="./screenshots/home.jpg" alt="EcoCart homepage" />
</details>

<details>
  <summary>Product catalog</summary>
  <img src="./screenshots/shop.jpg" alt="EcoCart product catalog with search, sorting, and categories" />
</details>

<details>
  <summary>Product details, Eco Score, and reviews</summary>
  <img src="./screenshots/product-details.jpg" alt="EcoCart product details with Eco Score and customer review form" />
</details>

<details>
  <summary>About and FAQs</summary>
  <img src="./screenshots/about.jpg" alt="EcoCart About page and frequently asked questions" />
</details>

## Run locally

1. Install Node.js LTS and npm.
2. Install dependencies:

   ```powershell
   npm install
   ```

3. Copy `.env.example` to `.env` and set your Supabase project URL and publishable key:

   ```text
   VITE_SUPABASE_URL=
   VITE_SUPABASE_PUBLISHABLE_KEY=
   ```

   In PowerShell, create the local environment file with:

   ```powershell
   Copy-Item .env.example .env
   ```

   Do not commit `.env`; it contains local configuration. The browser only needs the Supabase publishable key.

4. Start the development server:

   ```powershell
   npm run dev
   ```

## Supabase setup

1. Create or open your Supabase project.
2. Choose the database setup that matches your project:
   - **New/empty database:** run [`supabase/migrations/202612160001_ecocart_core.sql`](./supabase/migrations/202612160001_ecocart_core.sql).
   - **Existing EcoCart database with `green_rewards` and `pending` orders:** back up the project, then run [`supabase/migrations/202612160002_ecocart_legacy_upgrade.sql`](./supabase/migrations/202612160002_ecocart_legacy_upgrade.sql). It adds the missing columns and feature tables without dropping the existing tables or order data.

   Do not run the new-project migration on an existing database. If its schema differs from the legacy structure described above, inspect it before applying either migration.
3. After either database setup migration, run [`supabase/migrations/202612160003_algorithm_reliability.sql`](./supabase/migrations/202612160003_algorithm_reliability.sql). It adds atomic cart operations and the database-owned reward-balance function used by both supported schemas.
4. Run [`supabase/migrations/202612170001_customer_separation_and_catalog.sql`](./supabase/migrations/202612170001_customer_separation_and_catalog.sql). It restricts customer-only operations to customer profiles and idempotently adds eight catalog products.
5. Run [`supabase/migrations/202612170002_catalog_category_compatibility.sql`](./supabase/migrations/202612170002_catalog_category_compatibility.sql) to attach the new home products to either supported Home category name.
6. Run [`supabase/migrations/202612170003_catalog_expansion.sql`](./supabase/migrations/202612170003_catalog_expansion.sql) to add 18 products and point all 30 catalog entries to local image files in `public/products`.
7. Run [`supabase/migrations/202612170004_soap_catalog_accuracy.sql`](./supabase/migrations/202612170004_soap_catalog_accuracy.sql) to align the soap listings with their product photos.
8. Run [`supabase/migrations/202612170005_contact_messages.sql`](./supabase/migrations/202612170005_contact_messages.sql) to enable private customer support requests and the admin inbox.
9. Register a customer account in EcoCart using an email address different from any administrator account.
10. To designate an administrator, run this once in the SQL Editor using that account's email:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'your-account@example.com';
   ```

   Admin pages check `is_admin()` in the client, while database RLS and admin-only RPCs enforce permissions. Do not assign administrator roles from client-side code. Customer and administrator sign-ins are separate; an administrator must use `/admin/login`, and a customer must use `/login`.

## Pages and features

### Customer pages

| Page | Route | What it does |
|---|---|---|
| Home | `/` | Featured catalog, categories, shopping links, and explanations of the core algorithms. |
| Shop | `/shop` | Searches and filters the 30-product catalog by name, description, and category; supports sorting. |
| Product details | `/product/:id` | Shows product information, stock, price, project Eco Score, and customer reviews. A review requires a delivered purchase. |
| Sign in / create account | `/login`, `/register` | Supabase Auth customer sign-in and registration. |
| Password recovery | `/reset-password` | Completes the email recovery flow and updates a password in the app. |
| Cart / wishlist | `/cart`, `/wishlist` | Customer-only saved items with stock-aware cart operations. |
| Checkout | `/checkout` | Validates order and stock through Supabase. Payment is simulated; no money is collected. |
| Orders | `/orders` | Shows the signed-in customer’s order history and status. |
| Profile | `/profile` | Displays and updates the customer profile. |
| Green Impact | `/impact` | Shows delivered-product impact estimates, points, reward activity, and challenge progress. |
| About / FAQs | `/about` | Explains EcoCart, the project-defined sustainability calculations, and demo behavior. |
| Contact support | `/contact` | Lets a signed-in customer create and track private support requests. |

### Administrator pages

| Page | Route | What it does |
|---|---|---|
| Admin sign-in | `/admin/login` | Separate administrator sign-in entry point. |
| Admin registration | `/admin/register` | Restricted registration flow; customers cannot grant themselves admin privileges. |
| Admin dashboard | `/admin` | Protected workspace with Overview/Analytics, Products, Orders, Customers, and Support inbox sections. |

The admin overview reads order and order-item data from Supabase. It displays order counts, delivered sales, monthly delivered-sales charts, and best-selling products. Product management supports adding/editing, inventory changes, archiving, and deletion. The admin can update order status and resolve support requests. RLS and database functions protect administrator operations; hiding a page or button is not the security boundary.

There is **no default admin password** in the repository. Create the administrator through Supabase Auth and assign its role in the Supabase SQL Editor using the documented SQL. Keep passwords, API secrets, and real customer data out of this README and GitHub.

## Database-backed analytics and sustainability

- **Sales analytics:** Admin metrics are calculated from stored orders and order items, not manual entries or hard-coded chart values. Delivered orders are treated as completed sales; monthly sales cover the recent six-month window; best sellers are grouped by units sold. A clean database correctly shows zero sales until delivered orders exist.
- **Eco Score:** `material × 0.40 + packaging × 0.30 + durability × 0.30`, with each component rated from 0 to 100. This is a project-defined estimate, not an independent environmental certification.
- **Green Rewards:** Delivered orders earn 1 point per full ₹100 of net spending. Ten points equal ₹1 at checkout, with a 50% subtotal redemption limit. Database ledger rules prevent duplicate credits.
- **Green Impact:** Summarizes delivered products, current points, estimated disposable alternatives avoided, and completed challenges. The “items avoided” number is an estimate based on project rules, not a measured real-world environmental impact.
- **Sustainability challenges:** Progress is derived from delivered-order data; challenge completion is not manually entered.
- **Product reviews:** Customers can submit a 1–5-star review only for a product they have purchased in an order marked delivered. Database policies enforce eligibility.
- **Customer support:** Support requests are stored in Supabase. Customers can see only their own requests; authorized admins can manage the inbox. The admin can reply using a `mailto:` link. Automatic email delivery is not configured.

## Suggested presentation walkthrough

1. Start the app and show the homepage and catalog. Search or filter for a product, then open its details and explain its Eco Score.
2. Register or sign in with a **customer** account. Add an item to the cart or wishlist and show the profile and order pages.
3. Complete checkout to demonstrate order placement. Explain that payment is simulated and no real payment is processed.
4. Sign out and sign in through `/admin/login` with the separately provisioned **admin** account. Show product/inventory management and the Orders tab.
5. Mark an eligible order delivered. Return to the customer Green Impact page to show delivery-based points and challenge progress.
6. Show Admin Overview/Analytics. Explain that metrics are computed from database orders; an empty/clean database shows zero sales until completed data exists.

Do not use a customer account to demonstrate administrator access. Do not share real customer details, passwords, or Supabase secrets during a presentation.

Eco Score is project-defined: material (40%), packaging (30%), durability (30%). Delivered products with scores of 70 or higher contribute to the project's estimated impact count; this is not an independent environmental certification.

Rewards accrue after delivery at 1 point per ₹100 of the delivered order's net total. At checkout, 10 points equal ₹1 and points can cover up to 50% of the subtotal. Database functions validate balances and create ledger entries transactionally.

Support requests require a customer account. Row Level Security limits customer reads to their own requests and allows only admins to view all requests or update their status. The app does not send automatic email; administrators can reply using their email app.

## Demo checkout

Checkout uses a short, clearly labeled payment simulation for academic demonstration. It charges no money and does not send payment details to any provider. After the simulation, the existing database `place_order` function validates inventory and reward redemption, saves the order, updates stock, and clears the customer's cart. A real payment provider requires a separately deployed and reviewed integration.

## Product image credits

The catalog's locally stored product images include these Creative Commons Attribution 2.0 photographs:

- Bamboo Toothbrush Set: [anna_gregory](https://www.flickr.com/photos/144250214@N08/35786676115), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- Organic Cotton Kitchen Towels: [anniehp](https://www.flickr.com/photos/41869756@N05/4682112385), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- Coconut Shell Bowl Set: [Tatters](https://www.flickr.com/photos/62938898@N00/863763645), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- Stainless Steel Lunch Box: [anotherlunch.com](https://www.flickr.com/photos/44176993@N03/8643259368), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- Bamboo Cutlery Set: [Didriks](https://www.flickr.com/photos/49889671@N03/5261415895), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- Organic Cotton Tote and Recycled Cotton Market Tote: [KDL Designs](https://www.flickr.com/photos/48518765@N03/5217455383), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- Reusable Produce Bags: [rusvaplauke](https://www.flickr.com/photos/7440954@N05/2208274957), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).
- Refillable Glass Soap Dispenser: [HomeSpot HQ](https://www.flickr.com/photos/86639298@N02/10086923935), [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/).

Other product photos are from Unsplash.

## Core algorithms (MCA viva)

1. **Shopping cart:** The database serializes cart changes for the signed-in customer. Add the requested quantity to an existing product or create a cart entry, rejecting inactive products, invalid quantities, and quantities above current stock. Checkout rechecks stock and calculates the authoritative subtotal as `Σ(product price × quantity)` before reducing inventory.
2. **Product search:** Normalize the keyword and compare it case-insensitively with product names, descriptions, and category names. Apply the selected category filter, then show matching products or a clear empty state.
3. **Eco Score:** `score = material × 0.40 + packaging × 0.30 + durability × 0.30`. Each input is constrained to 0–100; the database calculates and stores the weighted result. This is a project-defined estimate, not an independent environmental certification.
4. **Green rewards:** When an order is delivered, calculate points from its eligible net total at 1 point per ₹100 and record the ledger entry. A unique order reference prevents duplicate credits; the database returns the authoritative balance and validates redemptions. This works with both the legacy cached balance and the ledger-only schema.
5. **Sales analytics:** Read order and order-item records from Supabase, count all orders separately from delivered/completed orders, sum delivered net totals, group the last six months by UTC order month, and rank best-selling products by units sold. Recharts displays the database-derived monthly sales and best-seller summaries in the admin dashboard.

## Validation

```powershell
npm run lint
npm run build
```

## Open in a browser

Run `npm run dev` in a VS Code terminal and open the local URL Vite prints (usually `http://localhost:5173/`). Keep the terminal running while you use the app; press `Ctrl+C` there to stop it.

## Troubleshooting before a demo

- **Catalog or account pages fail to load:** Check the `.env` values, Supabase project status, network connection, and that the required migrations have been applied.
- **A customer cannot open an admin page:** This is expected unless that account has an administrator role. Use the separate admin sign-in and the role setup steps above.
- **Analytics show zero:** This is expected until the database contains orders marked delivered; the dashboard does not invent sales.
- **No reward points appear:** Points are awarded after an order is marked delivered, not at checkout.
- **Password recovery returns to the wrong page:** Add the deployed `/reset-password` URL to the Supabase Auth redirect allow list.
- **Product images are missing:** Confirm `public/products` was included in the repository and the catalog image migrations have been applied.
- **Checkout looks like a payment page:** It is only an academic demo simulation. It does not charge a card or call a payment provider.

## Environment safety and deployment

- Keep `.env` out of version control.
- Use only the Supabase publishable key in browser code. Never expose a `service_role` key or put it in a `VITE_` variable.
- Add your deployed app's `/reset-password` URL to Supabase Authentication's redirect URL allow list.
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to Vercel before deploying.
- Vercel serves the Vite build from `dist`; `vercel.json` configures React Router fallback.

## Commit and push to GitHub

Run these commands from the project folder. This creates one documentation commit and one implementation commit so the changes are easy to review:

```powershell
# Check what will be committed. The local .env file should not appear.
git status --short

# Commit the README and screenshots first.
git add README.md screenshots
git commit -m "docs: update EcoCart guide and screenshots"

# Stage the remaining app, database, asset, and cleanup changes.
git add -A
git status --short
git commit -m "feat: complete EcoCart customer and admin workflows"

# Push both commits to the GitHub main branch.
git push origin main
```

If Git asks for a username or password, authenticate with your GitHub account or configured Git Credential Manager; do not put a GitHub token in the README or source files.
