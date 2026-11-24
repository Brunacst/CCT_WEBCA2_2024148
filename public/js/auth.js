// auth.js
// Used by: register.html and login.html (the same file works for both pages)
// What it does:
//   1. Checks the form fields in the browser (basic form validation)
//   2. Shows an error under each wrong field + a pop-up (alert) with the first error
//   3. Sends the data to the server with fetch (POST /register or POST /login)
// Same structure as the "User Registration & Login" class.
// The server (server.js) checks the data again, because browser checks can be skipped.


// The first error message found. It is shown in the alert pop-up
// (as in the "Form validation using JavaScript" class).
let firstError = "";


// ------------------------------------------------------------
// Write an error message under a field (in the <span class="error">)
// id = the id of the <span>, message = the text to show ("" clears it)
// ------------------------------------------------------------
function showError(id, message) {
    document.getElementById(id).textContent = message;

    // Remember only the FIRST error, to show it in the pop-up
    if (message !== "" && firstError === "") {
        firstError = message;
    }
}


// ------------------------------------------------------------
// Check that the email has a basic valid format: text@text.text
// .test() returns true or false
// ------------------------------------------------------------
function checkEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}


// ------------------------------------------------------------
// After a successful login or registration:
// if the basket has products -> go to the checkout, otherwise -> go to the shop
// ------------------------------------------------------------
function goToNextPage() {
    if (getBasket().length > 0) {          // getBasket() is in common.js
        window.location.href = "checkout.html";
    } else {
        window.location.href = "shop.html";
    }
}


// ============================================================
// REGISTRATION FORM (register.html)
// ============================================================
const registerForm = document.getElementById("registerForm");

// This "if" is true only on register.html (on login.html the form does not exist)
if (registerForm) {
    registerForm.addEventListener("submit", async function (event) {
        // Stop the normal form submit (it would reload the page)
        event.preventDefault();

        // Read what the user typed. trim() removes spaces at the start and the end.
        let name = document.getElementById("name").value.trim();
        let email = document.getElementById("email").value.trim();
        let password = document.getElementById("password").value;
        let confirm = document.getElementById("confirmPassword").value;
        let valid = true;   // becomes false if any field is wrong

        // Clear the old messages before checking again
        firstError = "";
        showError("nameError", "");
        showError("emailError", "");
        showError("passwordError", "");
        showError("confirmError", "");
        showError("formMessage", "");

        // Name: required, letters and spaces only
        if (name === "") {
            showError("nameError", "Please enter your name.");
            valid = false;
        } else if (!/^[A-Za-zÀ-ÿ' -]+$/.test(name)) {
            showError("nameError", "Name must contain letters and spaces only.");
            valid = false;
        }

        // Email: required and with a valid format
        if (email === "") {
            showError("emailError", "Please enter your email.");
            valid = false;
        } else if (!checkEmail(email)) {
            showError("emailError", "Please enter a valid email address.");
            valid = false;
        }

        // Password: at least 8 characters
        if (password.length < 8) {
            showError("passwordError", "Password must have at least 8 characters.");
            valid = false;
        }

        // Confirm password: must be the same as the password
        if (confirm !== password) {
            showError("confirmError", "The passwords do not match.");
            valid = false;
        }

        // Something is wrong: show the pop-up at the top of the page and stop here
        if (!valid) {
            alert(firstError);
            return;
        }

        // Everything is OK: send the data to the server - POST /register
        try {
            let response = await fetch("/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },   // we are sending JSON
                body: JSON.stringify({ name: name, email: email, password: password })
            });
            let data = await response.json();   // the server's answer, e.g. { message: "..." }

            // response.ok is true when the server answers with status 200
            if (response.ok) {
                goToNextPage();
            } else {
                // e.g. status 409: "An account with this email already exists."
                showError("formMessage", data.message);
                alert(data.message);
            }
        } catch (error) {
            // fetch failed: the server is not running
            showError("formMessage", "Unable to connect to server");
        }
    });
}


// ============================================================
// LOGIN FORM (login.html)
// ============================================================
const loginForm = document.getElementById("loginForm");

// This "if" is true only on login.html
if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();

        let email = document.getElementById("email").value.trim();
        let password = document.getElementById("password").value;
        let valid = true;

        // Clear the old messages
        firstError = "";
        showError("emailError", "");
        showError("passwordError", "");
        showError("formMessage", "");

        if (!checkEmail(email)) {
            showError("emailError", "Please enter a valid email address.");
            valid = false;
        }
        if (password === "") {
            showError("passwordError", "Please enter your password.");
            valid = false;
        }

        // Something is wrong: pop-up + stop
        if (!valid) {
            alert(firstError);
            return;
        }

        // POST /login - the server compares the password with the hash saved in MySQL
        try {
            let response = await fetch("/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email, password: password })
            });
            let data = await response.json();

            if (response.ok) {
                goToNextPage();
            } else {
                // status 401: "Invalid email or password."
                showError("formMessage", data.message);
                alert(data.message);
            }
        } catch (error) {
            showError("formMessage", "Unable to connect to server");
        }
    });
}
