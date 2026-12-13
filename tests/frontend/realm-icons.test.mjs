import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../../public/realm-icons/', import.meta.url);
const { realms } = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
const progression = JSON.parse(await readFile('database/content/progression/level-realms.v5.json', 'utf8'));

test('realm keys select the right artwork even when progression skips a realm', () => {
    const byKey = new Map(realms.map((realm) => [realm.key, realm]));
    assert.equal(byKey.size, 32);
    for (const { key, name } of progression.realms) {
        assert.equal(byKey.get(key)?.name, name);
    }
});

test('only mortals have no artwork, all other realms have both animations and a still', async () => {
    for (const { key, webp80, webp256, png } of realms) {
        if (key === 'mortal') {
            assert.deepEqual([webp80, webp256, png], [null, null, null]);
            continue;
        }
        assert.equal(png, `png-256/${key}.png`);
        const still = await readFile(new URL(png, root));
        assert.equal(still.toString('ascii', 1, 4), 'PNG');
        assert.equal(still.readUInt32BE(16), 256);
        assert.equal(still.readUInt32BE(20), 256);
        for (const [size, file] of [
            [80, webp80],
            [256, webp256],
        ]) {
            assert.equal(file, `webp-${size}/${key}.webp`);
            const image = await readFile(new URL(file, root));
            assert.equal(image.toString('ascii', 8, 16), 'WEBPVP8X');
            assert.ok(image[20] & 0x02, `${file} must be animated`);
            assert.equal(image.readUIntLE(24, 3) + 1, size);
            assert.equal(image.readUIntLE(27, 3) + 1, size);
        }
    }
});
