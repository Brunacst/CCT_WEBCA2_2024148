// common.js
// Used by: EVERY page (it is loaded before the other script of each page)
// What it does:
//   1. Small helper functions (price format and XSS protection)
//   2. The shopping basket (saved in the browser with localStorage)
//   3. The Login / Logout links in the navigation bar


// ============================================================
// 1. HELPERS
// ============================================================

// Show a price in euros with 2 decimals, e.g. 19 -> "€19.00"
function formatPrice(value) {
    return "€" + Number(value).toFixed(2);
}

// Security (Lecture 11 - XSS):
// Before putting text from the database inside innerHTML, we change the special
// characters < > & " ' into safe codes. This way the text is only shown on the page
// and can never run as HTML or JavaScript.
function esc(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}


// ============================================================
// 2. SHOPPING BASKET
// The basket is saved in the browser (localStorage), so it is kept when the user
// changes page. It is a list like this:
//     [ { id: 2, quantity: 1 }, { id: 5, quantity: 2 } ]
// Only the product id and the quantity are saved. The name and the price always
// come from the database.
// ============================================================

// Read the basket from localStorage
function getBasket() {
    let saved = localStorage.getItem("shelfkeeper-basket");

    // Nothing saved yet: the basket is an empty list
    if (saved === null) {
        return [];
    }

    // localStorage only keeps text, so JSON.parse turns the text back into a list
    return JSON.parse(saved);
}

// Save the basket in localStorage and update the number in the menu
function saveBasket(basket) {
    // JSON.stringify turns the list into text so it can be saved
    localStorage.setItem("shelfkeeper-basket", JSON.stringify(basket));
    updateBasketCount();
}

// Find the position of a product in the basket.
// Returns the position (0, 1, 2...) or -1 if the product is not in the basket.
function findInBasket(basket, productId) {
    for (let i = 0; i < basket.length; i++) {
        if (basket[i].id === productId) {
            return i;
        }
    }
    return -1;
}

// Add one unit of a product (called by the "Add to basket" buttons in shop.js)
function addToBasket(productId) {
    let basket = getBasket();
    let position = findInBasket(basket, productId);

    if (position === -1) {
        // Not in the basket yet: add it with quantity 1
        basket.push({ id: productId, quantity: 1 });
    } else {
        // Already in the basket: add one more
        basket[position].quantity = basket[position].quantity + 1;
    }

    saveBasket(basket);
}

// Change the quantity by +1 or -1 (the + and − buttons in basket.js).
// When the quantity reaches 0, the product is removed.
function changeQuantity(productId, change) {
    let basket = getBasket();
    let position = findInBasket(basket, productId);

    // Product not found: nothing to change
    if (position === -1) {
        return;
    }

    basket[position].quantity = basket[position].quantity + change;

    if (basket[position].quantity <= 0) {
        removeFromBasket(productId);   // 0 left: remove it completely
    } else {
        saveBasket(basket);
    }
}

// Remove a product from the basket (the "Remove" button in basket.js).
// We build a NEW list with every product except the one we want to remove.
function removeFromBasket(productId) {
    let basket = getBasket();
    let newBasket = [];

    for (let i = 0; i < basket.length; i++) {
        if (basket[i].id !== productId) {
            newBasket.push(basket[i]);   // keep this product
        }
    }

    saveBasket(newBasket);
}

// Empty the basket (used after the order is placed in checkout.js)
function clearBasket() {
    saveBasket([]);
}

// Show the number of items next to "Basket" in the menu, e.g. "Basket (3)"
function updateBasketCount() {
    let basket = getBasket();
    let total = 0;

    // Add the quantity of every product
    for (let i = 0; i < basket.length; i++) {
        total = total + basket[i].quantity;
    }

    document.getElementById("basketCount").textContent = total;
}


// ============================================================
// 3. LOGIN / LOGOUT LINKS IN THE NAVIGATION BAR
// ============================================================
function loadAccountLinks() {
    // GET /me - the server answers with the logged-in user, or user: null
    fetch("/me")
        .then(response => response.json())
        .then(data => {
            // The empty <li id="accountLinks"> in the menu of every page
            let area = document.getElementById("accountLinks");

            if (data.user) {
                // Logged in: show "Hi, name" and a Logout link
                area.innerHTML = "<span class='nav-user'>Hi, " + esc(data.user.name) + "</span>" +
                                 "<a href='#' id='logoutLink'>Logout</a>";

                // When Logout is clicked: tell the server (POST /logout), then go to Home
                document.getElementById("logoutLink").addEventListener("click", function (event) {
                    event.preventDefault();   // do not follow the "#" link
                    fetch("/logout", { method: "POST" })
                        .then(() => {
                            window.location.href = "index.html";
                        });
                });
            } else {
                // Not logged in: show the Login and Register links
                area.innerHTML = "<a href='login.html'>Login</a><a href='register.html'>Register</a>";
            }
        })
        .catch(error => {
            // This happens when the page is opened without the Node.js server
            // (for example, double-clicking the HTML file or using Live Server)
            console.log(error);
            alert("Cannot reach the server. Run \"node server.js\" and open http://localhost:3000");
        });
}


// Run these two functions when any page opens
updateBasketCount();
loadAccountLinks();
