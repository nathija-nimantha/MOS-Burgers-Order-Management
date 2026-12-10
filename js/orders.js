// Cart page: review items, change quantities, go to payment.
document.addEventListener('DOMContentLoaded', function () {
    const cartItemsContainer = document.getElementById('cart-items');
    const layout = document.getElementById('cart-layout');
    const emptyState = document.getElementById('cart-empty');
    const countLabel = document.getElementById('cart-count-label');

    let cart = MOS.getCart();

    function displayCartItems() {
        const totals = MOS.cartTotals(cart);
        const isEmpty = cart.length === 0;

        layout.classList.toggle('d-none', isEmpty);
        emptyState.classList.toggle('d-none', !isEmpty);
        countLabel.textContent = `(${totals.count})`;

        document.getElementById('sub-total').textContent = MOS.money(totals.subTotal);
        document.getElementById('discount-amount').textContent = MOS.money(totals.discount);
        document.getElementById('total-price').textContent = MOS.money(totals.total);

        cartItemsContainer.innerHTML = cart.map((item) => `
            <div class="line-item">
                <div class="line-thumb lg"><img src="${item.image}" alt=""></div>
                <div class="line-info">
                    <div class="line-name">${MOS.escapeHtml(item.name)}</div>
                    <div class="line-meta mb-2">
                        LKR ${MOS.money(MOS.finalPrice(item))} each
                        ${item.discount ? `<span class="pill pill-success ms-1">-${item.discount}%</span>` : ''}
                    </div>
                    <div class="qty">
                        <button type="button" data-action="dec" data-code="${item.code}" aria-label="Remove one"><i class="bi bi-dash"></i></button>
                        <span>${item.quantity}</span>
                        <button type="button" data-action="inc" data-code="${item.code}" aria-label="Add one"><i class="bi bi-plus"></i></button>
                    </div>
                </div>
                <div class="text-end d-flex flex-column align-items-end gap-2">
                    <span class="line-total">LKR ${MOS.money(MOS.finalPrice(item) * item.quantity)}</span>
                    <button type="button" class="btn-link-muted small" data-action="remove" data-code="${item.code}">
                        <i class="bi bi-trash3"></i> Remove
                    </button>
                </div>
            </div>`).join('');
    }

    function save() {
        MOS.saveCart(cart);
        displayCartItems();
    }

    cartItemsContainer.addEventListener('click', (e) => {
        const button = e.target.closest('[data-action]');
        if (!button) return;
        const item = cart.find((c) => c.code === button.dataset.code);
        if (!item) return;

        switch (button.dataset.action) {
            case 'inc':
                item.quantity += 1;
                break;
            case 'dec':
                if (item.quantity > 1) {
                    item.quantity -= 1;
                } else {
                    cart = cart.filter((c) => c !== item);
                }
                break;
            case 'remove':
                cart = cart.filter((c) => c !== item);
                MOS.toast(`${item.name} removed`, 'info');
                break;
        }
        save();
    });

    document.getElementById('clear-cart').addEventListener('click', () => {
        cart = [];
        save();
        MOS.toast('Cart cleared', 'info');
    });

    document.getElementById('checkout-btn').addEventListener('click', () => {
        if (cart.length === 0) return;
        if (!MOS.currentCustomer()) {
            sessionStorage.setItem('returnTo', 'payments.html');
            MOS.flash('Log in to finish your order. Your cart is saved.', 'info');
            window.location.href = 'login.html';
            return;
        }
        window.location.href = 'payments.html';
    });

    displayCartItems();
});
