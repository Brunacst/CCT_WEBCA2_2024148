// database.js
// Creates the SQLite database (a single file called shelfkeeper.db),
// creates the tables if they do not exist yet and inserts the starting products.
// SQLite is built into Node.js (node:sqlite), so no database server needs to be installed.

const { DatabaseSync } = require('node:sqlite');
const path = require('path');

// Open (or create) the database file next to this script
const db = new DatabaseSync(path.join(__dirname, 'shelfkeeper.db'));

// Make SQLite check the FOREIGN KEY links between tables
db.exec('PRAGMA foreign_keys = ON');

// ------------------------------------------------------------
// 1. Tables
// ------------------------------------------------------------
db.exec(`
    -- Registered customers. The password is NEVER stored as plain text, only its bcrypt hash.
    CREATE TABLE IF NOT EXISTS users (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        name          TEXT NOT NULL,
        email         TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Products sold in the shop: ShelfKeeper plans and one-off services
    CREATE TABLE IF NOT EXISTS products (
        id          INTEGER PRIMARY KEY AUTOINCREMENT,
        name        TEXT NOT NULL,
        type        TEXT NOT NULL,          -- 'plan' or 'service'
        description TEXT NOT NULL,
        price       REAL NOT NULL,
        price_note  TEXT NOT NULL,          -- e.g. 'per month' or 'one-off'
        image       TEXT NOT NULL
    );

    -- One row per order placed at checkout
    CREATE TABLE IF NOT EXISTS orders (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id    INTEGER NOT NULL REFERENCES users(id),
        total      REAL NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- The products inside each order (an order can have many products)
    CREATE TABLE IF NOT EXISTS order_items (
        id         INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id   INTEGER NOT NULL REFERENCES orders(id),
        product_id INTEGER NOT NULL REFERENCES products(id),
        quantity   INTEGER NOT NULL,
        price      REAL NOT NULL           -- price at the moment of purchase
    );

    -- Each customer's own stock items (the ShelfKeeper inventory tool)
    CREATE TABLE IF NOT EXISTS inventory_items (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id   INTEGER NOT NULL REFERENCES users(id),
        name      TEXT NOT NULL,
        sku       TEXT NOT NULL,
        category  TEXT NOT NULL,
        quantity  INTEGER NOT NULL DEFAULT 0,
        min_level INTEGER NOT NULL DEFAULT 0
    );

    -- Stock in / stock out records for each customer
    CREATE TABLE IF NOT EXISTS movements (
        id       INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id  INTEGER NOT NULL REFERENCES users(id),
        item_id  INTEGER NOT NULL REFERENCES inventory_items(id),
        type     TEXT NOT NULL,             -- 'in' or 'out'
        quantity INTEGER NOT NULL,
        note     TEXT,
        date     TEXT NOT NULL DEFAULT (date('now'))
    );
`);

// ------------------------------------------------------------
// 2. Starting products (only inserted the first time, when the table is empty)
// ------------------------------------------------------------
const productCount = db.prepare('SELECT COUNT(*) AS total FROM products').get().total;

if (productCount === 0) {
    const insertProduct = db.prepare(`
        INSERT INTO products (name, type, description, price, price_note, image)
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertProduct.run('Starter Plan', 'plan',
        'For very small shops. Up to 50 products, stock in and out records and low stock warnings.',
        9, 'per month', 'images/products/starter.svg');

    insertProduct.run('Shop Plan', 'plan',
        'Our most popular plan. Up to 1,000 products, full movement history and 2 staff accounts.',
        19, 'per month', 'images/products/shop.svg');

    insertProduct.run('Multi-site Plan', 'plan',
        'For growing businesses. Unlimited products, up to 3 locations, 10 staff accounts and priority support.',
        49, 'per month', 'images/products/multisite.svg');

    insertProduct.run('Setup Support', 'service',
        'We review how you manage stock today and set up your ShelfKeeper workspace with you.',
        99, 'one-off', 'images/products/setup.svg');

    insertProduct.run('Data Import', 'service',
        'Send us your spreadsheet and we import all your products and quantities for you.',
        59, 'one-off', 'images/products/import.svg');

    insertProduct.run('Team Training', 'service',
        'A one-hour online session to show your staff how to record deliveries and sales.',
        79, 'one-off', 'images/products/training.svg');
}

// ------------------------------------------------------------
// 3. Sample stock for a new customer (same items used in CA1),
//    so the Inventory page is not empty after registering
// ------------------------------------------------------------
function addSampleInventory(userId) {
    const insertItem = db.prepare(`
        INSERT INTO inventory_items (user_id, name, sku, category, quantity, min_level)
        VALUES (?, ?, ?, ?, ?, ?)
    `);
    insertItem.run(userId, 'Blue Notebook', 'BN-001', 'Stationery', 45, 10);
    insertItem.run(userId, 'Black Pens', 'BP-001', 'Stationery', 12, 10);
    insertItem.run(userId, 'Paper Rainbow A3', 'PR-003', 'Office', 4, 5);
    insertItem.run(userId, 'USB Cable', 'UC-001', 'Electronics', 2, 5);
    insertItem.run(userId, 'Whiteboard Markers', 'WM-001', 'Stationery', 0, 5);
}

module.exports = { db, addSampleInventory };
