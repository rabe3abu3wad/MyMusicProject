// Function to handle Registration
function handleRegister(event) {
    event.preventDefault(); // Stop form from submitting automatically

    // 1. Get values from the DOM
    const username = document.getElementById('username').value.trim();
    const firstName = document.getElementById('firstName').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const imageURL = document.getElementById('imageURL').value.trim() || 'assets/default-user.png';
    const errorMsg = document.getElementById('errorMsg');

    // Reset error message
    errorMsg.style.display = 'none';
    errorMsg.innerText = '';

    // 2. Validation Logic

    // A. Check if passwords match
    if (password !== confirmPassword) {
        showError("Passwords do not match!");
        return;
    }

    // B. Check password complexity
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/;
    if (!passwordRegex.test(password)) {
        showError("Password must be at least 6 chars, include a letter, a number, and a special character.");
        return;
    }

    // 3. SERVER REGISTRATION (Replaces LocalStorage)
    // We send the data to our Node.js server
    fetch('http://localhost:3000/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username: username,
            password: password,
            firstName: firstName, // Sending these too, even if server needs update to save them
            imageURL: imageURL
        })
    })
        .then(response => {
            if (response.ok) {
                // 4. Success & Redirect
                alert("Registration successful! Please login.");
                window.location.href = 'login.html';
            } else {
                // Server returned an error (e.g., "User already exists")
                return response.text().then(text => showError(text));
            }
        })
        .catch(error => {
            console.error('Error:', error);
            showError("Failed to connect to server.");
        });
}

// Helper function to show errors
function showError(message) {
    const errorMsg = document.getElementById('errorMsg');
    errorMsg.innerText = message;
    errorMsg.style.display = 'block';
}

// Attach event listener only if we are on the register page
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
}

// ==========================================
// LOGIN LOGIC
// ==========================================

function handleLogin(event) {
    event.preventDefault();

    const usernameInput = document.getElementById('username').value.trim();
    const passwordInput = document.getElementById('password').value;
    const errorMsg = document.getElementById('errorMsg');

    // Reset error
    errorMsg.style.display = 'none';

    // 1. SERVER LOGIN (Replaces LocalStorage)
    fetch('http://localhost:3000/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username: usernameInput,
            password: passwordInput
        })
    })
        .then(async response => {
            if (response.ok) {
                // 2. SUCCESS: Get user data from server
                const user = await response.json();

                // 3. Save to SessionStorage (so browser remembers we are logged in)
                sessionStorage.setItem('currentUser', JSON.stringify(user));

                // 4. Redirect to the Search Page (Home)
                window.location.href = 'search.html';
            } else {
                // 5. FAILURE: Show error
                const text = await response.text();
                errorMsg.innerText = text || "Invalid username or password";
                errorMsg.style.display = 'block';
            }
        })
        .catch(error => {
            console.error('Error:', error);
            errorMsg.innerText = "Failed to connect to server";
            errorMsg.style.display = 'block';
        });
}

// Attach event listener only if we are on the login page
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
}