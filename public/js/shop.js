// shop.js
// Used by: shop.html (Plans & Services page)
// What it does:
//   1. Asks the server for the products (the server reads them from the MySQL database)
//   2. Creates one card for each product (same "card" style as the Home page in CA1)
//   3. Adds the product to the basket when the "Add to basket" button is clicked
//   4. A customer can only choose ONE plan: when a plan is in the basket,
//      the buttons of the plans are disabled (services can be added many times)


// List with all the products from the database (filled when the page opens)
let allProducts = [];


// ------------------------------------------------------------
// Is there a plan in the basket?
// Returns the id of the plan in the basket, or 0 if there is no plan.
// ------------------------------------------------------------
function planInBasket() {
    let basket = getBasket();   // getBasket() is in common.js

    // For each product in the basket...
    for (let i = 0; i < basket.length; i++) {
        // ...find it in the list from the database and check its type
        for (let j = 0; j < allProducts.length; j++) {
            if (allProducts[j].id === basket[i].id && allProducts[j].type === "plan") {
                return allProducts[j].id;
            }
        }
    }
    return 0;
}


// ------------------------------------------------------------
// Called by the onclick of each "Add to basket" button
// productId = the id of the product in the database (e.g. 3)
// ------------------------------------------------------------
function addProduct(productId) {
    // addToBasket() is in common.js (it saves the product in localStorage)
    addToBasket(productId);

    // Show a short message so the user knows it worked
    document.getElementById("shopMessage").textContent = "Product added to your basket.";

    // Show the cards again, so the plan buttons are disabled if a plan was added
    showProducts();
}


// ------------------------------------------------------------
// Show the product cards on the page
// ------------------------------------------------------------
function showProducts() {
    // Two empty texts: one for the plans and one for the services
    let plans = "";
    let services = "";

    // The id of the plan already in the basket (0 = no plan yet)
    let chosenPlan = planInBasket();

    // Go through every product that came from the database
    for (let i = 0; i < allProducts.length; i++) {
        let product = allProducts[i];

        // The button of the card. onclick="addProduct(3)" tells it which product to add.
        let button = "<button class='button' type='button' onclick='addProduct(" + product.id + ")'>Add to basket</button>";

        // Plans: only one plan is allowed, so if there is already a plan in the basket,
        // the plan buttons are disabled
        if (product.type === "plan" && chosenPlan !== 0) {
            if (product.id === chosenPlan) {
                button = "<button class='button' type='button' disabled>In your basket ✓</button>";
            } else {
                button = "<button class='button' type='button' disabled>One plan only</button>";
            }
        }

        // Build the HTML of one card.
        // esc() (in common.js) protects the page against XSS (Lecture 11).
        let card =
            "<div class='card product-card'>" +
                "<img src='" + esc(product.image) + "' alt='" + esc(product.name) + "'>" +
                "<h3>" + esc(product.name) + "</h3>" +
                "<p>" + esc(product.description) + "</p>" +
                "<p class='price'>" + formatPrice(product.price) + " <small>" + esc(product.price_note) + "</small></p>" +
                button +
            "</div>";

        // The "type" column in the database says if it is a plan or a service
        if (product.type === "plan") {
            plans += card;      // add the card to the plans section
        } else {
            services += card;   // add the card to the services section
        }
    }

    // Put the cards inside the two empty <div> of shop.html
    document.getElementById("planList").innerHTML = plans;
    document.getElementById("serviceList").innerHTML = services;
}


// ------------------------------------------------------------
// When the page opens: load the products from the database, then show them
// ------------------------------------------------------------
function loadProducts() {
    // GET request to the route app.get("/products") in server.js
    fetch("/products")
        // Read the answer of the server as JSON (a list of products)
        .then(response => response.json())
        .then(data => {
            allProducts = data;   // save the products in the list at the top
            showProducts();
        })
        // If the server is not running or something fails, show a message
        .catch(error => {
            console.log(error);
            document.getElementById("planList").innerHTML =
                "<p class='error'>Unable to load products. Please try again.</p>";
        });
}

// Run the function as soon as the page opens
loadProducts();
