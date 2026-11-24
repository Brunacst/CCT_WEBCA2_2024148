-- This is the database for the ShelfKeeper website, its 4 tables and the 6 products sold in the shop
-- TO REMEMBER: running it again resets the database (all users and orders will be deleted)


-- Delete the old database (if it exists) and create a new empty one
DROP DATABASE IF EXISTS shelfkeeper_db;

CREATE DATABASE IF NOT EXISTS shelfkeeper_db;

-- Select this database for the current session
USE shelfkeeper_db;

-- ------------------------------------------------------------
-- TABLE 1: users - the registered customers
-- ------------------------------------------------------------
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,           -- creates a unique, sequential ID automatically (1, 2, 3...)
    name VARCHAR(100) NOT NULL,                  -- NOT NULL = ensures that the column cannot be left empty 
    email VARCHAR(255) NOT NULL UNIQUE,          -- UNIQUE = the same email cannot be registered twice
    password VARCHAR(255) NOT NULL,              -- stores "salt:hash", NEVER store the real password
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP   -- automatically records the exact date and time when the row of registration is inserted
);

-- ------------------------------------------------------------
-- TABLE 2: products - the ShelfKeeper plans and one-off services sold in the shop
-- ------------------------------------------------------------
CREATE TABLE products (
    id INT AUTO_INCREMENT PRIMARY KEY,     -- unique product ID, created automatically
    name VARCHAR(100) NOT NULL,			   -- display name of the plan or service
    type VARCHAR(20) NOT NULL,             -- 'plan' or 'service' (the shop shows them in 2 sections)
    description VARCHAR(255) NOT NULL,	   -- short summary shown on the product card
    price DECIMAL(10,2) NOT NULL,         -- DECIMAL(10,2) = a number with 2 decimals, e.g. 19.00
    price_note VARCHAR(30) NOT NULL,      -- 'per month' or 'one-off'
    image VARCHAR(100) NOT NULL           -- path of the image inside the "public" folder
);

-- ------------------------------------------------------------
-- TABLE 3: orders - one row for each order placed at checkout
-- ------------------------------------------------------------
CREATE TABLE orders (
    id INT AUTO_INCREMENT PRIMARY KEY,    -- the order number (#1, #2...)
    user_id INT NOT NULL,                 -- who placed the order
    total DECIMAL(10,2) NOT NULL,         -- total price of the order
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP, -- date and time the order was done
    -- FOREIGN KEY = user_id must be the id of a user that exists in the users table
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- ------------------------------------------------------------
-- TABLE 4: order_items - the products inside each order
-- (one order can have many products, so they are saved in a separate table)
-- ------------------------------------------------------------
CREATE TABLE order_items (
    id INT AUTO_INCREMENT PRIMARY KEY,    -- unique ID for each item line in the order
    order_id INT NOT NULL,                -- The order this line item belongs to
    product_id INT NOT NULL,              -- The product that was purchased
    quantity INT NOT NULL,				  -- The quantity of this product purchased
    price DECIMAL(10,2) NOT NULL,         -- Price per unit at the time of purchase
    -- links each item to an existing order and an existing product
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
);


-- ------------------------------------------------------------
-- The 6 products of the shop (3 plans + 3 services)
-- To change a name, description, price or image: edit here and run the file again
-- ------------------------------------------------------------
INSERT INTO products (name, type, description, price, price_note, image) VALUES
('Starter Plan', 'plan', 'For very small shops. Up to 50 products, stock in and out records and low stock warnings.', 9.00, 'per month', 'images/products/starter-plan.jpg'),
('Shop Plan', 'plan', 'Our most popular plan. Up to 1,000 products, full movement history and 2 staff accounts.', 19.00, 'per month', 'images/products/shop-plan.jpg'),
('Multi-site Plan', 'plan', 'For growing businesses. Unlimited products, up to 3 locations, 10 staff accounts and priority support.', 49.00, 'per month', 'images/products/multisite-plan.jpg'),
('Setup Support', 'service', 'We review how you manage stock today and set up your ShelfKeeper workspace with you.', 99.00, 'one-off', 'images/products/setup-support.jpg'),
('Data Import', 'service', 'Send us your spreadsheet and we import all your products and quantities for you.', 59.00, 'one-off', 'images/products/data-import.jpg'),
('Team Training', 'service', 'A one-hour online session to show your staff how to record deliveries and sales.', 79.00, 'one-off', 'images/products/team-training.jpg');


-- ------------------------------------------------------------
-- Check the data (It shows the data is in the database)
-- ------------------------------------------------------------
SELECT * FROM products;
SELECT * FROM users;          -- the password column shows salt:hash
SELECT * FROM orders;         -- the orders placed at checkout
SELECT * FROM order_items;    -- the products inside each order
