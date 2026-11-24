// checkout.js
// Used by: checkout.html (Checkout page)
// What it does:
//   1. Checks if the user is logged in (only logged-in users can buy)
//   2. Shows the order summary: products, quantities and total
//   3. Sends the order to the server when "Place order" is clicked
//   4. Shows a confirmation message and the user's previous orders
// This is a demo shop: no card details are asked and no real payment is taken.


// The empty <div id="checkoutArea"> in checkout.html, where everything is shown
let checkoutArea = document.getElementById("checkoutArea");


// ============================================================
// 1. When the page opens: is the user logged in?
// ============================================================
// GET /me - the server answers with the logged-in user, or user: null
fetch("/me")
    .then(response => response.json())
    .then(data => {
        if (data.user) {
            // Logged in: show the order summary and the previous orders
            showSummary(data.user.name);
            loadOrders();
        } else {
            // Not logged in: ask the user to log in or register first
            checkoutArea.innerHTML =
                "<p>Please log in or create an account to place your order.</p>" +
                "<a class='buttonindex' href='login.html'>Log in</a> " +
                "<a class='buttonindex secondary-link' href='register.html'>Register</a>";
        }
    });


// ============================================================
// 2. Show the products in the basket and the total
// ============================================================
function showSummary(userName) {
    // The basket saved in the browser (common.js): a list of { id, quantity }
    let basket = getBasket();

    // Empty basket: nothing to buy, show a link to the shop and stop here
    if (basket.length === 0) {
        checkoutArea.innerHTML = "<p>Your basket is empty.</p>" +
                                 "<a class='buttonindex' href='shop.html'>Browse plans &amp; services</a>";
        return;
    }

    // Get the names and prices from the database
    fetch("/products")
        .then(response => response.json())
        .then(products => {
            let rows = "";    // the HTML of the table rows
            let total = 0;    // the total price

            // For each product in the basket...
            for (let i = 0; i < basket.length; i++) {
                // ...find the same product in the list from the database
                for (let j = 0; j < products.length; j++) {
                    if (products[j].id === basket[i].id) {
                        let subtotal = products[j].price * basket[i].quantity;
                        total = total + subtotal;
                        rows += "<tr><td>" + esc(products[j].name) + "</td><td>" + basket[i].quantity +
                                "</td><td>" + formatPrice(subtotal) + "</td></tr>";
                    }
                }
            }

            // Show the summary table, the total and the "Place order" button
            checkoutArea.innerHTML =
                "<h2>Order summary</h2>" +
                "<p>Ordering as <strong>" + esc(userName) + "</strong>.</p>" +
                "<div class='table-scroll'><table>" +
                "<tr><th>Product</th><th>Quantity</th><th>Subtotal</th></tr>" + rows +
                "</table></div>" +
                "<p class='basket-total'>Total: <strong>" + formatPrice(total) + "</strong></p>" +
                "<div class='highlight'>Demo checkout: no card details are needed and no payment is taken.</div>" +
                "<div class='basket-actions'>" +
                "<a class='button secondary-button' href='basket.html'>Back to basket</a>" +
                "<button class='button' id='placeOrder' type='button'>Place order</button>" +
                "</div>" +
                "<p id='checkoutError' class='error'></p>";

            // The button only exists now, so we connect the click event here
            document.getElementById("placeOrder").addEventListener("click", placeOrder);
        });
}


// ============================================================
// 3. Send the order to the server - POST /orders
// Only the product ids and quantities are sent.
// The server reads the real prices from the database, so nobody can change the price.
// ============================================================
async function placeOrder() {
    let button = document.getElementById("placeOrder");
    button.disabled = true;   // stop double clicks (the order is not saved twice)

    try {
        // Same structure as the "User Registration & Login" class
        let response = await fetch("/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: getBasket() })
        });
        let data = await response.json();   // e.g. { message, orderId, total }

        if (response.ok) {
            // Order saved: empty the basket and show the confirmation message
            clearBasket();
            checkoutArea.innerHTML =
                "<div class='confirmation'>" +
                "<h2>Thank you! Your order has been placed.</h2>" +
                "<p>Order number <strong>#" + data.orderId + "</strong> - total " +
                "<strong>" + formatPrice(data.total) + "</strong>.</p>" +
                "<p>Your ShelfKeeper plan is now active. We will contact you by email to set up your account.</p>" +
                "<a class='buttonindex' href='index.html'>Back to Home</a>" +
                "</div>";
            loadOrders();   // show the new order in the "Your orders" table
        } else {
            // The server said no (e.g. not logged in): show its message
            document.getElementById("checkoutError").textContent = data.message;
            button.disabled = false;   // let the user try again
        }
    } catch (error) {
        // The server is not running
        document.getElementById("checkoutError").textContent = "Unable to connect to server";
        button.disabled = false;
    }
}


// ============================================================
// 4. Show the user's previous orders - GET /orders (SELECT from the orders table)
// ============================================================
function loadOrders() {
    fetch("/orders")
        .then(response => response.json())
        .then(orders => {
            // No orders yet: keep the "Your orders" section hidden
            if (orders.length === 0) {
                return;
            }

            let rows = "";
            for (let i = 0; i < orders.length; i++) {
                // created_at starts with the date, e.g. "2026-11-24T16:38:26..." - substring(0, 10) keeps only "2026-11-24"
                rows += "<tr><td>#" + orders[i].id + "</td><td>" + esc(orders[i].created_at.substring(0, 10)) +
                        "</td><td>" + formatPrice(orders[i].total) + "</td></tr>";
            }

            document.getElementById("ordersArea").innerHTML =
                "<div class='table-scroll'><table>" +
                "<tr><th>Order</th><th>Date</th><th>Total</th></tr>" +
                rows + "</table></div>";

            // Show the section (it starts with class="hidden" in checkout.html)
            document.getElementById("ordersSection").classList.remove("hidden");
        });
}
