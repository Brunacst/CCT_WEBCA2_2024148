// server.js
// The Node.js + Express back end for ShelfKeeper.
// - Serves the website files from the "public" folder
// - Provides a JSON API that the front-end JavaScript calls with fetch()
// Start it with:  npm start   and open  http://localhost:3000

const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const path = require('path');
const { db, addSampleInventory } = require('./database');

const app = express();
const PORT = 3000;

// ------------------------------------------------------------
// Middleware (code that runs before every route)
// ------------------------------------------------------------
app.use(express.json());                                   // read JSON sent by fetch()
app.use(express.static(path.join(__dirname, 'public')));   // serve HTML, CSS, JS and images

// Sessions: after login the server remembers who the user is (using a cookie)
app.use(session({
    secret: 'shelfkeeper-ca2-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 2 }                 // 2 hours
}));

// Protects routes that need a logged-in user
function requireLogin(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Please log in first.' });
    }
    next();
}

// Same simple rules used in the browser (validation is checked on both sides)
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const namePattern = /^[A-Za-zÀ-ÿ' -]+$/;

// ============================================================
// 1. Registration, login and logout
// ============================================================

// Register a new user: validate, hash the password, INSERT into the users table
app.post('/api/register', (req, res) => {
    const name = (req.body.name || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    if (!name || !namePattern.test(name)) {
        return res.status(400).json({ error: 'Please enter a valid name (letters and spaces only).' });
    }
    if (!emailPattern.test(email)) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
        return res.status(400).json({ error: 'Password must have at least 8 characters.' });
    }

    // Check that the email is not already registered
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    // bcrypt turns the password into a hash (10 = salt rounds). The real password is never saved.
    const passwordHash = bcrypt.hashSync(password, 10);

    const result = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
        .run(name, email, passwordHash);
    const userId = Number(result.lastInsertRowid);

    addSampleInventory(userId);   // give the new customer some example stock

    // Log the user in straight away
    req.session.userId = userId;
    req.session.userName = name;
    res.status(201).json({ message: 'Account created.', user: { id: userId, name } });
});

// Login: find the user by email and compare the password with the stored hash
app.post('/api/login', (req, res) => {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    // Same message for "wrong email" and "wrong password" so we do not reveal which emails exist
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
        return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    req.session.userId = user.id;
    req.session.userName = user.name;
    res.json({ message: 'Logged in.', user: { id: user.id, name: user.name } });
});

app.post('/api/logout', (req, res) => {
    req.session.destroy(() => res.json({ message: 'Logged out.' }));
});

// Tells the front end who is logged in (used by the navigation bar)
app.get('/api/me', (req, res) => {
    if (!req.session.userId) return res.json({ user: null });
    res.json({ user: { id: req.session.userId, name: req.session.userName } });
});

// ============================================================
// 2. Product catalogue (SELECT from the products table)
// ============================================================
app.get('/api/products', (req, res) => {
    const products = db.prepare('SELECT * FROM products ORDER BY type, price').all();
    res.json(products);
});

app.get('/api/products/:id', (req, res) => {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.json(product);
});

// ============================================================
// 3. Checkout: save the order and its items
// ============================================================
app.post('/api/orders', requireLogin, (req, res) => {
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    if (items.length === 0) {
        return res.status(400).json({ error: 'Your basket is empty.' });
    }

    // Prices are read from the database, not from the browser, so they cannot be changed by the user
    const findProduct = db.prepare('SELECT id, name, price FROM products WHERE id = ?');
    const lines = [];
    let total = 0;

    for (const item of items) {
        const product = findProduct.get(item.id);
        const quantity = parseInt(item.quantity, 10);
        if (!product || !(quantity >= 1 && quantity <= 99)) {
            return res.status(400).json({ error: 'Your basket contains an invalid item.' });
        }
        lines.push({ product, quantity });
        total += product.price * quantity;
    }

    // Transaction: either the order AND all its items are saved, or nothing is saved
    db.exec('BEGIN');
    try {
        const order = db.prepare('INSERT INTO orders (user_id, total) VALUES (?, ?)')
            .run(req.session.userId, total);
        const orderId = Number(order.lastInsertRowid);

        const insertLine = db.prepare(
            'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)');
        for (const line of lines) {
            insertLine.run(orderId, line.product.id, line.quantity, line.product.price);
        }
        db.exec('COMMIT');

        res.status(201).json({ message: 'Order placed.', orderId, total });
    } catch (error) {
        db.exec('ROLLBACK');
        res.status(500).json({ error: 'The order could not be saved. Please try again.' });
    }
});

// The logged-in user's previous orders (shown on the checkout page)
app.get('/api/orders', requireLogin, (req, res) => {
    const orders = db.prepare(`
        SELECT orders.id, orders.total, orders.created_at,
               GROUP_CONCAT(order_items.quantity || ' x ' || products.name, ', ') AS items
        FROM orders
        JOIN order_items ON order_items.order_id = orders.id
        JOIN products    ON products.id = order_items.product_id
        WHERE orders.user_id = ?
        GROUP BY orders.id
        ORDER BY orders.id DESC
    `).all(req.session.userId);
    res.json(orders);
});

// ============================================================
// 4. Inventory tool (each user only sees their own items)
// ============================================================
app.get('/api/inventory', requireLogin, (req, res) => {
    const items = db.prepare('SELECT * FROM inventory_items WHERE user_id = ? ORDER BY name')
        .all(req.session.userId);
    res.json(items);
});

app.post('/api/inventory', requireLogin, (req, res) => {
    const name = (req.body.name || '').trim();
    const sku = (req.body.sku || '').trim().toUpperCase();
    const category = (req.body.category || '').trim();
    const quantity = parseInt(req.body.quantity, 10);
    const minLevel = parseInt(req.body.minLevel, 10);

    if (!name || !sku || !category) {
        return res.status(400).json({ error: 'Please fill in name, SKU and category.' });
    }
    if (!(quantity >= 0) || !(minLevel >= 0)) {
        return res.status(400).json({ error: 'Quantity and minimum must be 0 or more.' });
    }

    const result = db.prepare(`
        INSERT INTO inventory_items (user_id, name, sku, category, quantity, min_level)
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(req.session.userId, name, sku, category, quantity, minLevel);

    res.status(201).json({ message: 'Product added.', id: Number(result.lastInsertRowid) });
});

// ============================================================
// 5. Stock movements (stock in / stock out)
// ============================================================
app.get('/api/movements', requireLogin, (req, res) => {
    const movements = db.prepare(`
        SELECT movements.*, inventory_items.name AS item_name, inventory_items.sku
        FROM movements
        JOIN inventory_items ON inventory_items.id = movements.item_id
        WHERE movements.user_id = ?
        ORDER BY movements.id DESC
    `).all(req.session.userId);
    res.json(movements);
});

app.post('/api/movements', requireLogin, (req, res) => {
    const itemId = parseInt(req.body.itemId, 10);
    const type = req.body.type;
    const quantity = parseInt(req.body.quantity, 10);
    const note = (req.body.note || '').trim();

    // The item must belong to the logged-in user
    const item = db.prepare('SELECT * FROM inventory_items WHERE id = ? AND user_id = ?')
        .get(itemId, req.session.userId);

    if (!item) return res.status(400).json({ error: 'Please choose a product.' });
    if (type !== 'in' && type !== 'out') return res.status(400).json({ error: 'Please choose stock in or stock out.' });
    if (!(quantity >= 1)) return res.status(400).json({ error: 'Quantity must be at least 1.' });
    if (type === 'out' && quantity > item.quantity) {
        return res.status(400).json({ error: `Only ${item.quantity} in stock. You cannot remove ${quantity}.` });
    }

    const newQuantity = type === 'in' ? item.quantity + quantity : item.quantity - quantity;

    // Save the movement AND update the product quantity together
    db.exec('BEGIN');
    try {
        db.prepare('INSERT INTO movements (user_id, item_id, type, quantity, note) VALUES (?, ?, ?, ?, ?)')
            .run(req.session.userId, itemId, type, quantity, note);
        db.prepare('UPDATE inventory_items SET quantity = ? WHERE id = ?').run(newQuantity, itemId);
        db.exec('COMMIT');
        res.status(201).json({ message: 'Movement saved.', newQuantity });
    } catch (error) {
        db.exec('ROLLBACK');
        res.status(500).json({ error: 'The movement could not be saved.' });
    }
});

app.listen(PORT, () => {
    console.log(`ShelfKeeper is running on http://localhost:${PORT}`);
});
