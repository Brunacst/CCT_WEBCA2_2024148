// shop.js
// Used by: shop.html (Plans & Services page)
// What it does:
//   1. Asks the server for the products (the server reads them from the MySQL database)
//   2. Creates one card for each product (same "card" style as the Home page in CA1)
//   3. Adds the product to the basket when the "Add to basket" button is clicked


// ------------------------------------------------------------
// Called by the onclick of each "Add to basket" button
// productId = the id of the product in the database (e.g. 3)
// ------------------------------------------------------------
function addProduct(productId) {
    // addToBasket() is in common.js (it saves the product in localStorage)
    addToBasket(productId);

    // Show a short message so the user knows it worked
    document.getElementById("shopMessage").textContent = "Product added to your basket.";
}


// ------------------------------------------------------------
// Load the products and show them on the page
// ------------------------------------------------------------
function loadProducts() {
    // GET request to the route app.get("/products") in server.js
    fetch("/products")
        // Read the answer of the server as JSON (a list of products)
        .then(response => response.json())
        .then(data => {
            // Two empty texts: one for the plans and one for the services
            let plans = "";
            let services = "";

            // Go through every product that came from the database
            for (let i = 0; i < data.length; i++) {

                // Build the HTML of one card.
                // esc() (in common.js) protects the page against XSS (Lecture 11).
                // onclick="addProduct(3)" tells the button which product to add.
                let card =
                    "<div class='card product-card'>" +
                        "<img src='" + esc(data[i].image) + "' alt='" + esc(data[i].name) + "'>" +
                        "<h3>" + esc(data[i].name) + "</h3>" +
                        "<p>" + esc(data[i].description) + "</p>" +
                        "<p class='price'>" + formatPrice(data[i].price) + " <small>" + esc(data[i].price_note) + "</small></p>" +
                        "<button class='button' type='button' onclick='addProduct(" + data[i].id + ")'>Add to basket</button>" +
                    "</div>";

                // The "type" column in the database says if it is a plan or a service
                if (data[i].type === "plan") {
                    plans += card;      // add the card to the plans section
                } else {
                    services += card;   // add the card to the services section
                }
            }

            // Put the cards inside the two empty <div> of shop.html
            document.getElementById("planList").innerHTML = plans;
            document.getElementById("serviceList").innerHTML = services;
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
