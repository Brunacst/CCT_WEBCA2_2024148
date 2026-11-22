// common.js
// Code shared by every page: the shopping basket, the login links in the
// navigation bar and a few small helper functions.

// ------------------------------------------------------------
// 1. Helpers
// ------------------------------------------------------------

// Show a price as euros, e.g. 19 -> "€19.00"
function formatPrice(value) {
    return '€' + Number(value).toFixed(2);
}

// Escape text before putting it inside HTML, so typed text can never become HTML tags
function esc(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
}

const SERVER_MESSAGE = 'Cannot reach the server. Run "npm start" and open http://localhost:3000';

// Send JSON to the server and return { ok, data }
async function sendJSON(url, method, body) {
    try {
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        const data = await response.json();
        return { ok: response.ok, data: data };
    } catch (error) {
        // The page was opened without the Node.js server (e.g. double-clicking the HTML file)
        return { ok: false, data: { error: SERVER_MESSAGE } };
    }
}

// Warning bar at the top of the page when the server is not running
function showServerWarning() {
    const bar = document.createElement('p');
    bar.className = 'server-warning';
    bar.textContent = SERVER_MESSAGE;
    document.body.prepend(bar);
}

// ------------------------------------------------------------
// 2. Shopping basket
// The basket is kept in the browser (localStorage) as a list of
// { id, quantity }. Names and prices always come from the database.
// ------------------------------------------------------------
const BASKET_KEY = 'shelfkeeper-basket';

function getBasket() {
    try {
        return JSON.parse(localStorage.getItem(BASKET_KEY)) || [];
    } catch (error) {
        return [];
    }
}

function saveBasket(basket) {
    localStorage.setItem(BASKET_KEY, JSON.stringify(basket));
    updateBasketCount();
}

function addToBasket(productId) {
    const basket = getBasket();
    const line = basket.find(function (item) { return item.id === productId; });

    if (line) {
        line.quantity = line.quantity + 1;     // already in the basket: add one more
    } else {
        basket.push({ id: productId, quantity: 1 });
    }
    saveBasket(basket);
}

// change = +1 or -1. If the quantity reaches 0 the product is removed.
function changeQuantity(productId, change) {
    let basket = getBasket();
    const line = basket.find(function (item) { return item.id === productId; });
    if (!line) return;

    line.quantity = line.quantity + change;
    if (line.quantity <= 0) {
        basket = basket.filter(function (item) { return item.id !== productId; });
    }
    saveBasket(basket);
}

function removeFromBasket(productId) {
    const basket = getBasket().filter(function (item) { return item.id !== productId; });
    saveBasket(basket);
}

function clearBasket() {
    saveBasket([]);
}

// Number shown next to "Basket" in the menu
function updateBasketCount() {
    const counter = document.getElementById('basketCount');
    if (!counter) return;

    let total = 0;
    getBasket().forEach(function (item) { total = total + item.quantity; });
    counter.textContent = total;
}

// ------------------------------------------------------------
// 3. Logged-in user and the navigation bar
// ------------------------------------------------------------

// Ask the server who is logged in. Other pages can use:  const user = await currentUser;
const currentUser = fetch('/api/me')
    .then(function (response) { return response.json(); })
    .then(function (data) { return data.user; })
    .catch(function () {
        showServerWarning();
        return null;
    });

async function setupAccountLinks() {
    const area = document.getElementById('accountLinks');
    if (!area) return;

    const user = await currentUser;

    if (user) {
        area.innerHTML = '<span class="nav-user">Hi, ' + esc(user.name.split(' ')[0]) + '</span>' +
            '<a href="#" id="logoutLink">Logout</a>';

        document.getElementById('logoutLink').addEventListener('click', async function (event) {
            event.preventDefault();
            await fetch('/api/logout', { method: 'POST' });
            window.location.href = 'index.html';
        });
    } else {
        area.innerHTML = '<a href="login.html">Login</a><a href="register.html">Register</a>';
    }
}

updateBasketCount();
setupAccountLinks();
