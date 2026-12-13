import catalog from '../../../../database/content/wiki/shops.json' with { type: 'json' };

export const { shops, guides, products } = catalog;
export type Product = (typeof products)[number];
export const currencies = new Map(products.map((p) => [p.currencyId, p.currency]));
export const counters = shops.map((shop) => {
    const entries = products.filter((p) => p.shopId === shop.id);
    return { ...shop, icon: entries[0]?.icon, count: entries.length };
});

function normalize(text: string) {
    return text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/gu, 'd').toLowerCase();
}

const index = products.map((p) => {
    const aliases = p.variants.flatMap((v) => [v.itemId, v.goodsId, ...v.systems]);
    const name = shops.find((s) => s.id === p.shopId)?.name;
    return normalize([p.name, p.description, p.reputation, name, p.currency, ...p.conditions, ...aliases].join(' '));
});

export function filterProducts(query: string, shop: string, currency: string) {
    const terms = normalize(query).split(/\s+/u).filter(Boolean);
    return products.filter(
        (p, i) =>
            (!shop || p.shopId === shop) &&
            (!currency || p.currencyId === currency) &&
            terms.every((term) => index[i].includes(term)),
    );
}

const numbers = new Intl.NumberFormat('vi-VN');
export function price({ amount, priceOptions }: { amount: number | null; priceOptions: { amount: number | null }[] }) {
    if (amount !== null) return numbers.format(amount);
    const values = new Set(priceOptions.flatMap((option) => (option.amount === null ? [] : [option.amount])));
    return (
        [...values]
            .sort((a, b) => a - b)
            .map((value) => numbers.format(value))
            .join(' / ') || 'Chưa rõ giá'
    );
}
