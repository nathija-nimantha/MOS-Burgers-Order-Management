// Login and sign-up page.
const loginForm = document.getElementById('formLogin');
const signupForm = document.getElementById('formSignup');
const authSwitch = document.getElementById('auth-switch');

const copy = {
    login: { title: 'Welcome back', sub: 'Log in to start your order.' },
    signup: { title: 'Create your account', sub: 'It only takes a minute.' }
};

function showForm(which) {
    const isLogin = which === 'login';
    loginForm.classList.toggle('d-none', !isLogin);
    signupForm.classList.toggle('d-none', isLogin);
    authSwitch.dataset.active = which;
    document.getElementById('showLogin').classList.toggle('active', isLogin);
    document.getElementById('showSignup').classList.toggle('active', !isLogin);
    document.getElementById('showLogin').setAttribute('aria-selected', isLogin);
    document.getElementById('showSignup').setAttribute('aria-selected', !isLogin);
    document.getElementById('auth-title').textContent = copy[which].title;
    document.getElementById('auth-sub').textContent = copy[which].sub;
    hideError('login-error');
    hideError('signup-error');
    (isLogin ? loginForm : signupForm).querySelector('input').focus();
}

document.getElementById('showLogin').addEventListener('click', () => showForm('login'));
document.getElementById('showSignup').addEventListener('click', () => showForm('signup'));
document.querySelectorAll('[data-goto]').forEach((link) => link.addEventListener('click', (e) => {
    e.preventDefault();
    showForm(link.dataset.goto);
}));

if (window.location.hash === '#signup') showForm('signup');

document.querySelectorAll('[data-toggle-password]').forEach((button) => {
    button.addEventListener('click', () => {
        const input = document.getElementById(button.dataset.togglePassword);
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        button.innerHTML = `<i class="bi ${show ? 'bi-eye-slash' : 'bi-eye'}"></i>`;
        button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
});

function showError(id, message) {
    const box = document.getElementById(id);
    box.textContent = message;
    box.classList.remove('d-none');
}

function hideError(id) {
    document.getElementById(id).classList.add('d-none');
}

// Clear an input's error state as soon as the user edits it.
document.querySelectorAll('.auth-form input').forEach((input) => {
    input.addEventListener('input', () => input.classList.remove('is-invalid'));
});

function markInvalid(form) {
    let firstInvalid = null;
    form.querySelectorAll('input').forEach((input) => {
        const valid = input.checkValidity();
        input.classList.toggle('is-invalid', !valid);
        if (!valid && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) firstInvalid.focus();
    return !firstInvalid;
}

function generateCustomerId() {
    const customers = MOS.read('customers', []);
    const lastCustomer = customers[customers.length - 1];

    if (lastCustomer && typeof lastCustomer.id === 'string') {
        const lastIdNumber = parseInt(lastCustomer.id.slice(1), 10) || 0;
        return 'C' + (lastIdNumber + 1).toString().padStart(4, '0');
    }
    return 'C0001';
}

function ageFrom(dob) {
    const birth = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
}

signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    hideError('signup-error');

    const value = (id) => document.getElementById(id).value.trim();
    const confirmInput = document.getElementById('confirmPassword');
    confirmInput.setCustomValidity(
        document.getElementById('signupPassword').value === confirmInput.value ? '' : 'mismatch');

    if (!markInvalid(signupForm)) return;

    const dob = value('dob');
    if (new Date(dob) > new Date()) {
        document.getElementById('dob').classList.add('is-invalid');
        showError('signup-error', 'Date of birth cannot be in the future.');
        return;
    }

    const email = value('signupEmail').toLowerCase();
    const customers = MOS.read('customers', []);

    if (customers.some((cust) => (cust.email || '').toLowerCase() === email)) {
        document.getElementById('signupEmail').classList.add('is-invalid');
        showError('signup-error', 'This email is already registered. Try logging in instead.');
        return;
    }

    customers.push({
        id: generateCustomerId(),
        firstName: value('firstName'),
        lastName: value('lastName'),
        dob,
        age: ageFrom(dob),
        city: value('city'),
        street: value('street'),
        postalCode: value('postalCode'),
        email,
        password: document.getElementById('signupPassword').value
    });
    MOS.write('customers', customers);

    signupForm.reset();
    showForm('login');
    document.getElementById('loginEmail').value = email;
    document.getElementById('loginPassword').focus();
    MOS.toast('Account created! You can log in now.');
});

loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    hideError('login-error');
    if (!markInvalid(loginForm)) return;

    const email = document.getElementById('loginEmail').value.trim().toLowerCase();
    const password = document.getElementById('loginPassword').value;
    const customer = MOS.read('customers', [])
        .find((cust) => (cust.email || '').toLowerCase() === email && cust.password === password);

    if (!customer) {
        showError('login-error', 'Incorrect email or password.');
        return;
    }

    MOS.write('currentCustomer', customer);
    MOS.flash(`Welcome back, ${customer.firstName}!`);

    const returnTo = sessionStorage.getItem('returnTo');
    sessionStorage.removeItem('returnTo');
    window.location.href = returnTo || 'menu.html';
});
