// contact.js
// Used by: contact.html (Contact Us page, from CA1)
// What it does: checks the contact form fields (name, phone, email, query),
// shows an error under each wrong field, a pop-up (alert) with the first error,
// and a thank-you message when everything is correct.
// Note: this form only works in the browser. It does not send data to the server.

// Check if the name contains only letters and spaces
function checkName(name) {
    return /^[A-Za-zÀ-ÿ ]+$/.test(name.trim());
}
// Check if the phone number has 9 or 10 digits
function checkPhone(phone) {
    return /^\d{9,10}$/.test(phone.trim());
}
// Regex to check if the email has a valid basic format
function checkEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// Validate all form fields
function validateForm() {
    
    // Get the values entered by the user
    var name = document.getElementById("name").value;
    var phone = document.getElementById("phone").value;
    var email = document.getElementById("email").value;
    var query = document.getElementById("query").value;
    var valid = true;

    // Clear previous error messages (if I dont clean, the error messages will remain on the screen even after the user put the correct input)
    document.getElementById("nameError").textContent = ""; 
    document.getElementById("phoneError").textContent = ""; 
    document.getElementById("emailError").textContent = "";
    document.getElementById("queryError").textContent = "";
    document.getElementById("successMessage").textContent = "";

    // Validation of each field and display error messages if necessary
    if (name.trim() == "") {
        document.getElementById("nameError").textContent = "Please enter your name.";
        valid = false;
    } else if (!checkName(name)) {
        document.getElementById("nameError").textContent = "Name must contain letters and spaces only.";
        valid = false;
    }

    if (phone.trim() == "") {
        document.getElementById("phoneError").textContent = "Please enter your phone number.";
        valid = false;
    } else if (!checkPhone(phone)) {
        document.getElementById("phoneError").textContent = "Phone must contain 9 or 10 numbers only.";
        valid = false;
    }

    if (email.trim() == "") {
        document.getElementById("emailError").textContent = "Please enter your email.";
        valid = false;
    } else if (!checkEmail(email)) {
        document.getElementById("emailError").textContent = "Please enter a valid email address.";
        valid = false;
    }
    // Check if the query is empty
    if (query.trim() == "") {
        document.getElementById("queryError").textContent = "Please enter your query.";
        valid = false;
    }

    // Pop-up at the top of the page with the first problem found (as in the class Form Validation example)
    if (!valid) {
        // The ids of the 4 error messages, in the same order as the form
        var errorIds = ["nameError", "phoneError", "emailError", "queryError"];
        for (var i = 0; i < errorIds.length; i++) {
            var message = document.getElementById(errorIds[i]).textContent;
            // The first message that is not empty is shown in the pop-up
            if (message != "") {
                alert(message);
                break;   // stop the loop: only one pop-up
            }
        }
    }

    // true = all fields are correct, false = at least one field is wrong
    return valid;
}

// Handle the form submission (Like, when this form is submitted, execute this code)
document.getElementById("contactForm").addEventListener("submit", function(event) {
    event.preventDefault();

    // Show a success message if the form is valid
    if (validateForm()) {
        document.getElementById("successMessage").textContent =
            "Thank you! Your query has been submitted.";
        document.getElementById("contactForm").reset();   // clear all the fields
        alert("Thank you! Your query has been submitted.");   // pop-up confirmation
    }
});