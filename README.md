# ShelfKeeper – CA2 Full Stack Website

ShelfKeeper is a simple stock control service for small businesses.
In CA2 the CA1 website became an e-commerce site: customers register, log in,
buy ShelfKeeper **plans and services** with a shopping basket and a simulated checkout
(no real payment). The Inventory and Stock Movements pages show demonstration data from CA1.

**Technologies:** HTML, CSS, JavaScript (front end) · Node.js + Express (back end) ·
MySQL (database, with the `mysql2` package) · Node.js `crypto` (password hashing with salt) ·
`dotenv` (database password kept out of the code) · `express-session` (remembers who is logged in)

## How to run

1. Open `shelfkeeperCA2.sql` in **MySQL Workbench** (File > Open SQL Script) and run it
   (lightning button). It creates the `shelfkeeper_db` database, the 4 tables and the 6 products.
2. Copy `.env.example` to `.env` and write your MySQL password in `DB_PASSWORD`.
3. In the VS Code terminal, inside this folder:

```
npm install
node server.js
```

Expected terminal messages:

```
MySQL connected successfully
Server running at http://localhost:3000
```

4. Open http://localhost:3000 in Chrome (not Live Server).

To stop the server: click inside the terminal and press **Ctrl + C**.

## Project structure

```
server.js            Express server and all the routes
database.js          MySQL connection (exported to server.js)
shelfkeeperCA2.sql   Creates the database, tables and products (run in MySQL Workbench)
.env.example         Example of the .env file with the database details
public/              Everything the browser loads
  index.html           Home (from CA1)
  shop.html            Plans & Services – product catalogue
  basket.html          Shopping basket
  checkout.html        Checkout and order confirmation
  register.html        Registration
  login.html           Login
  inventory.html       Inventory demonstration table (from CA1)
  movements.html       Stock movements demonstration table (from CA1)
  contact.html         Contact form (from CA1)
  contact.js           Contact form validation (from CA1)
  style.css            CA1 styles + "CA2 ADDITIONS" at the end
  js/common.js         Basket (localStorage) and Login/Logout links, used on every page
  js/auth.js           Register and login form validation and requests
  js/shop.js           Product cards from the database
  js/basket.js         Basket table, + / − / Remove buttons and total
  js/checkout.js       Order summary, Place order and confirmation
  images/              CA1 images and the 6 product images (images/products/)
```

## Routes (server.js)

| Method | Route | What it does |
|---|---|---|
| POST | /register | Validates the data, hashes the password with a random salt, INSERT user |
| POST | /login | SELECT the user by email and compares the password hash |
| POST | /logout | Ends the session |
| GET | /me | Who is logged in |
| GET | /products | SELECT all products |
| POST | /orders | INSERT the order and its products (login required) |
| GET | /orders | The logged-in user's previous orders |

HTTP status codes: 400 invalid input, 401 not logged in or wrong credentials,
409 email already registered, 500 server/database error.

## Database tables

| Table | What it stores |
|---|---|
| `users` | Registered customers (the password column stores salt:hash) |
| `products` | The 6 products: 3 plans and 3 one-off services |
| `orders` | One row per order (user and total) |
| `order_items` | The products inside each order |

## Security

- Passwords are stored as `salt:hash` (Node.js `crypto.scryptSync`), never as plain text.
- SQL placeholders (`?`) keep user input separate from SQL (protects against SQL injection).
- Text from the database is escaped before it is shown on the page (protects against XSS).
- At checkout the server reads the prices from the database, so they cannot be changed in the browser.
- The MySQL password is in `.env`, which is listed in `.gitignore` and is not uploaded to GitHub.

## References

- Express documentation: https://expressjs.com/
- Node.js crypto documentation: https://nodejs.org/api/crypto.html
- mysql2: https://www.npmjs.com/package/mysql2
- dotenv: https://www.npmjs.com/package/dotenv
- express-session: https://www.npmjs.com/package/express-session
