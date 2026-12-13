import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, realpath, rename, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import { readItemLua } from './wiki-item-lua.mjs';

const appRoot = fileURLToPath(new URL('../', import.meta.url));
const sourceSides = ['Server/gameserver', 'Client'];
const itemFolder = 'setting/item/001';
const dataFolder = 'database/content/wiki';
const imageFolder = 'public/wiki/items';
const collator = new Intl.Collator('vi', { numeric: true });
const requiredColumns = ['Name', 'Genre', 'DetailType', 'ParticularType', 'Level'];
const numericField =
    /^(?:ReqLevel|Series|Price|ItemValue|MakeCost|BindType|RefineLevel|Stack|FightPower|SuiteID|UnLockInterval|CDType|ForbidType|CanBeOffer|Valuable|Category|ObjID|QualityPrefix|Value\d+|Time\d+|ExtParam\d+|Str\d+Times|MagicLevel\d+|ReqProp\d+Value|(?:BasicProp|RideProp|StrMA)\d+PA[123](?:Min|Max))$/u;
const attributeField = /^(?:(?:BasicProp|ReqProp|RideProp)\d+Type|(?:MagicName|StrMA\d+Name)\d*)$/u;
const categories = {
    equip: 'Trang bị',
    partnerequip: 'Trang bị đồng hành',
    'other/extbag.txt': 'Túi mở rộng',
    'other/horse.txt': 'Thú cưỡi',
    'other/medicine.txt': 'Dược phẩm',
    'other/planitem.txt': 'Công thức',
    'other/skillitem.txt': 'Vật phẩm kỹ năng',
    'other/stuffitem.txt': 'Nguyên liệu',
    'other/taskquest.txt': 'Vật phẩm nhiệm vụ',
    'equip/general/horse.txt': 'Thú cưỡi',
    'equip/general/book.txt': 'Mật tịch',
};
const rewardTables = {
    'other/eventpresent.txt': 'Quà sự kiện',
    'other/presentitem.txt': 'Túi quà',
    'other/randomitem.txt': 'Rương ngẫu nhiên',
};

// Only load executable TypeScript from a trusted checkout when explicitly requested.
async function loadWiki(root) {
    const library = (name) => import(pathToFileURL(join(root, 'Server/admin/lib', name)).href);
    const { parseItemTable, cleanItemText } = await library('item-wiki.ts');
    const { summarizeItem } = await library('item-wiki-summary.ts');
    const { loadShopCatalog } = await library('shop-wiki.ts');
    const { products } = await loadShopCatalog(join(root, 'Server/gameserver'));
    return { parseItemTable, cleanItemText, summarizeItem, products };
}

export async function importWikiItems({ sourceRoot, outputRoot, media, wiki }) {
    const images = await importImages(sourceRoot, outputRoot, media);
    const offers = Map.groupBy(wiki?.products ?? [], (product) => product.itemId);
    const catalog = new Map();
    const invalidRows = [];
    const unresolvedIcons = new Set();
    const unresolvedImages = new Set();
    const usedResources = new Set();
    const rewardsByCode = new Map();
    let tables = 0;
    let rows = 0;

    for (const side of sourceSides) {
        const root = `${side}/${itemFolder}`;
        const magic = await readMagic(sourceRoot, `${root}/magic/magicattrib.txt`);
        for (const file of await sourceFiles(sourceRoot, root, '.txt')) {
            const kind = file.slice(root.length + 1);
            if (!/^(?:equip|other|partnerequip)\//u.test(kind)) continue;
            const text = await readSource(sourceRoot, file);
            const [heading, ...lines] = text.split(/\r?\n/u);
            const headers = heading.split('\t').map((header) => header.trim());
            if (!requiredColumns.every((column) => headers.includes(column))) continue;
            const rewardLabel = rewardTables[kind];
            if (!rewardLabel && !headers.includes('Icon')) continue;
            if (!rewardLabel) tables++;
            const templates = new Map(wiki?.parseItemTable(text, `001/${kind}`).map((row) => [row.line, row]));
            const category = categories[kind] ?? categories[kind.split('/')[0]] ?? 'Vật phẩm khác';
            for (const [offset, line] of lines.entries()) {
                if (!line.trim()) continue;
                const source = { file, line: offset + 2 };
                const cells = line.split('\t');
                const values = Object.fromEntries(headers.map((header, index) => [header, cells[index]?.trim() ?? '']));
                const name = (wiki?.cleanItemText(values.Name) || values.Name).normalize('NFC');
                const idParts = requiredColumns.slice(1).map((key) => values[key]);
                const code = idParts.every((part) => /^\d+$/u.test(part)) ? idParts.map(Number).join(',') : null;
                if (rewardLabel) {
                    if (code) {
                        if (!rewardsByCode.has(code)) rewardsByCode.set(code, []);
                        rewardsByCode.get(code).push({
                            label: rewardLabel,
                            group: integer(values.ClassParamID ?? values.PresentType),
                            amount: integer(values.Amount ?? values.Count),
                            weight: integer(values.Probability),
                            level: integer(values.PlayerLevel),
                            source,
                        });
                    }
                    continue;
                }
                rows++;
                if (!name || !code) {
                    invalidRows.push(source);
                    continue;
                }
                const iconResource = resourcePath(values.Icon);
                const viewResource = resourcePath(values.View);
                if (iconResource) usedResources.add(iconResource);
                if (viewResource) usedResources.add(viewResource);
                const icon = images.resources.get(iconResource)?.url ?? null;
                const view = images.resources.get(viewResource);
                const image = (view?.iconOnly ? null : view?.url) ?? images.resources.get(iconResource)?.detail ?? null;
                if (iconResource && !icon) unresolvedIcons.add(iconResource);
                if (viewResource && !image) unresolvedImages.add(viewResource);

                const sourceIdentity = iconResource || viewResource ? [iconResource, viewResource] : [code];
                const identity = icon ? [icon, null] : sourceIdentity;
                const key = JSON.stringify([name, identity]);
                if (!catalog.has(key)) {
                    catalog.set(key, {
                        id: sha256(key).slice(0, 20),
                        name,
                        category,
                        icon,
                        image,
                        variants: new Map(),
                    });
                }
                const record = catalog.get(key);
                record.image ??= image;
                if (!record.variants.has(code)) {
                    record.variants.set(code, {
                        code,
                        definitions: new Map(),
                        descriptions: new Set(),
                        classes: new Set(),
                    });
                }
                const variant = record.variants.get(code);
                const template = templates.get(source.line);
                if (template?.id === code) {
                    if (template.kind && template.kind !== name) variant.kind ??= template.kind;
                    for (const description of template.descriptions)
                        variant.descriptions.add(description.normalize('NFC'));
                }
                if (values.ClassName) variant.classes.add(values.ClassName.toLowerCase());
                const facts = tableFacts(values);
                const ranges = magicRanges(values, magic);
                const definitionKey = JSON.stringify([facts, ranges.map(({ source: _location, ...range }) => range)]);
                if (!variant.definitions.has(definitionKey)) {
                    variant.definitions.set(definitionKey, {
                        facts,
                        sources: [],
                        ...(ranges.length ? { ranges } : {}),
                    });
                }
                variant.definitions.get(definitionKey).sources.push(source);
            }
        }
    }
    if (tables === 0 || rows === invalidRows.length) throw new Error('Không đọc được bảng vật phẩm từ nguồn đã chọn.');

    const luaByClass = await importLua(sourceRoot);
    const conflicts = [];
    const dynamicLua = new Map();
    const items = Array.from(catalog.values(), ({ variants, ...item }) => ({
        ...item,
        variants: Array.from(variants.values(), ({ code, definitions, classes, descriptions, kind }) => {
            const data = [...definitions.values()];
            const conflictingFields = new Set();
            const seenFields = new Map();
            for (const { facts } of data) {
                for (const [field, value] of Object.entries(facts)) {
                    if (seenFields.has(field) && seenFields.get(field) !== value) conflictingFields.add(field);
                    seenFields.set(field, value);
                }
            }
            if (conflictingFields.size) conflicts.push({ id: item.id, code, fields: [...conflictingFields] });

            const lua = [...classes].flatMap((name) =>
                (luaByClass.get(name) ?? [])
                    .filter((script) => !script.code || script.code === code)
                    .flatMap((script) => script.facts),
            );
            for (const { value, source } of lua) {
                if (value === null) dynamicLua.set(`${source.file}:${source.line}:${code}`, { code, ...source });
            }
            const content = [...descriptions];
            const notes =
                wiki?.summarizeItem({ ids: [code], descriptions: content.join('').length > 320 ? content : [] }) ?? [];
            const shops = (offers.get(code) ?? [])
                .filter(({ templateSource }) =>
                    data.some(({ sources }) =>
                        sources.some(({ file, line }) => `${file}:${line}` === `Server/gameserver/${templateSource}`),
                    ),
                )
                .map(({ key, shop, amount, currency, conditions, reputation, source }) => ({
                    key,
                    shop,
                    amount,
                    currency,
                    conditions,
                    reputation,
                    source,
                }));
            return {
                code,
                definitions: data,
                lua,
                rewards: rewardsByCode.get(code) ?? [],
                ...(kind && { kind }),
                ...(notes.length && { summary: notes }),
                ...(content.length && { descriptions: content }),
                ...(shops.length && { shops }),
            };
        }).sort((first, second) => collator.compare(first.code, second.code)),
    })).sort((first, second) => collator.compare(first.name, second.name) || first.id.localeCompare(second.id));

    const codes = new Set(items.flatMap(({ variants }) => variants.map(({ code }) => code)));
    const unlinkedRewards = [...rewardsByCode].filter(([code]) => !codes.has(code));
    const publishedItems = items.filter((item) => item.icon);
    const summary = {
        tables,
        rows,
        cards: items.length,
        publishedCards: publishedItems.length,
        describedCards: publishedItems.filter((item) => item.variants.some((v) => v.descriptions || v.summary)).length,
        shopOffers: publishedItems.flatMap((item) => item.variants).reduce((n, v) => n + (v.shops?.length ?? 0), 0),
        variants: items.reduce((count, item) => count + item.variants.length, 0),
        mergedRows: rows - invalidRows.length - items.length,
        missingIcons: items.filter((item) => !item.icon).length,
        missingImages: items.filter((item) => !item.image).length,
        missingMedia: items.filter((item) => !item.icon && !item.image).length,
        invalidRows: invalidRows.length,
        conflictingVariants: conflicts.length,
        unresolvedLua: dynamicLua.size,
        rewardRows: [...rewardsByCode.values()].reduce((count, rewards) => count + rewards.length, 0),
        unlinkedRewardRows: unlinkedRewards.reduce((count, [, rewards]) => count + rewards.length, 0),
    };
    await writeOutput(
        outputRoot,
        `${dataFolder}/items.json`,
        `{"version":1,"items":[\n${publishedItems.map((item) => JSON.stringify(item)).join(',\n')}\n]}\n`,
    );
    await writeOutput(
        outputRoot,
        `${dataFolder}/report.json`,
        formatJson({
            summary,
            invalidRows,
            conflicts,
            dynamicLua: [...dynamicLua.values()],
            missingIconResources: [...unresolvedIcons].sort((first, second) => first.localeCompare(second)),
            missingImageResources: [...unresolvedImages].sort((first, second) => first.localeCompare(second)),
            unavailableMedia: images.unavailableMedia,
            unlinkedMedia: [...images.resources.keys()].filter((resource) => !usedResources.has(resource)),
            unlinkedRewards: Object.fromEntries(unlinkedRewards),
        }),
    );
    await writeOutput(outputRoot, `${imageFolder}/manifest.json`, formatJson({ assets: [...images.assets.values()] }));
    return summary;
}

async function importLua(root) {
    const byClass = new Map();
    for (const side of sourceSides) {
        for (const file of await sourceFiles(root, `${side}/script/item`, '.lua')) {
            const script = readItemLua(await readSource(root, file), file);
            if (!script?.facts.length) continue;
            if (!byClass.has(script.itemClass)) byClass.set(script.itemClass, []);
            byClass.get(script.itemClass).push(script);
        }
    }
    return byClass;
}

function tableFacts(values) {
    const facts = {};
    for (const key of Object.keys(values).sort()) {
        const value = values[key];
        if (!value) continue;
        if (numericField.test(key) && /^-?\d+(?:\.\d+)?$/u.test(value)) facts[key] = Number(value);
        if (attributeField.test(key) && /^[A-Za-z_][\w-]*$/u.test(value)) facts[key] = value;
    }
    return facts;
}

async function readMagic(root, file) {
    const text = await readSource(root, file).catch((error) => {
        if (error.code === 'ENOENT') return '';
        throw error;
    });
    const [heading, ...lines] = text.split(/\r?\n/u);
    const headers = heading.trimEnd().split('\t');
    const names = headers.indexOf('MagicName');
    const levels = headers.indexOf('Level');
    if (names < 0 || levels < 0) return new Map();

    const results = new Map();
    for (const [index, line] of lines.entries()) {
        const cells = line.split('\t');
        if (!cells[names] || integer(cells[levels]) === null) continue;
        const parameters = [1, 2, 3].flatMap((parameter) => {
            const min = cells[headers.indexOf(`MA${parameter}Min`)]?.trim();
            const max = cells[headers.indexOf(`MA${parameter}Max`)]?.trim();
            if (!/^-?\d+$/u.test(min ?? '') || !/^-?\d+$/u.test(max ?? '')) return [];
            return [[Number(min), Number(max)]];
        });
        if (parameters.length) {
            results.set(`${cells[names]}:${cells[levels]}`, { parameters, source: { file, line: index + 2 } });
        }
    }
    return results;
}

function magicRanges(values, magic) {
    return Object.keys(values).flatMap((field) => {
        const slot = field.match(/^MagicName(\d+)$/u)?.[1];
        if (!slot || values[`Value${slot}`]) return [];
        const range = magic.get(`${values[field]}:${values[`MagicLevel${slot}`]}`);
        return range ? [{ field, ...range }] : [];
    });
}

function integer(value) {
    return /^\d+$/u.test(value ?? '') ? Number(value) : null;
}

async function importImages(root, output, media) {
    const assets = new Map();
    const resources = new Map();
    const unavailableMedia = [];
    const realRoot = await realpath(root);
    const publicRoot = join(output, 'public');
    const manifest = await readFile(join(publicRoot, 'item-icons/manifest.json'), 'utf8').catch((error) => {
        if (error.code !== 'ENOENT') throw error;
        return null;
    });
    if (manifest) {
        for (const [resource, path] of Object.entries(JSON.parse(manifest).icons)) {
            if (!/^\/item-icons\/[\w-]+\.png$/u.test(path)) throw new Error(`Icon không hợp lệ: ${path}`);
            const key = resourcePath(resource);
            const url = await register(path.slice(1), key, 'item-icons/manifest.json', path);
            if (url) resources.set(key, { url, iconOnly: true });
        }
    }
    for (const { resource, file, detail, provenance } of media) {
        const key = resourcePath(resource);
        if (!key || resources.has(key)) throw new Error(`Khai báo ảnh trùng hoặc thiếu đường dẫn: ${resource}`);
        const url = await register(file, key, provenance);
        resources.set(key, { url, detail: detail ? await register(detail, key, provenance) : null });
    }
    return { assets, resources, unavailableMedia };

    async function register(file, resource, provenance, publicUrl = null) {
        if (!file.toLowerCase().endsWith('.png')) throw new Error(`Cần xuất ảnh vật phẩm thành PNG: ${file}`);
        let content;
        try {
            const base = publicUrl ? publicRoot : realRoot;
            const source = await realpath(resolve(base, file));
            const segment = relative(base, source);
            if (isAbsolute(segment) || segment === '..' || segment.startsWith(`..${sep}`)) {
                throw new Error(`Ảnh ngoài thư mục nguồn: ${file}`);
            }
            content = await readFile(source);
        } catch (error) {
            if (error.code !== 'ENOENT') throw error;
            unavailableMedia.push({ resource, file });
            return null;
        }
        const image = PNG.sync.read(content);
        for (let index = 0; index < image.data.length; index += 4) {
            if (image.data[index + 3] === 0) image.data.fill(0, index, index + 3);
        }
        const hash = createHash('sha256').update(`${image.width}x${image.height}:`).update(image.data).digest('hex');
        const url = publicUrl ?? `/wiki/items/${hash}.png`;
        if (!assets.has(hash)) {
            if (!publicUrl) await writeOutput(output, `public${url}`, PNG.sync.write(image));
            assets.set(hash, { url, hash, width: image.width, height: image.height, sources: [] });
        }
        assets.get(hash).sources.push({ resource, file, ...(provenance ? { provenance } : {}) });
        return assets.get(hash).url;
    }
}

async function sourceFiles(root, folder, extension) {
    const entries = await readdir(join(root, folder), { recursive: true, withFileTypes: true }).catch((error) => {
        if (error.code === 'ENOENT') return [];
        throw error;
    });
    return entries
        .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(extension))
        .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
        .sort();
}

async function readSource(root, file) {
    const content = await readFile(join(root, file));
    try {
        return new TextDecoder('utf-8', { fatal: true }).decode(content);
    } catch {
        return new TextDecoder('gb18030').decode(content);
    }
}

function resourcePath(value) {
    return value?.replaceAll('\\', '/').replace(/^\/+/, '').toLowerCase() ?? '';
}

function sha256(value) {
    return createHash('sha256').update(value).digest('hex');
}

function formatJson(value) {
    return `${JSON.stringify(value, null, 4)}\n`;
}

async function writeOutput(output, file, value) {
    const target = join(output, file);
    await mkdir(dirname(target), { recursive: true });
    const temporary = `${target}.${process.pid}.tmp`;
    await writeFile(temporary, value);
    await rename(temporary, target);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const [, , source, mediaFile] = process.argv.filter((arg) => arg !== '--with-wiki');
    if (!source) throw new Error('Cách dùng: node scripts/import-wiki-items.mjs <KiemTheAI> [media.json]');
    const media = JSON.parse(await readFile(mediaFile ?? new URL('./wiki-item-media.json', import.meta.url), 'utf8'));
    const wiki = process.argv.includes('--with-wiki') ? await loadWiki(resolve(source)) : undefined;
    console.log(await importWikiItems({ sourceRoot: resolve(source), outputRoot: appRoot, media, wiki }));
}
