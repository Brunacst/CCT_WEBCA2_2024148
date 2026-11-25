// server.js
// The Node.js + Express back end (server) of ShelfKeeper.
// What it does:
//   - Sends the website files (HTML, CSS, JavaScript, images) from the "public" folder
//   - Receives the requests that the browser sends with fetch()
//   - Reads and writes the MySQL database (users, products, orders)
// How to start it (in the VS Code terminal):  node server.js
// Then open in Chrome:  http://localhost:3000


// ============================================================
// IMPORTS AND SETUP
// ============================================================

// express = the web framework (NodeJS First Class)
const express = require("express");
// express-session = remembers who is logged in (needed for the checkout)
const session = require("express-session");
// crypto = built into Node.js, used to hash the passwords (User Registration & Login class)
const crypto = require("crypto");

// The MySQL connection, created in database.js
const db = require("./database");

// Create the Express application
const app = express();

// Allow Express to read the JSON that the browser sends (req.body)
app.use(express.json());

// Send the files of the "public" folder (index.html, style.css, js/..., images/...)
// __dirname = the folder where server.js is
app.use(express.static(__dirname + "/public"));

// Session: after login, the server saves the user id in a session (using a cookie),
// so on the next requests it knows who is logged in and who is placing the order.
app.use(session({
    secret: process.env.SESSION_SECRET,   // secret text from the .env file
    resave: false,                        // do not save the session again if nothing changed
    saveUninitialized: false              // only create a session after login
}));

// Connect to MySQL first. The server only starts if the connection works.
db.connect(function(error) {
    if (error) {
        // error.code helps to find the problem, e.g.:
        // ECONNREFUSED = MySQL is not running, ER_ACCESS_DENIED_ERROR = wrong password in .env
        console.log("Database connection failed:", error.code, error.message);
        return;
    }
    console.log("MySQL connected successfully");

    // Start the server on port 3000
    app.listen(3000, function() {
        console.log("Server running at http://localhost:3000");
    });
});

// Turn a password into a hash, using a salt (random text).
// scryptSync is a slow hash on purpose, so it is hard to guess passwords.
// Same function as the "User Registration & Login" class.
function hashPassword(password, salt) {
    return crypto.scryptSync(password, salt, 64).toString("hex");
}


// ============================================================
// 1. REGISTRATION - POST /register  (called by js/auth.js)
// ============================================================
app.post("/register", function(req, res) {
    // Take name, email and password from the JSON sent by the browser
    let { name, email, password } = req.body || {};

    // Validate again on the server (the browser checks can be skipped)
    if (typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        name.trim() === "" ||
        email.trim() === "" ||
        password.length < 8) {
        // 400 = Bad Request (invalid data)
        return res.status(400).json({
            message: "Enter valid details and a password of at least 8 characters."
        });
    }

    name = name.trim();
    email = email.trim().toLowerCase();   // save emails in lower case

    // Create a random salt and hash the password.
    // We save "salt:hash" in the database, NEVER the real password.
    let salt = crypto.randomBytes(16).toString("hex");
    let hashedPassword = salt + ":" + hashPassword(password, salt);

    // INSERT the new user. The ? are placeholders: they protect against SQL injection.
    let sql = "INSERT INTO users (name, email, password) VALUES (?, ?, ?)";
    db.query(sql, [name, email, hashedPassword], function(error, result) {
        if (error) {
            // ER_DUP_ENTRY = this email already exists (the email column is UNIQUE)
            if (error.code === "ER_DUP_ENTRY") {
                // 409 = Conflict
                return res.status(409).json({ message: "An account with this email already exists." });
            }
            // 500 = server or database error
            return res.status(500).json({ message: "Registration failed." });
        }

        // Log the new user in straight away.
        // result.insertId = the id that MySQL gave to the new user.
        req.session.userId = result.insertId;
        req.session.userName = name;
        res.json({ message: "Registration successful! Welcome " + name });
    });
});


// ============================================================
// 2. LOGIN - POST /login  (called by js/auth.js)
// ============================================================
app.post("/login", function(req, res) {
    let { email, password } = req.body || {};

    // Both fields are required
    if (typeof email !== "string" ||
        typeof password !== "string" ||
        email.trim() === "" || password === "") {
        return res.status(400).json({ message: "Please enter email and password." });
    }

    email = email.trim().toLowerCase();

    // SELECT the user with this email
    let sql = "SELECT * FROM users WHERE email = ?";
    db.query(sql, [email], function(error, results) {
        if (error) {
            return res.status(500).json({ message: "Login failed." });
        }

        // No user with this email. 401 = Unauthorized.
        // We use the same message for "wrong email" and "wrong password",
        // so nobody can find out which emails are registered.
        if (results.length === 0) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        // The saved password looks like "salt:hash". split(":") separates the two parts.
        let user = results[0];
        let parts = user.password.split(":");
        let salt = parts[0];
        let storedHash = parts[1];

        // Hash the password typed now, with the SAME salt, and compare the two hashes
        let enteredHash = hashPassword(password, salt);
        let storedBuffer = Buffer.from(storedHash, "hex");
        let enteredBuffer = Buffer.from(enteredHash, "hex");
        let passwordMatches =
            storedBuffer.length === enteredBuffer.length &&
            crypto.timingSafeEqual(storedBuffer, enteredBuffer);   // safe comparison

        if (!passwordMatches) {
            return res.status(401).json({ message: "Invalid email or password." });
        }

        // Password correct: remember the user in the session
        req.session.userId = user.id;
        req.session.userName = user.name;
        res.json({ message: "Login successful! Welcome " + user.name });
    });
});


// ============================================================
// 3. LOGOUT - POST /logout  (called by the Logout link, js/common.js)
// ============================================================
app.post("/logout", function(req, res) {
    // Delete the session: the server forgets the user
    req.session.destroy(function() {
        res.json({ message: "Logged out." });
    });
});


// ============================================================
// 4. WHO IS LOGGED IN? - GET /me  (used by the menu and the checkout)
// ============================================================
app.get("/me", function(req, res) {
    // No user id in the session = nobody is logged in
    if (!req.session.userId) {
        return res.json({ user: null });
    }
    res.json({ user: { id: req.session.userId, name: req.session.userName } });
});


// ============================================================
// 5. PRODUCT CATALOGUE - GET /products  (used by the shop, basket and checkout)
// ============================================================
app.get("/products", function(req, res) {
    // SELECT all the products. ORDER BY: plans first, then services, cheapest first.
    let sql = "SELECT * FROM products ORDER BY type, price";
    db.query(sql, function(error, results) {
        if (error) {
            return res.status(500).json({ message: "Products could not be loaded." });
        }
        // Send the list of products to the browser as JSON
        res.json(results);
    });
});


// ============================================================
// 6. CHECKOUT - POST /orders  (called by js/checkout.js)
// Saves the order in the "orders" table and its products in "order_items"
// ============================================================
app.post("/orders", function(req, res) {
    // Only logged-in users can place an order
    if (!req.session.userId) {
        return res.status(401).json({ message: "Please log in first." });
    }

    // The basket sent by the browser: a list of { id, quantity }
    let basket = req.body.items;
    if (!basket || basket.length === 0) {
        return res.status(400).json({ message: "Your basket is empty." });
    }

    // Read the REAL prices from the database.
    // The browser only sends ids and quantities, so nobody can change a price.
    let sql = "SELECT id, price, type FROM products";
    db.query(sql, function(error, products) {
        if (error) {
            return res.status(500).json({ message: "The order could not be saved." });
        }

        let total = 0;
        let orderLines = [];   // each line: [product id, quantity, price]
        let planCount = 0;     // how many plans are in the order (only 1 is allowed)

        for (let i = 0; i < basket.length; i++) {
            // Find this basket product in the list from the database
            let product = null;
            for (let j = 0; j < products.length; j++) {
                if (products[j].id === basket[i].id) {
                    product = products[j];
                }
            }
            let quantity = parseInt(basket[i].quantity);

            // Product does not exist or quantity is not 1 or more: reject the order
            if (product === null || !(quantity >= 1)) {
                return res.status(400).json({ message: "Your basket contains an invalid item." });
            }

            // A customer can only buy ONE plan (the shop page also checks this,
            // but the server checks again because browser checks can be skipped)
            if (product.type === "plan") {
                planCount = planCount + quantity;
            }
            if (planCount > 1) {
                return res.status(400).json({ message: "You can only order one plan." });
            }

            total = total + product.price * quantity;
            orderLines.push([product.id, quantity, product.price]);
        }

        // 1st INSERT: the order (who bought it and the total)
        let orderSql = "INSERT INTO orders (user_id, total) VALUES (?, ?)";
        db.query(orderSql, [req.session.userId, total], function(error, result) {
            if (error) {
                return res.status(500).json({ message: "The order could not be saved." });
            }

            // result.insertId = the number of the order that was just created
            let orderId = result.insertId;

            // Prepare one row for each product: [order id, product id, quantity, price]
            let rows = [];
            for (let i = 0; i < orderLines.length; i++) {
                rows.push([orderId, orderLines[i][0], orderLines[i][1], orderLines[i][2]]);
            }

            // 2nd INSERT: all the products of the order.
            // "VALUES ?" with a list of rows inserts all the rows in one query.
            let itemsSql = "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ?";
            db.query(itemsSql, [rows], function(error) {
                if (error) {
                    return res.status(500).json({ message: "The order could not be saved." });
                }
                // Send the order number and the total back to the browser
                res.json({ message: "Order placed.", orderId: orderId, total: total });
            });
        });
    });
});


// ============================================================
// 7. MY ORDERS - GET /orders  (the "Your orders" table on the checkout page)
// ============================================================
app.get("/orders", function(req, res) {
    if (!req.session.userId) {
        return res.status(401).json({ message: "Please log in first." });
    }

    // SELECT only the orders of the logged-in user, newest first
    let sql = "SELECT id, total, created_at FROM orders WHERE user_id = ? ORDER BY id DESC";
    db.query(sql, [req.session.userId], function(error, results) {
        if (error) {
            return res.status(500).json({ message: "Orders could not be loaded." });
        }
        res.json(results);
    });
});
