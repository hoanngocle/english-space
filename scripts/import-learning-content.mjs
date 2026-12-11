import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';

const source = resolve(process.argv[2] ?? '../toeic-training-old');
const destination = resolve('.');
const files = [
    'data/vocabulary/lessons.json',
    'data/vocabulary/examples.json',
    'data/essential/book.json',
    'data/grammar/book.json',
    'data/ets-2024/tests.json',
];
const assets = new Set();
function collect(value) {
    if (typeof value === 'string' && /^\/(essential|audio|ets-2024)\//.test(value)) {
        assets.add(value);
    } else if (Array.isArray(value)) {
        value.forEach(collect);
    } else if (value && typeof value === 'object') {
        Object.values(value).forEach(collect);
    }
}
for (const file of files) {
    const content = readFileSync(resolve(source, file));
    const target = resolve(destination, file.replace(/^data\//, 'database/content/'));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
    collect(JSON.parse(content));
}
const imported = [];
const missing = [];
for (const asset of [...assets].sort((a, b) => a.localeCompare(b))) {
    const file = resolve(source, `public${asset}`);
    if (!file.startsWith(resolve(source, 'public') + sep)) {
        throw new Error(`Invalid asset path: ${asset}`);
    }
    if (!existsSync(file)) {
        missing.push(asset);
        continue;
    }
    const target = resolve(destination, `public${asset}`);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(file, target);
    imported.push({ path: asset, sha256: createHash('sha256').update(readFileSync(file)).digest('hex') });
}
mkdirSync('public/learning', { recursive: true });
writeFileSync(
    'public/learning/manifest.json',
    JSON.stringify(
        {
            source: 'toeic-training-old',
            importedAt: '2026-12-11',
            contentFiles: files,
            assets: imported,
            missing,
            reusedArtwork: [
                '/vocabulary-history/assets/lesson-landscape.webp',
                '/cultivation-home/assets/panel-frame.webp',
                '/cultivation-home/assets/ornament-cloud.webp',
                '/vocabulary/assets/',
            ],
        },
        null,
        4,
    ) + '\n',
);
console.log(`Imported ${files.length} content files, ${imported.length} assets; ${missing.length} missing assets.`);
