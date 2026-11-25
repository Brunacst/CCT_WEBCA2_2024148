// basket.js
// Used by: basket.html (Basket page)
// What it does:
//   1. Gets the product details (name, price, image) from the database
//   2. Shows a table with the products in the basket
//   3. Lets the user add one (+), remove one (−) or remove the product completely
//   4. Calculates the subtotal of each line and the total price


// List with all the products from the database (filled when the page opens)
let allProducts = [];


// ------------------------------------------------------------
// Find the details of one product by its id
// Returns the product, or null if it does not exist
// ------------------------------------------------------------
function findProduct(productId) {
    for (let i = 0; i < allProducts.length; i++) {
        if (allProducts[i].id === productId) {
            return allProducts[i];
        }
    }
    return null;
}


// ------------------------------------------------------------
// Functions called by the onclick of the buttons in the table.
// Each one changes the basket (common.js) and then shows the table again.
// ------------------------------------------------------------

// "+" button: one more of this product
function oneMore(productId) {
    changeQuantity(productId, 1);
    showBasket();
}

// "−" button: one less of this product (removed when it reaches 0)
function oneLess(productId) {
    changeQuantity(productId, -1);
    showBasket();
}

// "Remove" button: take the product out of the basket
function removeProduct(productId) {
    removeFromBasket(productId);
    showBasket();
}


// ------------------------------------------------------------
// Show the basket table and the total
// ------------------------------------------------------------
function showBasket() {
    // The basket saved in the browser: a list of { id, quantity }
    let basket = getBasket();
    let area = document.getElementById("basketArea");

    // Empty basket: show a message and a link to the shop, then stop here
    if (basket.length === 0) {
        area.innerHTML = "<p>Your basket is empty.</p>" +
                         "<a class='buttonindex' href='shop.html'>Browse plans &amp; services</a>";
        return;
    }

    let rows = "";    // the HTML of all the table rows
    let total = 0;    // the total price, calculated in the loop

    for (let i = 0; i < basket.length; i++) {
        // Get the name, price and image of this product
        let product = findProduct(basket[i].id);

        // If the product does not exist anymore in the database, skip it
        if (product === null) {
            continue;
        }

        // Subtotal = price x quantity, and add it to the total
        let subtotal = product.price * basket[i].quantity;
        total = total + subtotal;

        // Quantity column:
        // - plans: only 1 is allowed, so there are no − / + buttons
        // - services: the − and + buttons call oneLess() and oneMore()
        let quantityCell = "<span>1</span>";
        if (product.type !== "plan") {
            quantityCell =
                "<div class='qty'>" +
                    "<button type='button' onclick='oneLess(" + product.id + ")'>−</button>" +
                    "<span>" + basket[i].quantity + "</span>" +
                    "<button type='button' onclick='oneMore(" + product.id + ")'>+</button>" +
                "</div>";
        }

        // One row of the table. The Remove button calls removeProduct()
        rows += "<tr>" +
            "<td class='basket-product'><img src='" + esc(product.image) + "' alt=''>" + esc(product.name) + "</td>" +
            "<td>" + formatPrice(product.price) + "</td>" +
            "<td>" + quantityCell + "</td>" +
            "<td>" + formatPrice(subtotal) + "</td>" +
            "<td><button type='button' class='remove-button' onclick='removeProduct(" + product.id + ")'>Remove</button></td>" +
            "</tr>";
    }

    // Put the table, the total and the two buttons on the page
    area.innerHTML =
        "<div class='table-scroll'><table>" +
        "<tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th>Remove</th></tr>" +
        rows +
        "</table></div>" +
        "<p class='basket-total'>Total: <strong>" + formatPrice(total) + "</strong></p>" +
        "<div class='basket-actions'>" +
        "<a class='button secondary-button' href='shop.html'>Continue shopping</a>" +
        "<a class='button' href='checkout.html'>Go to checkout</a>" +
        "</div>";
}


// ------------------------------------------------------------
// When the page opens: load the products from the database, then show the basket
// ------------------------------------------------------------
fetch("/products")
    .then(response => response.json())
    .then(data => {
        allProducts = data;   // save the products in the list at the top
        showBasket();
    })
    .catch(error => {
        console.log(error);
        document.getElementById("basketArea").innerHTML =
            "<p class='error'>Unable to load the basket. Please try again.</p>";
    });
