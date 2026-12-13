import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import inventory from '../../database/content/progression/idle-inventory.v1.json' with { type: 'json' };
import equipment from '../../database/content/progression/idle-equipment.v1.json' with { type: 'json' };
import offers from '../../database/content/progression/idle-shop.v1.json' with { type: 'json' };
import wiki from '../../database/content/wiki/shops.json' with { type: 'json' };

test('shop covers ten slots per tier, consolidates Wiki variants and cannot profit from immediate resale', () => {
    const items = new Map(equipment.items.flatMap((item) => item.codes.map((code) => [code, item])));
    const wikiCodes = new Set(wiki.products.flatMap((p) => p.variants.map((v) => v.itemId)));
    const slots = new Set([
        'weapon',
        'helm',
        'armor',
        'belt',
        'boots',
        'cuff',
        'amulet',
        'ring',
        'necklace',
        'pendant',
    ]);
    const premium = new Set(
        [...wikiCodes].map((code) => items.get(code)).filter((item) => item && slots.has(item.slot)),
    );
    const basic = new Set();
    assert.equal(new Set(offers.map((o) => o.code)).size, offers.length);
    for (const offer of offers) {
        const meta = inventory[offer.code];
        assert.ok(meta && meta.icon === offer.icon && existsSync('public' + offer.icon), offer.code);
        assert.ok(Number.isSafeInteger(offer.price) && offer.price > 0);
        const item = items.get(offer.code);
        if (!item) {
            assert.equal(meta.kind, 'consumable');
            assert.equal(offer.effect, meta.effect);
            assert.ok(offer.effect > 0);
            continue;
        }
        assert.ok(offer.price * 10 > meta.price * 7);
        assert.equal(offer.level, 1 + (item.tier - 1) * 10);
        assert.equal(offer.slot, item.slot);
        assert.equal(offer.quality, item.quality);
        assert.ok(slots.has(item.slot));
        if (item.quality === 3) basic.add(item.slot + item.tier);
        else {
            assert.ok(wikiCodes.has(offer.code));
            assert.equal(offer.level, 91);
            assert.ok(premium.delete(item));
        }
    }
    assert.equal(basic.size, 100);
    assert.equal(premium.size, 0);
    assert.equal(offers.filter((item) => item.effect).length, 6);
});
