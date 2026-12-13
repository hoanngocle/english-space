import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readTable } from './kiem-the-table.mjs';

if (!process.argv[2]) throw new Error('Pass the KiemTheAI directory');
const root = join(process.argv[2], 'Server/gameserver/setting');
const dir = new URL('../database/content/progression/', import.meta.url);
const equipment = JSON.parse(await readFile(new URL('idle-equipment.v1.json', dir), 'utf8'));
const gear = new Map(equipment.items.flatMap((item) => item.codes.map((code) => [code, item])));
const events = new Set((await readTable(root, 'lifeskill/eventrecipe.txt')).map((row) => row.Id));
const rows = await readTable(root, 'lifeskill/recipe.txt');
const materials = new Map();
for (const row of await readTable(root, 'item/001/other/stuffitem.txt')) {
    materials.set([row.Genre, row.DetailType, row.ParticularType, row.Level].join(','), row.Name);
}
materials.set('18,1,205,1', 'Hồn Thạch');
materials.set('22,1,106,1', 'Nguyên thạch Nguyệt Ảnh');
const medicines = new Map();
for (const row of await readTable(root, 'item/001/other/medicine.txt')) {
    medicines.set([row.Genre, row.DetailType, row.ParticularType, row.Level].join(','), row.Name);
}

// These ranges include meal ingredients and the recipes consuming those ingredients.
const food = [
    [1346, 1348],
    [1542, 1556],
    [1603, 1612],
    [1673, 1682],
    [1693, 1697],
    [1710, 1716],
    [1737, 1746],
    [1767, 1776],
    [20000, 20009],
];
function code(row, prefix) {
    return ['Genre', 'Detail', 'Parti', 'Level'].map((key) => row[prefix + key]).join(',');
}

const recipes = new Map();
for (const row of rows) {
    const id = Number(row.ID);
    if (food.some(([first, last]) => first <= id && id <= last) || row.Category === '11') continue;
    const ingredients = [];
    for (let i = 1; i <= 5; i++) {
        const count = Number(row['Stuff' + i + 'Num']);
        if (count > 0) ingredients.push({ code: code(row, 'Stuff' + i), count });
    }
    const outputs = [];
    for (let i = 1; i <= 3; i++) {
        const chance = Number(row['Produce' + i + 'Rate']);
        if (!chance) continue;
        const raw = code(row, 'Produce' + i);
        const item = gear.get(raw);
        if (/^[12],/u.test(raw) && !item) throw new Error('Missing equipment ' + raw);
        outputs.push({ code: item?.codes[0] ?? raw, chance });
    }
    if (!ingredients.length || outputs.reduce((sum, o) => sum + o.chance, 0) !== 100)
        throw new Error('Invalid recipe ' + id);
    const product = outputs[0].code;
    const item = gear.get(product);
    const name = item?.name ?? medicines.get(product) ?? row.Name;
    const group = product.startsWith('22,')
        ? 'material'
        : item
          ? { 6: 'weapon', 7: 'armor', 9: 'jewelry' }[row.Belong]
          : row.Category === '8'
            ? 'medicine'
            : 'utility';
    const event = events.has(row.ID);
    const level = Math.max(Number(row.SkillLevel), item ? (item.tier - 1) * 10 + 1 : 1);
    const cost = Number(row.Cost);
    const key = JSON.stringify([event, outputs]);
    const previous = recipes.get(key);
    if (previous) {
        previous.source_ids.push(id);
        // Removed affinities can leave a more expensive copy of the same recipe.
        if (cost < previous.cost) Object.assign(previous, { cost, ingredients, level });
        continue;
    }
    recipes.set(key, { id, name, group, level, cost, event, ingredients, outputs, source_ids: [id] });
    if (!item) materials.set(product, name);
}
const list = [...recipes.values()];
const inputs = new Set(list.flatMap((r) => r.ingredients.map((i) => i.code)));
const names = {};
for (const key of inputs) {
    if (!materials.has(key)) throw new Error('Unknown ingredient ' + key);
    names[key] = materials.get(key);
}
const sourceCount = list.reduce((sum, r) => sum + r.source_ids.length, 0);
const body = list.map((recipe) => '    ' + JSON.stringify(recipe)).join(',\n');
await writeFile(
    new URL('idle-crafting.v1.json', dir),
    `{\n  "version": 1,\n  "energy": "Tinh Hoạt Lực",\n  "ingredients": ${JSON.stringify(names, null, 2).replaceAll('\n', '\n  ')},\n  "recipes": [\n${body}\n  ]\n}\n`,
);
console.log({
    source: rows.length,
    retained: sourceCount,
    recipes: list.length,
    event: list.filter((r) => r.event).length,
    ingredients: inputs.size,
});
