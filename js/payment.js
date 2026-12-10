// Payment page: live card preview, validation, and saving the order.
document.addEventListener('DOMContentLoaded', () => {
    if (!MOS.requireLogin()) return;

    const customer = MOS.currentCustomer();
    const cart = MOS.getCart();

    if (cart.length === 0) {
        MOS.flash('Your cart is empty. Add something first.', 'info');
        window.location.replace('menu.html');
        return;
    }

    const totals = MOS.cartTotals(cart);

    // ---------- Summary ----------

    document.getElementById('sub-total').textContent = MOS.money(totals.subTotal);
    document.getElementById('discount').textContent = MOS.money(totals.discount);
    document.getElementById('total-price').textContent = MOS.money(totals.total);
    document.getElementById('pay-total').textContent = MOS.money(totals.total);

    document.getElementById('summary-items').innerHTML = cart.map((item) => `
        <div class="line-item py-2">
            <div class="line-thumb" style="width:48px;height:48px;border-radius:12px;"><img src="${item.image}" alt=""></div>
            <div class="line-info">
                <div class="line-name small mb-0">${MOS.escapeHtml(item.name)}</div>
                <div class="line-meta">Qty ${item.quantity}</div>
            </div>
            <span class="line-total small">LKR ${MOS.money(MOS.finalPrice(item) * item.quantity)}</span>
        </div>`).join('');

    // ---------- Inputs and live preview ----------

    const form = document.getElementById('payment-form');
    const nameInput = document.getElementById('cardName');
    const numberInput = document.getElementById('cardNumber');
    const expiryInput = document.getElementById('expiryDate');
    const cvcInput = document.getElementById('cvc');
    const cardIcon = document.getElementById('card-icon');
    const previewBrand = document.getElementById('preview-brand');
    const numberFeedback = document.getElementById('cardNumber-feedback');
    const expiryFeedback = document.getElementById('expiry-feedback');

    const placeholderNumber = '•••• •••• •••• ••••';

    nameInput.value = `${customer.firstName || ''} ${customer.lastName || ''}`.trim();

    const syncPreview = () => {
        document.getElementById('preview-name').textContent = nameInput.value.trim() || 'Your name';
        document.getElementById('preview-number').textContent = numberInput.value || placeholderNumber;
        document.getElementById('preview-expiry').textContent = expiryInput.value || 'MM/YY';

        const type = Cards.detectType(numberInput.value);
        cardIcon.src = Cards.icon(type);
        previewBrand.src = Cards.icon(type);
        previewBrand.classList.toggle('d-none', type === 'default');
    };

    nameInput.addEventListener('input', syncPreview);

    numberInput.addEventListener('input', () => {
        numberInput.value = Cards.format(numberInput.value);
        setValid(numberInput, numberFeedback, true);
        syncPreview();
    });

    expiryInput.addEventListener('input', () => {
        expiryInput.value = Cards.formatExpiry(expiryInput.value);
        setValid(expiryInput, expiryFeedback, true);
        syncPreview();
    });

    expiryInput.addEventListener('blur', () => {
        if (!expiryInput.value) return;
        const error = Cards.expiryError(expiryInput.value);
        expiryFeedback.textContent = error;
        setValid(expiryInput, expiryFeedback, !error);
    });

    cvcInput.addEventListener('input', () => {
        cvcInput.value = Cards.digits(cvcInput.value).slice(0, 4);
        setValid(cvcInput, null, true);
    });

    nameInput.addEventListener('input', () => setValid(nameInput, null, true));

    function setValid(input, feedback, valid) {
        input.classList.toggle('is-invalid', !valid);
        if (feedback) feedback.classList.toggle('d-block', !valid);
    }

    syncPreview();

    // ---------- Submit ----------

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const expiryError = Cards.expiryError(expiryInput.value);
        expiryFeedback.textContent = expiryError || 'Enter a valid expiry date.';

        const checks = [
            [nameInput, null, nameInput.value.trim().length > 0],
            [numberInput, numberFeedback, Cards.isValidNumber(numberInput.value)],
            [expiryInput, expiryFeedback, !expiryError],
            [cvcInput, null, /^\d{3,4}$/.test(cvcInput.value)]
        ];

        checks.forEach(([input, feedback, ok]) => setValid(input, feedback, ok));
        const firstInvalid = checks.find(([, , ok]) => !ok);
        if (firstInvalid) {
            firstInvalid[0].focus();
            return;
        }

        if (document.getElementById('saveCardDetails').checked) {
            const cards = MOS.read('cards', []);
            const last4 = Cards.digits(numberInput.value).slice(-4);
            const alreadySaved = cards.some((c) => c.customerId === customer.id && Cards.last4(c) === last4);
            if (!alreadySaved) {
                // Only what's needed to show the card later: never the full number or the CVC.
                cards.push({
                    id: Date.now(),
                    customerId: customer.id,
                    cardName: nameInput.value.trim(),
                    last4,
                    type: Cards.detectType(numberInput.value),
                    expiryDate: expiryInput.value
                });
                MOS.write('cards', cards);
            }
        }

        const orders = MOS.read('orders', []);
        const order = {
            id: 'ORD-' + Date.now().toString().slice(-6),
            customerId: customer.id,
            date: new Date().toISOString(),
            items: cart.map(({ code, name, price, discount, quantity, image }) => ({ code, name, price, discount, quantity, image })),
            subTotal: totals.subTotal,
            discount: totals.discount,
            total: totals.total
        };
        orders.push(order);
        MOS.write('orders', orders);
        MOS.saveCart([]);

        document.getElementById('success-order-id').textContent = order.id;
        document.getElementById('success-total').textContent = MOS.money(order.total);
        document.getElementById('pay-button').disabled = true;
        new bootstrap.Modal(document.getElementById('successModal')).show();
    });
});
