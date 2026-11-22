// shop.js
// Loads the products from the server (which reads them from the database)
// and shows one card per product with an "Add to basket" button.

function productCard(product) {
    return '<div class="card product-card">' +
        '<img src="' + esc(product.image) + '" alt="' + esc(product.name) + '">' +
        '<h3>' + esc(product.name) + '</h3>' +
        '<p>' + esc(product.description) + '</p>' +
        '<p class="price">' + formatPrice(product.price) + ' <small>' + esc(product.price_note) + '</small></p>' +
        '<button class="button add-button" type="button" data-id="' + product.id + '">Add to basket</button>' +
        '</div>';
}

async function loadProducts() {
    const planList = document.getElementById('planList');
    const serviceList = document.getElementById('serviceList');

    try {
        const response = await fetch('/api/products');      // GET request to server.js
        const products = await response.json();

        const plans = products.filter(function (p) { return p.type === 'plan'; });
        const services = products.filter(function (p) { return p.type === 'service'; });

        planList.innerHTML = plans.map(productCard).join('');
        serviceList.innerHTML = services.map(productCard).join('');
    } catch (error) {
        planList.innerHTML = '<p class="error">Products could not be loaded. Is the server running?</p>';
    }
}

// One click listener for all "Add to basket" buttons (event delegation)
document.querySelector('main').addEventListener('click', function (event) {
    const button = event.target.closest('.add-button');
    if (!button) return;

    addToBasket(Number(button.dataset.id));

    // Short feedback for the user
    const name = button.parentElement.querySelector('h3').textContent;
    document.getElementById('shopMessage').innerHTML =
        esc(name) + ' was added to your basket. <a href="basket.html">View basket</a>';
    button.textContent = 'Added ✓';
    setTimeout(function () { button.textContent = 'Add to basket'; }, 1200);
});

loadProducts();
