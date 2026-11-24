// database.js
// Creates the connection to the MySQL database and exports it,
// so server.js can use it (same idea as the Employees class example, Lecture 10).
// The database and the tables are created by running shelfkeeperCA2.sql in MySQL Workbench.

// dotenv reads the .env file, so the MySQL password is NOT written in the code
// (the .env file is in .gitignore, so it is not uploaded to GitHub).
// __dirname = this project folder, so it works from any terminal folder.
require("dotenv").config({ path: __dirname + "/.env", quiet: true });

// mysql2 = the package that connects Node.js to MySQL
const mysql = require("mysql2");

// The connection details come from the .env file (process.env.NAME)
const connection = mysql.createConnection({
    host: process.env.DB_HOST,           // localhost
    user: process.env.DB_USER,           // root
    password: process.env.DB_PASSWORD,   // your MySQL password
    database: process.env.DB_NAME,       // shelfkeeper_db
    });

// Export the connection: server.js gets it with require("./database")
module.exports = connection;
