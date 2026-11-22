// movements.js
// Records stock in / stock out for the logged-in user and shows the history.
// The server updates the product quantity at the same time.

let products = [];

async function loadProducts() {
    const response = await fetch('/api/inventory');
    products = await response.json();

    const select = document.getElementById('movementItem');
    const chosen = select.value;
    select.innerHTML = '<option value="">Choose a product</option>' +
        products.map(function (p) {
            return '<option value="' + p.id + '">' + esc(p.name) + ' (' + p.quantity + ' in stock)</option>';
        }).join('');
    select.value = chosen;
}

async function loadMovements() {
    const response = await fetch('/api/movements');
    const movements = await response.json();
    const body = document.getElementById('movementBody');

    if (movements.length === 0) {
        body.innerHTML = '<tr><td colspan="6">No movements recorded yet. Use the form above.</td></tr>';
        return;
    }

    body.innerHTML = movements.map(function (m) {
        const label = m.type === 'in'
            ? '<span class="movement-in">In</span>'
            : '<span class="movement-out">Out</span>';
        // Show the date as DD/MM/YYYY like in CA1
        const date = m.date.split('-').reverse().join('/');
        return '<tr><td>' + date + '</td><td>' + esc(m.item_name) + '</td><td>' + esc(m.sku) + '</td><td>' +
            m.quantity + '</td><td>' + esc(m.note || '') + '</td><td class="movement-cell">' + label + '</td></tr>';
    }).join('');
}

document.getElementById('movementForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    const error = document.getElementById('movementError');
    const success = document.getElementById('movementSuccess');
    error.textContent = '';
    success.textContent = '';

    const itemId = document.getElementById('movementItem').value;
    const type = document.getElementById('movementType').value;
    const quantity = Number(document.getElementById('movementQuantity').value);
    const note = document.getElementById('movementNote').value.trim();

    if (itemId === '') {
        error.textContent = 'Please choose a product.';
        return;
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
        error.textContent = 'Quantity must be a whole number of at least 1.';
        return;
    }

    // You cannot take out more than you have
    const product = products.find(function (p) { return p.id === Number(itemId); });
    if (type === 'out' && quantity > product.quantity) {
        error.textContent = 'Only ' + product.quantity + ' in stock. You cannot remove ' + quantity + '.';
        return;
    }

    const result = await sendJSON('/api/movements', 'POST',
        { itemId: itemId, type: type, quantity: quantity, note: note });

    if (result.ok) {
        success.textContent = 'Movement saved. ' + product.name + ' now has ' + result.data.newQuantity + ' in stock.';
        event.target.reset();
        loadProducts();
        loadMovements();
    } else {
        error.textContent = result.data.error;
    }
});

currentUser.then(function (user) {
    if (user) {
        document.getElementById('workspace').classList.remove('hidden');
        loadProducts();
        loadMovements();
    } else {
        document.getElementById('loginNotice').classList.remove('hidden');
    }
});
