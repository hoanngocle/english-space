import { readFile, writeFile } from 'node:fs/promises';

const dir = new URL('../database/content/progression/', import.meta.url);
const read = async (file) => JSON.parse(await readFile(new URL(file, dir), 'utf8'));
const { items, sets } = await read('idle-equipment.v1.json');
const inventory = await read('idle-inventory.v1.json');
const { products } = await read('../wiki/shops.json');
const slots = ['weapon', 'helm', 'armor', 'belt', 'boots', 'cuff', 'amulet', 'ring', 'necklace', 'pendant'];
const offers = [];

function equipment(item, code, minimum) {
    const { name, slot, tier, quality } = item;
    const { price, icon } = inventory[code];
    if (!price || !icon) throw new Error('Missing inventory data for ' + code);
    offers.push({
        code,
        name,
        icon,
        slot,
        tier,
        quality,
        setName: sets[item.set]?.name ?? null,
        level: 1 + 10 * (tier - 1),
        price: Math.max(minimum, price),
    });
}

for (let tier = 1; tier <= 10; tier++) {
    for (const slot of slots) {
        const candidates = items.filter(
            (item) =>
                item.slot === slot &&
                item.tier === tier &&
                item.quality === 3 &&
                !item.set &&
                inventory[item.codes[0]]?.icon &&
                inventory[item.codes[0]].price > 0,
        );
        candidates.sort((a, b) => inventory[a.codes[0]].price - inventory[b.codes[0]].price);
        const item = candidates[0];
        equipment(item, item.codes[0], 40 * tier ** 3);
    }
    if (tier <= 3) {
        for (const id of [89, 90]) {
            const code = [18, 1, id, tier].join(',');
            const { name, icon, effect, kind } = inventory[code];
            if (kind !== 'consumable' || !effect || !icon) throw new Error('Unknown medicine ' + code);
            offers.push({ code, name, icon, effect, level: 1 + 10 * (tier - 1), price: 40 * tier });
        }
    }
}

// Several Wiki offers and elemental variants can represent the same idle template.
const wikiCodes = new Set(products.flatMap((product) => product.variants.map((variant) => variant.itemId)));
for (const item of items) {
    if (!slots.includes(item.slot) || item.tier !== 10 || item.quality !== 8) continue;
    const code = item.codes.find((value) => wikiCodes.has(value));
    if (code) equipment(item, code, 800_000);
}

const body = offers.map((offer) => '  ' + JSON.stringify(offer)).join(',\n');
await writeFile(new URL('idle-shop.v1.json', dir), '[\n' + body + '\n]\n');
console.log(offers.length + ' offers');
