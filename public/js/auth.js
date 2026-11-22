// auth.js
// Validation and sending of the Register and Login forms.
// The same checks are done again on the server (server.js) for safety.

// Where to go after logging in, e.g. login.html?next=checkout.html
function nextPage() {
    const next = new URLSearchParams(window.location.search).get('next');
    // Only allow simple page names from this website
    return next && /^[a-z]+\.html$/.test(next) ? next : 'shop.html';
}

// Keep the ?next= value when the user switches between Login and Register
document.querySelectorAll('.keep-next').forEach(function (link) {
    const next = new URLSearchParams(window.location.search).get('next');
    if (next) link.href = link.getAttribute('href') + '?next=' + encodeURIComponent(next);
});

function showError(id, message) {
    document.getElementById(id).textContent = message;
}

function checkEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ------------------------------------------------------------
// Register form
// ------------------------------------------------------------
const registerForm = document.getElementById('registerForm');

if (registerForm) {
    registerForm.addEventListener('submit', async function (event) {
        event.preventDefault();

        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const confirm = document.getElementById('confirmPassword').value;
        let valid = true;

        // Clear old messages
        ['nameError', 'emailError', 'passwordError', 'confirmError', 'formMessage'].forEach(function (id) {
            showError(id, '');
        });

        if (name === '') {
            showError('nameError', 'Please enter your name.');
            valid = false;
        } else if (!/^[A-Za-zÀ-ÿ' -]+$/.test(name)) {
            showError('nameError', 'Name must contain letters and spaces only.');
            valid = false;
        }

        if (email === '') {
            showError('emailError', 'Please enter your email.');
            valid = false;
        } else if (!checkEmail(email)) {
            showError('emailError', 'Please enter a valid email address.');
            valid = false;
        }

        if (password.length < 8) {
            showError('passwordError', 'Password must have at least 8 characters.');
            valid = false;
        }

        if (confirm !== password) {
            showError('confirmError', 'The passwords do not match.');
            valid = false;
        }

        if (!valid) return;

        // Send the data to the server (POST /api/register)
        const result = await sendJSON('/api/register', 'POST', { name: name, email: email, password: password });

        if (result.ok) {
            window.location.href = nextPage();
        } else {
            showError('formMessage', result.data.error);
        }
    });
}

// ------------------------------------------------------------
// Login form
// ------------------------------------------------------------
const loginForm = document.getElementById('loginForm');

if (loginForm) {
    loginForm.addEventListener('submit', async function (event) {
        event.preventDefault();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        let valid = true;

        ['emailError', 'passwordError', 'formMessage'].forEach(function (id) { showError(id, ''); });

        if (!checkEmail(email)) {
            showError('emailError', 'Please enter a valid email address.');
            valid = false;
        }
        if (password === '') {
            showError('passwordError', 'Please enter your password.');
            valid = false;
        }
        if (!valid) return;

        // POST /api/login - the server compares the password with the saved hash
        const result = await sendJSON('/api/login', 'POST', { email: email, password: password });

        if (result.ok) {
            window.location.href = nextPage();
        } else {
            showError('formMessage', result.data.error);
        }
    });
}
