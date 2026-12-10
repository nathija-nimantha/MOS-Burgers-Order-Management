// Shared helpers used by every page: storage, cart maths, nav state, toasts.
(function () {
    const read = (key, fallback) => {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return value === null || value === undefined ? fallback : value;
        } catch (e) {
            return fallback;
        }
    };

    const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

    const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

    const money = (amount) => Number(amount || 0).toLocaleString('en-LK', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    const finalPrice = (item) => item.discount ? item.price * (1 - item.discount / 100) : item.price;

    const cartTotals = (cart) => {
        let subTotal = 0;
        let discount = 0;
        let count = 0;
        cart.forEach((item) => {
            const lineTotal = item.price * item.quantity;
            subTotal += lineTotal;
            discount += item.discount ? (lineTotal * item.discount) / 100 : 0;
            count += item.quantity;
        });
        return { subTotal, discount, total: subTotal - discount, count };
    };

    const getCart = () => read('cart', []);
    const saveCart = (cart) => {
        write('cart', cart);
        updateCartBadges(cart);
    };

    const currentCustomer = () => read('currentCustomer', null);

    const initials = (customer) => {
        if (!customer) return '';
        return ((customer.firstName || '').charAt(0) + (customer.lastName || '').charAt(0)) || '?';
    };

    // ---------- Toasts ----------

    const toastIcons = { success: 'bi-check-lg', error: 'bi-exclamation-lg', info: 'bi-info-lg' };

    const toast = (message, type = 'success') => {
        let stack = document.querySelector('.toast-stack');
        if (!stack) {
            stack = document.createElement('div');
            stack.className = 'toast-stack';
            stack.setAttribute('aria-live', 'polite');
            document.body.appendChild(stack);
        }
        const el = document.createElement('div');
        el.className = `app-toast is-${type}`;
        el.setAttribute('role', 'status');
        el.innerHTML = `<span class="toast-icon"><i class="bi ${toastIcons[type] || toastIcons.info}"></i></span><span></span>`;
        el.lastElementChild.textContent = message;
        stack.appendChild(el);
        // Keep at most three on screen.
        while (stack.children.length > 3) stack.firstElementChild.remove();
        setTimeout(() => {
            el.classList.add('is-leaving');
            el.addEventListener('animationend', () => el.remove(), { once: true });
        }, 3200);
    };

    // A toast that survives a page redirect.
    const flash = (message, type = 'success') => sessionStorage.setItem('flash', JSON.stringify({ message, type }));

    const showFlash = () => {
        const raw = sessionStorage.getItem('flash');
        if (!raw) return;
        sessionStorage.removeItem('flash');
        try {
            const { message, type } = JSON.parse(raw);
            toast(message, type);
        } catch (e) { /* ignore */ }
    };

    // ---------- Auth ----------

    const requireLogin = () => {
        if (currentCustomer()) return true;
        sessionStorage.setItem('returnTo', window.location.pathname.split('/').pop() || 'index.html');
        flash('Please log in to continue.', 'info');
        window.location.replace('login.html');
        return false;
    };

    const logout = () => {
        localStorage.removeItem('currentCustomer');
        flash('You have been logged out.', 'info');
        window.location.href = 'login.html';
    };

    // ---------- Nav ----------

    function updateCartBadges(cart = getCart()) {
        const { count } = cartTotals(cart);
        document.querySelectorAll('[data-cart-count]').forEach((el) => {
            el.textContent = count;
            el.dataset.count = count;
        });
    }

    const initNav = () => {
        const customer = currentCustomer();
        document.querySelectorAll('[data-auth="in"]').forEach((el) => el.classList.toggle('d-none', !customer));
        document.querySelectorAll('[data-auth="out"]').forEach((el) => el.classList.toggle('d-none', !!customer));

        if (customer) {
            document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = customer.firstName; });
            document.querySelectorAll('[data-user-initials]').forEach((el) => { el.textContent = initials(customer); });
        }

        document.querySelectorAll('[data-logout]').forEach((el) => el.addEventListener('click', (e) => {
            e.preventDefault();
            logout();
        }));

        // Mark the current page's nav link.
        const page = window.location.pathname.split('/').pop() || 'index.html';
        document.querySelectorAll('.site-nav .nav-link[href]').forEach((link) => {
            if (link.getAttribute('href') === page) {
                link.classList.add('active');
                link.setAttribute('aria-current', 'page');
            }
        });

        // Transparent nav on the home hero turns solid once you scroll.
        const nav = document.querySelector('.site-nav[data-transparent]');
        if (nav) {
            const sync = () => nav.classList.toggle('nav-transparent', window.scrollY < 40);
            sync();
            window.addEventListener('scroll', sync, { passive: true });
        }

        document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

        updateCartBadges();
    };

    window.MOS = {
        read, write, escapeHtml, money, finalPrice, cartTotals,
        getCart, saveCart, currentCustomer, initials,
        toast, flash, requireLogin, logout, updateCartBadges
    };

    document.addEventListener('DOMContentLoaded', () => {
        initNav();
        showFlash();
    });
})();
