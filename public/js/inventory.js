// inventory.js
// Shows the logged-in user's stock (from the database), with search, a
// category filter, low stock status, and a form to add new products.

let items = [];   // the user's products, loaded from GET /api/inventory

// Same rule as CA1: 0 = Out of Stock, at or below minimum = Low Stock
function statusLabel(item) {
    if (item.quantity === 0) return '<span class="status out-of-stock">Out of Stock</span>';
    if (item.quantity <= item.min_level) return '<span class="status low-stock">Low Stock</span>';
    return '<span class="status in-stock">In Stock</span>';
}

function renderInventory() {
    const search = document.getElementById('search').value.trim().toLowerCase();
    const category = document.getElementById('categoryFilter').value;

    const shown = items.filter(function (item) {
        const text = (item.name + ' ' + item.sku + ' ' + item.category).toLowerCase();
        return text.includes(search) && (category === '' || item.category === category);
    });

    const body = document.getElementById('inventoryBody');
    if (shown.length === 0) {
        body.innerHTML = '<tr><td colspan="6">No products found.</td></tr>';
    } else {
        body.innerHTML = shown.map(function (item) {
            return '<tr><td>' + esc(item.name) + '</td><td>' + esc(item.sku) + '</td><td>' + esc(item.category) +
                '</td><td>' + item.quantity + '</td><td>' + item.min_level + '</td><td>' + statusLabel(item) + '</td></tr>';
        }).join('');
    }

    // Summary boxes at the top
    let units = 0;
    let low = 0;
    items.forEach(function (item) {
        units = units + item.quantity;
        if (item.quantity <= item.min_level) low = low + 1;
    });
    document.getElementById('statProducts').textContent = items.length;
    document.getElementById('statUnits').textContent = units;
    document.getElementById('statLow').textContent = low;
}

// Fill the category drop-down with the categories the user actually has
function fillCategories() {
    const select = document.getElementById('categoryFilter');
    const chosen = select.value;
    const categories = [...new Set(items.map(function (item) { return item.category; }))].sort();

    select.innerHTML = '<option value="">All categories</option>' +
        categories.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('');
    select.value = chosen;
}

async function loadInventory() {
    const response = await fetch('/api/inventory');
    items = await response.json();
    fillCategories();
    renderInventory();
}

// Add product form
document.getElementById('productForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    const error = document.getElementById('productError');
    const success = document.getElementById('productSuccess');
    error.textContent = '';
    success.textContent = '';

    const product = {
        name: document.getElementById('itemName').value.trim(),
        sku: document.getElementById('itemSku').value.trim(),
        category: document.getElementById('itemCategory').value.trim(),
        quantity: document.getElementById('itemQuantity').value,
        minLevel: document.getElementById('itemMin').value
    };

    // Basic validation before sending
    if (!product.name || !product.sku || !product.category) {
        error.textContent = 'Please fill in product name, SKU and category.';
        return;
    }
    if (product.quantity === '' || Number(product.quantity) < 0 || product.minLevel === '' || Number(product.minLevel) < 0) {
        error.textContent = 'Quantity and minimum level must be 0 or more.';
        return;
    }

    const result = await sendJSON('/api/inventory', 'POST', product);   // INSERT in the database
    if (result.ok) {
        success.textContent = product.name + ' was added to your inventory.';
        event.target.reset();
        loadInventory();
    } else {
        error.textContent = result.data.error;
    }
});

document.getElementById('search').addEventListener('input', renderInventory);
document.getElementById('categoryFilter').addEventListener('change', renderInventory);

// Start: show the workspace only to logged-in users
currentUser.then(function (user) {
    if (user) {
        document.getElementById('workspace').classList.remove('hidden');
        loadInventory();
    } else {
        document.getElementById('loginNotice').classList.remove('hidden');
    }
});
