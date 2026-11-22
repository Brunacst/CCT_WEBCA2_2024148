# ShelfKeeper – CA2 Full Stack Website

ShelfKeeper is a simple stock control service for small businesses.
In CA2 the CA1 website became an e-commerce site: customers register, log in,
buy ShelfKeeper **plans and services**, and then use their own **Inventory** and
**Stock Movements** workspace.

**Technologies:** HTML, CSS, JavaScript (front end) · Node.js + Express (back end) ·
SQLite database (built into Node.js) · bcryptjs (password hashing) · express-session (login sessions)

## How to run

Requires Node.js 22.13 or newer (tested with Node 24).

```
npm install
npm start
```

Open http://localhost:3000

The database file `shelfkeeper.db` is created automatically the first time the
server starts, with 6 products. Delete the file to start again with a clean database.

Demo account (create it on the Register page if the database is new):
`demo@shelfkeeper.test` / `demo12345`

## Project structure

```
server.js          Express server and all API routes
database.js        Creates the SQLite tables and inserts the starting products
public/            Everything the browser loads
  index.html         Home (from CA1)
  shop.html          Plans & Services – product catalogue
  basket.html        Shopping basket
  checkout.html      Checkout and order confirmation
  register.html      Registration
  login.html         Login
  inventory.html     The customer's stock (from CA1, now using the database)
  movements.html     Stock in / stock out (from CA1, now using the database)
  contact.html       Contact form (from CA1)
  style.css          CA1 styles + CA2 additions at the end
  js/common.js       Basket functions and login links, used on every page
  js/auth.js         Register and login form validation
  js/shop.js, basket.js, checkout.js, inventory.js, movements.js
```

## API routes

| Method | Route | What it does |
|---|---|---|
| POST | /api/register | Validate, hash the password with bcrypt, INSERT user |
| POST | /api/login | Find the user and compare the password with the hash |
| POST | /api/logout | End the session |
| GET | /api/me | Who is logged in |
| GET | /api/products | SELECT all products |
| POST | /api/orders | Save an order and its items (login required) |
| GET | /api/orders | The user's previous orders |
| GET / POST | /api/inventory | List / add the user's stock items |
| GET / POST | /api/movements | List / add stock movements (updates the quantity) |

## Database tables

`users`, `products`, `orders`, `order_items`, `inventory_items`, `movements`.

## References

- Express documentation: https://expressjs.com/
- Node.js `node:sqlite` documentation: https://nodejs.org/api/sqlite.html
- bcryptjs: https://www.npmjs.com/package/bcryptjs
- express-session: https://www.npmjs.com/package/express-session
