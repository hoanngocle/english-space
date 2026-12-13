import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readTable } from './kiem-the-table.mjs';

if (!process.argv[2]) throw new Error('Pass the KiemTheAI directory');
const source = join(process.argv[2], 'Server/gameserver/setting/item/001');
const dir = new URL('../database/content/progression/', import.meta.url);
const read = async (file) => JSON.parse(await readFile(new URL(file, dir), 'utf8'));
const equipment = await read('idle-equipment.v1.json');
const crafting = await read('idle-crafting.v1.json');
const wiki = await read('../wiki/items.json');
const icons = new Map();
for (const item of wiki.items) {
    if (!item.icon) continue;
    for (const variant of item.variants) {
        for (const definition of variant.definitions) {
            for (const source of definition.sources) {
                const prefix = source.file.endsWith('/1greenequip.txt') ? 'alt:' : '';
                icons.set(prefix + variant.code, item.icon);
            }
        }
    }
}
const prices = new Map();
const files = ['equip/greenequip.txt', 'equip/1greenequip.txt'];
for (const d of ['equip/general', 'equip/purple', 'partnerequip']) {
    for (const file of await readdir(join(source, d))) if (file.endsWith('.txt')) files.push(d + '/' + file);
}
for (const file of files) {
    for (const row of await readTable(source, file)) {
        const code =
            (file === 'equip/1greenequip.txt' ? 'alt:' : '') +
            [row.Genre, row.DetailType, row.ParticularType, row.Level].join(',');
        const price = Number(row.Price || 0);
        if (!Number.isSafeInteger(price) || price < 0) throw new Error('Invalid price ' + code);
        if (prices.has(code) && prices.get(code) !== price) throw new Error('Conflicting price ' + code);
        prices.set(code, price);
    }
}
const catalog = {};
for (const item of equipment.items) {
    for (const code of item.codes) {
        if (!prices.has(code)) throw new Error('Missing equipment ' + code);
        catalog[code] = { price: prices.get(code), icon: icons.get(code) };
    }
}
function add(code, name, kind, effect = 0) {
    if (catalog[code]?.price !== undefined) return;
    catalog[code] = { name, kind, icon: icons.get(code), effect };
}
for (const [code, name] of Object.entries(crafting.ingredients)) add(code, name, 'material');
for (const recipe of crafting.recipes) {
    for (const { code } of recipe.outputs) {
        const kind =
            recipe.group === 'material'
                ? 'material'
                : /rương/iu.test(recipe.name)
                  ? 'chest'
                  : recipe.group === 'medicine'
                    ? 'consumable'
                    : 'other';
        add(code, recipe.name, kind);
    }
}
for (let grade = 1; grade <= 12; grade++) add('18,1,1,' + grade, 'Huyền Tinh cấp ' + grade, 'material');
for (let grade = 1; grade <= 3; grade++) {
    add('18,1,115,' + grade, 'Lễ rương Huyền Tinh cấp ' + grade, 'chest', grade);
    add('18,1,89,' + grade, 'Tinh Khí Tán (' + grade * 500 + ')', 'consumable', grade * 500);
    add('18,1,90,' + grade, 'Hoạt Khí Tán (' + grade * 500 + ')', 'consumable', grade * 500);
}
const { realms } = await read('idle-realms.v1.json');
for (const pill of await read('idle-pills.v1.json')) {
    const target = realms.find((r) => r.id === pill.realm);
    catalog[pill.code] = { name: pill.name, kind: 'consumable', icon: target.icons.webp80, effect: 0 };
}
const body = Object.entries(catalog)
    .map(([code, item]) => '  ' + JSON.stringify(code) + ': ' + JSON.stringify(item))
    .join(',\n');
await writeFile(new URL('idle-inventory.v1.json', dir), '{\n' + body + '\n}\n');
console.log({ items: Object.keys(catalog).length, priced: Object.values(catalog).filter((i) => i.price > 0).length });
