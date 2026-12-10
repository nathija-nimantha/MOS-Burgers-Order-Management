// Card helpers shared by the payment page and the profile page.
const Cards = {
    digits: (value) => String(value || '').replace(/\D/g, ''),

    detectType(number) {
        const n = Cards.digits(number);
        if (/^4/.test(n)) return 'visa';
        if (/^5[1-5]/.test(n)) return 'master';
        if (/^3[47]/.test(n)) return 'american-express';
        return 'default';
    },

    icon: (type) => `assets/images/cards/${type || 'default'}.png`,

    // "4111111111111111" -> "4111 1111 1111 1111"
    format: (value) => Cards.digits(value).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 '),

    isValidNumber: (value) => {
        const n = Cards.digits(value);
        return n.length >= 13 && n.length <= 19;
    },

    // Keeps the field as MM/YY while typing.
    formatExpiry(value) {
        const n = Cards.digits(value).slice(0, 4);
        return n.length > 2 ? `${n.slice(0, 2)}/${n.slice(2)}` : n;
    },

    // Returns an error message, or '' when the date is fine.
    expiryError(value) {
        const match = /^(\d{2})\/(\d{2})$/.exec(value || '');
        if (!match) return 'Use the MM/YY format.';
        const month = parseInt(match[1], 10);
        const year = 2000 + parseInt(match[2], 10);
        if (month < 1 || month > 12) return 'Month must be between 01 and 12.';
        const now = new Date();
        if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
            return 'This card has expired.';
        }
        return '';
    },

    last4: (card) => card.last4 || Cards.digits(card.cardNumber).slice(-4)
};
