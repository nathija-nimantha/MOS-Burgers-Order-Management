document.addEventListener('DOMContentLoaded', () => {
    const categories = new Set(menuItems.map((item) => item.category));
    const topDeal = Math.max(...menuItems.map((item) => item.discount || 0));

    document.getElementById('stat-items').textContent = menuItems.length;
    document.getElementById('stat-categories').textContent = categories.size;
    document.getElementById('stat-deal').textContent = `${topDeal}%`;

    // Four best discounts, one per category so the strip stays varied.
    const seen = new Set();
    const deals = menuItems
        .filter((item) => item.discount)
        .sort((a, b) => b.discount - a.discount)
        .filter((item) => !seen.has(item.category) && seen.add(item.category))
        .slice(0, 4);

    document.getElementById('deal-items').innerHTML = deals.map((item) => `
        <div class="col">
            <a href="menu.html?category=${item.category}" class="food-card text-reset">
                <div class="food-media">
                    <span class="discount-badge">-${item.discount}%</span>
                    <img src="${item.image}" alt="${MOS.escapeHtml(item.name)}" loading="lazy">
                </div>
                <div class="food-body">
                    <div class="food-category">${item.category}</div>
                    <div class="food-name">${MOS.escapeHtml(item.name)}</div>
                    <div class="food-footer">
                        <div class="price">
                            <span class="price-old">LKR ${MOS.money(item.price)}</span>
                            <small>LKR</small>${MOS.money(MOS.finalPrice(item))}
                        </div>
                        <span class="add-btn" aria-hidden="true"><i class="bi bi-arrow-right"></i></span>
                    </div>
                </div>
            </a>
        </div>
    `).join('');
});
