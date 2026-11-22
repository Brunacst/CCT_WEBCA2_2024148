// checkout.js
// Shows the order summary and sends the order to the server.
// The user must be logged in. No real payment is taken.

const checkoutArea = document.getElementById('checkoutArea');

async function showCheckout() {
    const user = await currentUser;

    // Not logged in: ask the user to log in and come back here afterwards
    if (!user) {
        checkoutArea.innerHTML =
            '<p>Please log in or create an account to place your order.</p>' +
            '<a class="buttonindex" href="login.html?next=checkout.html">Log in</a> ' +
            '<a class="buttonindex secondary-link" href="register.html?next=checkout.html">Register</a>';
        return;
    }

    loadOrders();

    const response = await fetch('/api/products');
    const products = await response.json();

    const lines = getBasket().map(function (item) {
        const product = products.find(function (p) { return p.id === item.id; });
        return product ? { product: product, quantity: item.quantity } : null;
    }).filter(Boolean);

    if (lines.length === 0) {
        checkoutArea.innerHTML = '<p>Your basket is empty.</p>' +
            '<a class="buttonindex" href="shop.html">Browse plans &amp; services</a>';
        return;
    }

    let total = 0;
    let rows = '';
    lines.forEach(function (line) {
        const subtotal = line.product.price * line.quantity;
        total = total + subtotal;
        rows += '<tr><td>' + esc(line.product.name) + '</td><td>' + line.quantity + '</td><td>' +
            formatPrice(subtotal) + '</td></tr>';
    });

    checkoutArea.innerHTML =
        '<h2>Order summary</h2>' +
        '<p>Ordering as <strong>' + esc(user.name) + '</strong>.</p>' +
        '<div class="table-scroll"><table>' +
        '<tr><th>Product</th><th>Quantity</th><th>Subtotal</th></tr>' + rows +
        '</table></div>' +
        '<p class="basket-total">Total: <strong>' + formatPrice(total) + '</strong></p>' +
        '<div class="highlight">Demo checkout: no card details are needed and no payment is taken.</div>' +
        '<div class="basket-actions">' +
        '<a class="button secondary-button" href="basket.html">Back to basket</a>' +
        '<button class="button" id="placeOrder" type="button">Place order</button>' +
        '</div>' +
        '<p id="checkoutError" class="error"></p>';

    document.getElementById('placeOrder').addEventListener('click', placeOrder);
}

async function placeOrder() {
    const button = document.getElementById('placeOrder');
    button.disabled = true;                       // stop double clicks
    button.textContent = 'Placing order...';

    // Only ids and quantities are sent. The server looks up the prices in the database.
    const result = await sendJSON('/api/orders', 'POST', { items: getBasket() });

    if (result.ok) {
        clearBasket();
        checkoutArea.innerHTML =
            '<div class="confirmation">' +
            '<h2>Thank you! Your order has been placed.</h2>' +
            '<p>Order number <strong>#' + result.data.orderId + '</strong> - total paid ' +
            '<strong>' + formatPrice(result.data.total) + '</strong>.</p>' +
            '<p>Your ShelfKeeper workspace is ready. You can start adding your stock now.</p>' +
            '<a class="buttonindex" href="inventory.html">Go to my Inventory</a>' +
            '</div>';
        loadOrders();
    } else {
        document.getElementById('checkoutError').textContent = result.data.error;
        button.disabled = false;
        button.textContent = 'Place order';
    }
}

// Previous orders of this user (read from the orders table)
async function loadOrders() {
    const response = await fetch('/api/orders');
    if (!response.ok) return;
    const orders = await response.json();
    if (orders.length === 0) return;

    let rows = '';
    orders.forEach(function (order) {
        rows += '<tr><td>#' + order.id + '</td><td>' + esc(order.created_at.slice(0, 10)) + '</td><td>' +
            esc(order.items) + '</td><td>' + formatPrice(order.total) + '</td></tr>';
    });

    document.getElementById('ordersArea').innerHTML =
        '<div class="table-scroll"><table><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th></tr>' +
        rows + '</table></div>';
    document.getElementById('ordersSection').classList.remove('hidden');
}

showCheckout();
