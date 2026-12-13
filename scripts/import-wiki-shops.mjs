import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.argv[2];
if (!root) throw new Error('Pass the trusted KiemTheAI checkout directory');
const library = (file) => import(pathToFileURL(join(root, 'Server/admin/lib', file)).href);
const { loadShopCatalog } = await library('shop-wiki.ts');
const { currencyGuides, groupShopProducts } = await library('shop-wiki-types.ts');
const { shops, products } = await loadShopCatalog(join(root, 'Server/gameserver'));
const dir = new URL('../database/content/wiki/', import.meta.url);
const { items } = JSON.parse(await readFile(new URL('items.json', dir), 'utf8'));
const offers = new Map();
for (const item of items) {
    for (const variant of item.variants) {
        for (const offer of variant.shops ?? []) {
            offers.set(offer.key, { code: variant.code, icon: item.icon, offer });
        }
    }
}

// Use the Wiki's grouping rules while retaining every searchable goods and item ID.
const groups = groupShopProducts(products).map((product) => {
    const { key, shopId, name, description, amount, currency, currencyId, priceOptions, reputation, conditions } =
        product;
    return {
        product,
        card: {
            key,
            shopId,
            name,
            description,
            icon: offers.get(key)?.icon,
            amount,
            currency,
            currencyId,
            priceOptions,
            reputation,
            conditions: conditions.filter((c) => !c.startsWith('Hệ ')),
            variants: [],
        },
    };
});
for (const row of products) {
    const { key, itemId, goodsId, source, templateSource, conditions } = row;
    const match = offers.get(key);
    if (
        !match?.icon ||
        match.code !== itemId ||
        match.offer.amount !== row.amount ||
        match.offer.currency !== row.currency
    ) {
        throw new Error('Refresh Wiki items before importing shop offer ' + key);
    }
    const group = groups.find(
        ({ product }) =>
            product.key === key ||
            (product.shopId === row.shopId &&
                product.name === row.name &&
                groupShopProducts([product, row]).length === 1),
    );
    if (!group) throw new Error('Missing shop group for ' + key);
    group.card.variants.push({
        key,
        itemId,
        goodsId,
        source,
        templateSource,
        systems: conditions.filter((c) => c.startsWith('Hệ ')),
    });
}
if (groups.some(({ product, card }) => product.variantCount !== card.variants.length))
    throw new Error('Inconsistent shop variants');
const cards = groups.map(({ card }) => card);
// The VIP shop now takes level 2 KNB. The old Wiki guide still describes level 1.
const guides = currencyGuides.map((guide) => {
    if (!cards.some((card) => card.currencyId === '18,1,1338,2')) return guide;
    if (guide.id === '18,1,1338,1')
        return {
            id: '18,1,1338,2',
            name: 'Kim Nguyên Bảo',
            summary:
                'Gặp NPC Tân Thủ, chọn Mua Kim Nguyên Bảo rồi chọn gói 1, 10 hoặc 100. Mỗi viên cấp 2 có giá 100.000 Đồng, 100.000 Đồng khóa, 2.500.000 Bạc hoặc 5.000.000 Bạc khóa. Chỉ trừ loại tiền đã chọn.',
            sources: [
                'setting/gamesetting.ini [Coin] CoinParam6, CoinParam16',
                'script/tranphai/tanthu1.lua:75',
                'script/tranphai/tanthu1.lua:164',
                'script/tranphai/tanthu1.lua:275',
            ],
        };
    if (guide.id === 'silver')
        return {
            ...guide,
            summary: guide.summary.replace(
                'Dùng mua trang bị cao cấp và có thể đổi KNB Đại.',
                'Dùng đổi Kim Nguyên Bảo tại NPC Tân Thủ.',
            ),
        };
    if (guide.id === 'wallets')
        return {
            ...guide,
            summary:
                guide.summary.split('Dùng các ví này')[0].trim() +
                ' Có thể dùng từng loại tiền để mua Kim Nguyên Bảo tại NPC Tân Thủ.',
        };
    return guide;
});
const json = JSON.stringify({ shops, guides, products: cards });
await writeFile(new URL('shops.json', dir), json + '\n');
console.log({ shops: shops.length, offers: products.length, cards: cards.length, guides: currencyGuides.length });
