// Menu page: category filters, search, food cards and the cart drawer.
document.addEventListener('DOMContentLoaded', function () {
    const menuContainer = document.getElementById('menu-items');
    const filtersContainer = document.getElementById('category-filters');
    const searchInput = document.getElementById('menu-search');
    const resultsInfo = document.getElementById('results-info');
    const emptyState = document.getElementById('menu-empty');
    const toolbar = document.getElementById('menu-toolbar');

    const cartFab = document.getElementById('cart-icon');
    const cartContent = document.getElementById('cart-content');
    const cartFooter = document.getElementById('cart-footer');
    const cartCount = document.getElementById('cart-count');
    const cartItemsLabel = document.getElementById('cart-items-label');
    const fabTotal = document.getElementById('fab-total');
    const subTotalElement = document.getElementById('sub-total');
    const discountElement = document.getElementById('discount');
    const totalElement = document.getElementById('total');

    const params = new URLSearchParams(window.location.search);
    const knownCategory = menuCategories.some((c) => c.key === params.get('category'));
    let activeCategory = knownCategory ? params.get('category') : 'all';
    let searchTerm = '';
    let cart = MOS.getCart();

    // ---------- Filters ----------

    function renderFilters() {
        filtersContainer.innerHTML = menuCategories.map((cat) => {
            const count = cat.key === 'all'
                ? menuItems.length
                : menuItems.filter((item) => item.category === cat.key).length;
            const active = cat.key === activeCategory;
            return `
                <button type="button" class="chip filter-btn ${active ? 'active' : ''}" data-category="${cat.key}"
                    role="tab" aria-selected="${active}">
                    <span aria-hidden="true">${cat.emoji}</span> ${cat.label}
                    <span class="chip-count">${count}</span>
                </button>`;
        }).join('');
        syncChipOverflow();
    }

    function syncChipOverflow() {
        filtersContainer.classList.toggle('has-overflow', filtersContainer.scrollWidth > filtersContainer.clientWidth + 2);
    }

    window.addEventListener('resize', syncChipOverflow);

    filtersContainer.addEventListener('click', (e) => {
        const button = e.target.closest('.filter-btn');
        if (!button) return;
        activeCategory = button.dataset.category;
        renderFilters();
        displayMenu();
    });

    searchInput.addEventListener('input', () => {
        searchTerm = searchInput.value.trim().toLowerCase();
        displayMenu();
    });

    document.getElementById('clear-search').addEventListener('click', () => {
        searchInput.value = '';
        searchTerm = '';
        activeCategory = 'all';
        renderFilters();
        displayMenu();
    });

    // Add a border to the toolbar once it sticks under the nav.
    new IntersectionObserver(([entry]) => {
        toolbar.classList.toggle('is-stuck', entry.intersectionRatio < 1);
    }, { rootMargin: `-${document.querySelector('.site-nav').offsetHeight + 1}px 0px 0px 0px`, threshold: [1] }).observe(toolbar);

    // ---------- Menu grid ----------

    function visibleItems() {
        return menuItems.filter((item) =>
            (activeCategory === 'all' || item.category === activeCategory) &&
            (!searchTerm || item.name.toLowerCase().includes(searchTerm)));
    }

    function cardAction(item) {
        const inCart = cart.find((c) => c.code === item.code);
        if (!inCart) {
            return `<button type="button" class="add-btn" data-action="add" data-code="${item.code}"
                        aria-label="Add ${MOS.escapeHtml(item.name)} to cart"><i class="bi bi-plus-lg"></i></button>`;
        }
        return `
            <div class="qty qty-dark">
                <button type="button" data-action="dec" data-code="${item.code}" aria-label="Remove one"><i class="bi bi-dash"></i></button>
                <span>${inCart.quantity}</span>
                <button type="button" data-action="inc" data-code="${item.code}" aria-label="Add one"><i class="bi bi-plus"></i></button>
            </div>`;
    }

    function displayMenu() {
        const items = visibleItems();
        emptyState.classList.toggle('d-none', items.length > 0);
        resultsInfo.textContent = items.length
            ? `Showing ${items.length} ${items.length === 1 ? 'item' : 'items'}`
            : '';

        menuContainer.innerHTML = items.map((item) => `
            <div class="col">
                <article class="food-card">
                    <div class="food-media">
                        ${item.discount ? `<span class="discount-badge">-${item.discount}%</span>` : ''}
                        <img src="${item.image}" alt="${MOS.escapeHtml(item.name)}" loading="lazy">
                    </div>
                    <div class="food-body">
                        <div class="food-category">${item.category}</div>
                        <h3 class="food-name">${MOS.escapeHtml(item.name)}</h3>
                        <div class="food-footer">
                            <div class="price">
                                ${item.discount ? `<span class="price-old">LKR ${MOS.money(item.price)}</span>` : ''}
                                <small>LKR</small>${MOS.money(MOS.finalPrice(item))}
                            </div>
                            <div data-action-slot="${item.code}">${cardAction(item)}</div>
                        </div>
                    </div>
                </article>
            </div>`).join('');
    }

    // Only re-render the +/- control of one card, so the grid doesn't flicker.
    function refreshCardAction(code) {
        const slot = menuContainer.querySelector(`[data-action-slot="${code}"]`);
        const item = menuItems.find((i) => i.code === code);
        if (slot && item) slot.innerHTML = cardAction(item);
    }

    // ---------- Cart ----------

    function addToCart(item) {
        const existingItem = cart.find((cartItem) => cartItem.code === item.code);
        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({ ...item, quantity: 1 });
            MOS.toast(`${item.name} added to cart`);
        }
        updateCart(item.code);
    }

    function removeFromCart(itemCode) {
        cart = cart.filter((cartItem) => cartItem.code !== itemCode);
        updateCart(itemCode);
    }

    function decreaseQuantity(itemCode) {
        const cartItem = cart.find((c) => c.code === itemCode);
        if (cartItem && cartItem.quantity > 1) {
            cartItem.quantity -= 1;
            updateCart(itemCode);
        } else {
            removeFromCart(itemCode);
        }
    }

    function increaseQuantity(itemCode) {
        const cartItem = cart.find((c) => c.code === itemCode);
        if (cartItem) cartItem.quantity += 1;
        updateCart(itemCode);
    }

    function updateCart(changedCode) {
        MOS.saveCart(cart);
        renderCart();
        if (changedCode) {
            refreshCardAction(changedCode);
            cartFab.classList.remove('bump');
            void cartFab.offsetWidth; // restart the animation
            cartFab.classList.add('bump');
        }
    }

    function renderCart() {
        const totals = MOS.cartTotals(cart);

        cartCount.textContent = totals.count;
        cartItemsLabel.textContent = `${totals.count} ${totals.count === 1 ? 'item' : 'items'}`;
        fabTotal.textContent = MOS.money(totals.total);
        cartFab.classList.toggle('is-hidden', totals.count === 0);
        cartFooter.classList.toggle('d-none', totals.count === 0);

        subTotalElement.textContent = MOS.money(totals.subTotal);
        discountElement.textContent = MOS.money(totals.discount);
        totalElement.textContent = MOS.money(totals.total);

        if (cart.length === 0) {
            cartContent.innerHTML = `
                <div class="empty-state px-0">
                    <div class="empty-icon"><i class="bi bi-bag"></i></div>
                    <h3>Your cart is empty</h3>
                    <p>Add something tasty from the menu.</p>
                </div>`;
            return;
        }

        cartContent.innerHTML = cart.map((item) => `
            <div class="line-item">
                <div class="line-thumb"><img src="${item.image}" alt=""></div>
                <div class="line-info">
                    <div class="line-name">${MOS.escapeHtml(item.name)}</div>
                    <div class="line-meta">LKR ${MOS.money(MOS.finalPrice(item) * item.quantity)}</div>
                </div>
                <div class="qty">
                    <button type="button" data-action="dec" data-code="${item.code}" aria-label="Remove one"><i class="bi bi-dash"></i></button>
                    <span>${item.quantity}</span>
                    <button type="button" data-action="inc" data-code="${item.code}" aria-label="Add one"><i class="bi bi-plus"></i></button>
                </div>
            </div>`).join('');
    }

    // One click handler for every +, - and add button on the page.
    document.addEventListener('click', (e) => {
        const button = e.target.closest('[data-action]');
        if (!button) return;
        const code = button.dataset.code;
        const item = menuItems.find((i) => i.code === code) || cart.find((i) => i.code === code);
        if (!item) return;

        if (button.dataset.action === 'add') addToCart(item);
        if (button.dataset.action === 'inc') increaseQuantity(code);
        if (button.dataset.action === 'dec') decreaseQuantity(code);
    });

    document.getElementById('checkout-button').addEventListener('click', () => {
        window.location.href = 'orders.html';
    });

    renderFilters();
    displayMenu();
    renderCart();
});
