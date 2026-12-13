import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readTable } from './kiem-the-table.mjs';

if (!process.argv[2]) throw new Error('Pass the KiemTheAI directory');
const root = join(process.argv[2], 'Server/gameserver/setting/item/001');
const target = new URL('../database/content/progression/idle-equipment.v1.json', import.meta.url);

const sets = new Map();
const families = new Map();
const templates = new Map();
const aliases = new Map();
// Spread the four three-piece sets across the early game. Source codes keep their original tier.
const starterTiers = new Map([
    [1, 2],
    [3, 4],
    [4, 6],
    [5, 8],
]);
function setBonuses(id) {
    // Each row adds percentages of base health, attack and defense, respectively.
    switch (id) {
        case 1:
            return [
                [0, 0, 4],
                [0, 4, 0],
            ];
        case 3:
            return [
                [4, 0, 0],
                [0, 0, 4],
            ];
        case 4:
            return [
                [4, 0, 0],
                [0, 4, 0],
            ];
        case 5:
            return [
                [0, 0, 4],
                [4, 0, 0],
            ];
    }
    const finalBonus = [7, 11, 110].includes(id)
        ? [4, 4, 14]
        : [8, 10, 106, 112].includes(id)
          ? [4, 10, 4]
          : [9, 12, 111].includes(id)
            ? [10, 4, 4]
            : [6, 6, 6];
    return [[0, 0, 8], [10, 0, 0], [0, 10, 0], finalBonus];
}
const files = [];
for (const dir of ['equip/general', 'equip/purple', 'partnerequip']) {
    for (const file of (await readdir(join(root, dir))).sort()) {
        if (file.endsWith('.txt')) files.push({ path: dir + '/' + file, slot: file.slice(0, -4) });
    }
}

// The alternate tables reuse both suite IDs and item codes for different sets.
for (const prefix of ['', '1']) {
    const ids = new Map();
    for (const row of await readTable(root, 'equip/' + prefix + 'greeninfo.txt')) {
        const name = row.Name.replace(/ \(Nữ\)$/u, '');
        const id = families.get(name) ?? Number(row.SuiteID) + (prefix ? 100 : 0);
        const thresholds = [1, 2, 3, 4].map((i) => Number(row['SuiteNum' + i])).filter(Boolean);
        families.set(name, id);
        ids.set(row.SuiteID, id);
        const bonuses = setBonuses(id);
        if (thresholds.length !== bonuses.length) throw new Error('Unmapped set thresholds for ' + name);
        sets.set(id, { name, bonuses: thresholds.map((pieces, i) => ({ pieces, stats: bonuses[i] })) });
    }
    files.push({ path: 'equip/' + prefix + 'greenequip.txt', ids, prefix });
}
const details = [
    '',
    'weapon',
    'weapon',
    'armor',
    'ring',
    'necklace',
    'amulet',
    'boots',
    'belt',
    'helm',
    'cuff',
    'pendant',
];
for (const file of files) {
    for (const row of await readTable(root, file.path)) {
        if (!row.Name && !row.Genre) continue;
        const parts = [row.Genre, row.DetailType, row.ParticularType, row.Level];
        if (!row.Name || parts.some((value) => !/^\d+$/u.test(value))) throw new Error('Invalid row in ' + file.path);
        const code = (file.prefix ? 'alt:' : '') + parts.join(',');
        const slot =
            file.ids || ['meleeweapon', 'rangeweapon'].includes(file.slot)
                ? details[Number(row.DetailType)]
                : file.slot;
        const name = row.Name.normalize('NFC')
            .replace(/\s*<(?:Nội|Ngoại)>/giu, '')
            .replaceAll('Ngũ Hành Ấn', 'Linh Ấn')
            .replaceAll('Ngũ Hành Trận', 'Linh Trận')
            .trim();
        const set = file.ids?.get(row.SuiteID);
        if (!slot || (file.ids && !set)) throw new Error('Unmapped equipment ' + code);
        const item = {
            name,
            slot,
            tier: starterTiers.get(set) ?? Number(row.Level),
            quality: Number(row.QualityPrefix || (row.Genre === '2' ? 4 : 1)),
            set,
        };
        const signature = JSON.stringify(item);
        const previous = aliases.get(code);
        if (previous && previous !== signature) throw new Error('Conflicting code ' + code);
        aliases.set(code, signature);
        if (!templates.has(signature)) templates.set(signature, { ...item, codes: [] });
        if (!previous) templates.get(signature).codes.push(code);
    }
}

const items = Array.from(templates.values(), (item) => '    ' + JSON.stringify(item)).join(',\n');
const suites = JSON.stringify(Object.fromEntries(sets), null, 2).replaceAll('\n', '\n  ');
await writeFile(target, `{\n  "version": 1,\n  "sets": ${suites},\n  "items": [\n${items}\n  ]\n}\n`);
console.log({ sets: sets.size, items: templates.size, sourceCodes: aliases.size });
