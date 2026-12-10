// Profile page: details, saved cards, order history and reviews.
document.addEventListener('DOMContentLoaded', () => {
    if (!MOS.requireLogin()) return;

    let loggedInCustomer = MOS.currentCustomer();
    const editModal = new bootstrap.Modal(document.getElementById('editModal'));
    const cardModal = new bootstrap.Modal(document.getElementById('cardModal'));

    const customerOrders = () => MOS.read('orders', [])
        .filter((order) => order.customerId === loggedInCustomer.id && Array.isArray(order.items))
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    // ---------- Details ----------

    function displayCustomerDetails() {
        const c = loggedInCustomer;
        const show = (id, value) => {
            const el = document.getElementById(id);
            el.textContent = value || '—';
            el.classList.toggle('text-muted-2', !value);
        };

        show('firstName', c.firstName);
        show('lastName', c.lastName);
        show('email', c.email);
        show('dob', c.dob ? new Date(c.dob).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '');
        show('city', c.city);
        show('street', c.street);
        show('postalCode', c.postalCode);

        document.getElementById('profile-name').textContent = `${c.firstName} ${c.lastName}`;
        document.getElementById('profile-email').textContent = c.email;
        document.getElementById('profile-id').textContent = c.id || '';
        document.querySelectorAll('[data-user-initials]').forEach((el) => { el.textContent = MOS.initials(c); });
        document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = c.firstName; });
    }

    document.getElementById('editDetailsBtn').addEventListener('click', () => {
        ['firstName', 'lastName', 'city', 'street', 'postalCode'].forEach((field) => {
            document.getElementById(`edit-${field}`).value = loggedInCustomer[field] || '';
        });
        editModal.show();
    });

    document.getElementById('editForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const form = e.target;
        const first = document.getElementById('edit-firstName');
        const last = document.getElementById('edit-lastName');
        [first, last].forEach((input) => input.classList.toggle('is-invalid', !input.value.trim()));
        if (!first.value.trim() || !last.value.trim()) return;

        ['firstName', 'lastName', 'city', 'street', 'postalCode'].forEach((field) => {
            loggedInCustomer[field] = document.getElementById(`edit-${field}`).value.trim();
        });

        const customers = MOS.read('customers', []);
        const index = customers.findIndex((cust) => cust.id === loggedInCustomer.id);
        if (index !== -1) customers[index] = loggedInCustomer;
        MOS.write('customers', customers);
        MOS.write('currentCustomer', loggedInCustomer);

        displayCustomerDetails();
        editModal.hide();
        form.querySelectorAll('.is-invalid').forEach((el) => el.classList.remove('is-invalid'));
        MOS.toast('Your details were updated');
    });

    // ---------- Cards ----------

    function displayCardDetails() {
        const section = document.getElementById('card-details-section');
        const cards = MOS.read('cards', []).filter((card) => card.customerId === loggedInCustomer.id);

        if (cards.length === 0) {
            section.innerHTML = '<div class="col-12"><p class="text-muted-2 mb-0">No saved cards yet. Tick "Save this card" at checkout, or add one here.</p></div>';
            return;
        }

        section.innerHTML = cards.map((card) => {
            const type = card.type || Cards.detectType(card.cardNumber);
            return `
                <div class="col-sm-6">
                    <div class="saved-card">
                        <button type="button" class="remove-card" data-remove-card="${card.id}" aria-label="Remove card">
                            <i class="bi bi-x-lg"></i>
                        </button>
                        ${type !== 'default' ? `<img src="${Cards.icon(type)}" alt="${type}">` : '<i class="bi bi-credit-card-2-front fs-4"></i>'}
                        <div class="num">•••• ${MOS.escapeHtml(Cards.last4(card))}</div>
                        <div class="meta">
                            <span class="text-truncate me-2">${MOS.escapeHtml(card.cardName)}</span>
                            <span>${MOS.escapeHtml(card.expiryDate)}</span>
                        </div>
                    </div>
                </div>`;
        }).join('');
    }

    document.getElementById('card-details-section').addEventListener('click', (e) => {
        const button = e.target.closest('[data-remove-card]');
        if (!button) return;
        if (!confirm('Remove this card?')) return;
        const id = button.dataset.removeCard;
        const cards = MOS.read('cards', []).filter((card) => !(String(card.id) === id && card.customerId === loggedInCustomer.id));
        MOS.write('cards', cards);
        displayCardDetails();
        MOS.toast('Card removed', 'info');
    });

    const newNumber = document.getElementById('new-cardNumber');
    const newExpiry = document.getElementById('new-expiryDate');
    newNumber.addEventListener('input', () => { newNumber.value = Cards.format(newNumber.value); });
    newExpiry.addEventListener('input', () => { newExpiry.value = Cards.formatExpiry(newExpiry.value); });

    document.getElementById('addCardDetailsBtn').addEventListener('click', () => {
        document.getElementById('cardForm').reset();
        document.querySelectorAll('#cardForm .is-invalid').forEach((el) => el.classList.remove('is-invalid'));
        document.getElementById('new-cardName').value = `${loggedInCustomer.firstName} ${loggedInCustomer.lastName}`;
        cardModal.show();
    });

    document.getElementById('cardForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('new-cardName');
        const checks = [
            [name, name.value.trim().length > 0],
            [newNumber, Cards.isValidNumber(newNumber.value)],
            [newExpiry, !Cards.expiryError(newExpiry.value)]
        ];
        checks.forEach(([input, ok]) => input.classList.toggle('is-invalid', !ok));
        if (checks.some(([, ok]) => !ok)) return;

        const cards = MOS.read('cards', []);
        cards.push({
            id: Date.now(),
            customerId: loggedInCustomer.id,
            cardName: name.value.trim(),
            last4: Cards.digits(newNumber.value).slice(-4),
            type: Cards.detectType(newNumber.value),
            expiryDate: newExpiry.value
        });
        MOS.write('cards', cards);
        displayCardDetails();
        cardModal.hide();
        MOS.toast('Card saved');
    });

    // ---------- Orders ----------

    function displayBoughtItems() {
        const orders = customerOrders();
        const container = document.getElementById('bought-items');
        const spent = orders.reduce((sum, order) => sum + order.total, 0);

        document.getElementById('stat-orders').textContent = orders.length;
        document.getElementById('stat-spent').textContent = spent.toLocaleString('en-LK', { maximumFractionDigits: 0 });

        if (orders.length === 0) {
            container.innerHTML = `
                <div class="empty-state py-4">
                    <div class="empty-icon"><i class="bi bi-receipt"></i></div>
                    <h3>No orders yet</h3>
                    <p>Once you place an order it will show up here.</p>
                    <a href="menu.html" class="btn btn-brand">Browse the menu</a>
                </div>`;
            return;
        }

        container.innerHTML = orders.map((order) => {
            const date = new Date(order.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
            return `
                <div class="order-entry">
                    <div class="order-head">
                        <div>
                            <div class="fw-semibold">${MOS.escapeHtml(order.id)}</div>
                            <div class="small text-muted-2">${date}</div>
                        </div>
                        <div class="text-end">
                            <div class="line-total">LKR ${MOS.money(order.total)}</div>
                            <span class="pill pill-success"><i class="bi bi-check2"></i> Paid</span>
                        </div>
                    </div>
                    <div class="order-items">
                        ${order.items.map((item) => `<span class="pill">${item.quantity}× ${MOS.escapeHtml(item.name)}</span>`).join('')}
                    </div>
                </div>`;
        }).join('');
    }

    // ---------- Reviews ----------

    function displayReviewItems() {
        const select = document.getElementById('itemSelect');
        const items = new Map();
        customerOrders().forEach((order) => order.items.forEach((item) => items.set(item.code, item.name)));

        const disabled = items.size === 0;
        select.innerHTML = disabled
            ? '<option value="">Order something first to leave a review</option>'
            : [...items].map(([code, name]) => `<option value="${code}">${MOS.escapeHtml(name)}</option>`).join('');

        ['itemSelect', 'reviewText', 'review-submit'].forEach((id) => { document.getElementById(id).disabled = disabled; });
    }

    document.getElementById('reviewForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const text = document.getElementById('reviewText');
        const ok = text.value.trim().length > 0;
        text.classList.toggle('is-invalid', !ok);
        if (!ok) return;

        const reviews = MOS.read('reviews', []);
        reviews.push({
            customerId: loggedInCustomer.id,
            itemId: document.getElementById('itemSelect').value,
            review: text.value.trim(),
            date: new Date().toISOString()
        });
        MOS.write('reviews', reviews);

        e.target.reset();
        MOS.toast('Thanks! Your review was submitted.');
    });

    displayCustomerDetails();
    displayCardDetails();
    displayBoughtItems();
    displayReviewItems();
});
