// basket.js
// Shows the products in the basket, lets the user change quantities or
// remove products, and calculates the total price.

let allProducts = [];   // product details from the database (name, price, image)

// Join the basket (id + quantity) with the product details
function basketLines() {
    return getBasket().map(function (item) {
        const product = allProducts.find(function (p) { return p.id === item.id; });
        return product ? { product: product, quantity: item.quantity } : null;
    }).filter(Boolean);
}

function renderBasket() {
    const area = document.getElementById('basketArea');
    const lines = basketLines();

    if (lines.length === 0) {
        area.innerHTML = '<p>Your basket is empty.</p>' +
            '<a class="buttonindex" href="shop.html">Browse plans &amp; services</a>';
        return;
    }

    let total = 0;
    let rows = '';

    lines.forEach(function (line) {
        const subtotal = line.product.price * line.quantity;
        total = total + subtotal;

        rows += '<tr>' +
            '<td class="basket-product"><img src="' + esc(line.product.image) + '" alt="">' + esc(line.product.name) + '</td>' +
            '<td>' + formatPrice(line.product.price) + '</td>' +
            '<td><div class="qty">' +
            '<button type="button" data-action="minus" data-id="' + line.product.id + '" aria-label="One less">−</button>' +
            '<span>' + line.quantity + '</span>' +
            '<button type="button" data-action="plus" data-id="' + line.product.id + '" aria-label="One more">+</button>' +
            '</div></td>' +
            '<td>' + formatPrice(subtotal) + '</td>' +
            '<td><button type="button" class="remove-button" data-action="remove" data-id="' + line.product.id + '">Remove</button></td>' +
            '</tr>';
    });

    area.innerHTML =
        '<div class="table-scroll"><table>' +
        '<tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th>Remove</th></tr>' +
        rows +
        '</table></div>' +
        '<p class="basket-total">Total: <strong>' + formatPrice(total) + '</strong></p>' +
        '<div class="basket-actions">' +
        '<a class="button secondary-button" href="shop.html">Continue shopping</a>' +
        '<a class="button" href="checkout.html">Go to checkout</a>' +
        '</div>';
}

// Buttons inside the basket table
document.getElementById('basketArea').addEventListener('click', function (event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;

    const id = Number(button.dataset.id);
    if (button.dataset.action === 'plus') changeQuantity(id, 1);
    if (button.dataset.action === 'minus') changeQuantity(id, -1);
    if (button.dataset.action === 'remove') removeFromBasket(id);

    renderBasket();
});

async function loadBasket() {
    try {
        const response = await fetch('/api/products');
        allProducts = await response.json();
        renderBasket();
    } catch (error) {
        document.getElementById('basketArea').innerHTML =
            '<p class="error">The basket could not be loaded. Is the server running?</p>';
    }
}

loadBasket();
