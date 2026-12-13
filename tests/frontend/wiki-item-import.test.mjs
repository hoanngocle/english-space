import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { PNG } from 'pngjs';
import { importWikiItems } from '../../scripts/import-wiki-items.mjs';

await test('imports two image roles, exact duplicates, source variants and static Lua data', async (t) => {
    const root = await mkdtemp(join(tmpdir(), 'wiki-item-import-'));
    t.after(() => rm(root, { recursive: true, force: true }));
    const sourceRoot = join(root, 'source');
    const outputRoot = join(root, 'output');
    const client = 'Client/setting/item/001/other/scriptitem.txt';
    const server = `Server/gameserver/${client.slice('Client/'.length)}`;
    const header = 'Name\tGenre\tDetailType\tParticularType\tLevel\tIcon\tView\tClassName\tReqLevel\tPrice';
    const rows = [
        ['Túi đồng', 18, 1, 1, 1, 'old1.spr', 'view1.spr', 'coins', 10, 20],
        ['Tu\u0301i đô\u0300ng ', 18, 1, 2, 1, 'old2.spr', 'view2.spr', '', 20, 30],
        ['Túi đồng', 18, 1, 3, 1, 'new.spr', 'view1.spr', '', '', 30],
        ['Túi bạc', 18, 1, 4, 1, 'old1.spr', 'view1.spr', '', '', 30],
        ['Chưa tìm được ảnh', 18, 1, 5, 1, '', 'missing-view.spr', '', '', 30],
        ['Chỉ có icon', 18, 1, 6, 1, 'old1.spr', '', '', '', 30],
    ];

    async function put(path, contents) {
        const target = join(sourceRoot, path);
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, contents);
    }

    function png(size, color, deflateLevel) {
        const image = new PNG({ width: size, height: size });
        for (let index = 0; index < image.data.length; index += 4) {
            image.data.set([...color, 255], index);
        }
        return PNG.sync.write(image, { deflateLevel });
    }

    await put(client, `${header}\n${rows.map((row) => row.join('\t')).join('\n')}\n`);
    await put(server, `${header}\n${[...rows[0].slice(0, -1), 25].join('\t')}\n`);
    await put(
        'Client/setting/item/001/equip/general/horse.txt',
        `${header}\tMagicName1\tMagicLevel1\n` +
            'Thú mẫu\t1\t12\t20\t1\tmount.spr\tview1.spr\t\t10\t30\tfastwalkrun_p\t2\n',
    );
    await put(
        'Client/setting/item/001/magic/magicattrib.txt',
        'MagicName\tLevel\tMA1Min\tMA1Max\tMA2Min\tMA2Max\nfastwalkrun_p\t2\t12\t15\t0\t0\n',
    );
    await put(
        'Server/gameserver/setting/item/001/other/randomitem.txt',
        'ClassParamID\tProbability\tName\tGenre\tDetailType\tParticularType\tLevel\tAmount\n' +
            '7\t250\tTên nhận thưởng\t18\t1\t1\t1\t2\n7\t100\tBạc khóa\t\t\t\t\t\n',
    );
    await put(
        'Server/gameserver/script/item/class/coins.lua',
        'local item = Item:GetClass("coins")\nlocal tbItemId = {18,1,1,1,0,0}\n' +
            'function item:OnUse()\n-- me.AddBindCoin(999)\nme.AddBindCoin(20000)\nme.AddExp(me.nLevel * 50)\nend\n',
    );
    await put('images/icon-a.png', png(3, [10, 20, 30], 0));
    await put('images/icon-b.png', png(3, [10, 20, 30], 9));
    await put('images/icon-c.png', png(3, [30, 20, 10], 9));
    await put('images/view-a.png', png(8, [10, 20, 30], 9));

    const media = [
        { resource: 'old1.spr', file: 'images/icon-a.png' },
        { resource: 'old2.spr', file: 'images/icon-b.png' },
        { resource: 'new.spr', file: 'images/icon-c.png' },
        { resource: 'view1.spr', file: 'images/view-a.png' },
        { resource: 'view2.spr', file: 'images/view-a.png' },
        { resource: 'missing-view.spr', file: 'images/missing.png' },
    ];
    const summary = await importWikiItems({ sourceRoot, outputRoot, media });
    const catalogPath = join(outputRoot, 'database/content/wiki/items.json');
    const original = await readFile(catalogPath, 'utf8');
    const { items } = JSON.parse(original);

    assert.equal(summary.rows, 8);
    assert.equal(summary.cards, 6);
    assert.equal(summary.variants, 7);
    assert.equal(summary.missingIcons, 2);
    assert.equal(summary.missingImages, 2);
    assert.equal(summary.publishedCards, 4);
    assert.equal(summary.missingMedia, 1);
    assert.equal(items.length, summary.publishedCards);
    assert.equal(summary.unresolvedLua, 1);
    assert.equal(summary.rewardRows, 1);

    const merged = items.find((item) => item.name === 'Túi đồng' && item.variants.length === 2);
    assert.ok(merged);
    assert.notEqual(merged.icon, merged.image);
    assert.equal(items.find((item) => item.name === 'Túi bạc').icon, merged.icon);
    assert.ok(items.every(({ name, icon }) => Boolean(icon) && name !== 'Chưa tìm được ảnh'));
    const iconOnly = items.find((item) => item.name === 'Chỉ có icon');
    assert.equal(iconOnly.icon, merged.icon);
    assert.equal(iconOnly.image, null);
    const originalVariant = merged.variants[0];
    assert.equal(originalVariant.code, '18,1,1,1');
    assert.deepEqual(
        originalVariant.definitions.map(({ facts }) => facts.Price),
        [25, 20],
    );
    assert.deepEqual(
        originalVariant.lua.map(({ value }) => value),
        [20000, null],
    );
    assert.equal(originalVariant.lua[0].source.line, 5);
    assert.equal(originalVariant.rewards[0].amount, 2);
    assert.equal(originalVariant.rewards[0].weight, 250);
    assert.ok(!items.some((item) => item.name === 'Thú mẫu'));
    assert.equal(items.find((item) => item.name === 'Túi bạc').variants[0].lua.length, 0);
    assert.deepEqual(await importWikiItems({ sourceRoot, outputRoot, media }), summary);
    assert.equal(await readFile(catalogPath, 'utf8'), original);
    const { assets } = JSON.parse(await readFile(join(outputRoot, 'public/wiki/items/manifest.json'), 'utf8'));
    assert.equal(assets.length, 3);
    const report = JSON.parse(await readFile(join(outputRoot, 'database/content/wiki/report.json'), 'utf8'));
    assert.deepEqual(report.unavailableMedia, [{ resource: 'missing-view.spr', file: 'images/missing.png' }]);

    const withoutArt = await importWikiItems({ sourceRoot, outputRoot, media: media.slice(0, 3) });
    assert.equal(withoutArt.publishedCards, 4);
    assert.ok(JSON.parse(await readFile(catalogPath, 'utf8')).items.every(({ icon, image }) => icon && image === null));

    const withoutMedia = await importWikiItems({ sourceRoot, outputRoot, media: [] });
    assert.equal(withoutMedia.publishedCards, 0);
    assert.deepEqual(JSON.parse(await readFile(catalogPath, 'utf8')).items, []);

    const folder = join(outputRoot, 'public/item-icons');
    await mkdir(folder, { recursive: true });
    await writeFile(join(folder, 'mount.png'), png(3, [10, 20, 30], 9));
    const icons = { '\\MOUNT.spr': '/item-icons/mount.png', 'old1.spr': '/item-icons/missing.png' };
    await writeFile(join(folder, 'manifest.json'), JSON.stringify({ icons }));
    const local = await importWikiItems({ sourceRoot, outputRoot, media: [] });
    assert.equal(local.publishedCards, 1);
    const [mount] = JSON.parse(await readFile(catalogPath, 'utf8')).items;
    assert.equal(mount.category, 'Thú cưỡi');
    assert.equal(mount.icon, '/item-icons/mount.png');
    assert.equal(mount.image, null);
    assert.equal(mount.variants[0].code, '1,12,20,1');
    assert.deepEqual(mount.variants[0].definitions[0].ranges[0].parameters, [
        [12, 15],
        [0, 0],
    ]);

    const code = '1,12,20,1';
    const offer = {
        itemId: code,
        templateSource: 'setting/item/001/other/scriptitem.txt:2',
        shop: 'Quầy mẫu',
        amount: 25,
    };
    const wiki = {
        cleanItemText: (name) => name,
        parseItemTable: () => [{ line: 2, id: code, descriptions: ['Tăng tốc độ di chuyển.'] }],
        summarizeItem: () => [],
        products: [
            offer,
            { ...offer, itemId: '18,1,1,1' },
            { ...offer, itemId: '18,1,1,1', templateSource: 'setting/item/001/other/scriptitem.txt:4' },
        ],
    };
    const enriched = await importWikiItems({ sourceRoot, outputRoot, media, wiki });
    assert.equal(enriched.shopOffers, 1);
    const catalog = JSON.parse(await readFile(catalogPath, 'utf8')).items;
    const variants = catalog.flatMap((item) => item.variants);
    assert.deepEqual(variants.find((v) => v.code === code).descriptions, ['Tăng tốc độ di chuyển.']);
    assert.equal(variants.find((v) => v.code === '18,1,1,1').shops[0].amount, 25);
    assert.equal(variants.find((v) => v.code === '18,1,2,1').shops, undefined);
});
