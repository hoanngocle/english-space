import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import {
    counters,
    currencies,
    filterProducts,
    guides,
    price,
    products,
} from '../../resources/js/pages/Wiki/shop-catalog.ts';

void test('Wiki shop groups preserve all offer IDs, artwork, counters and payment guides', () => {
    assert.equal(counters.length, 19);
    assert.ok(counters.every((c) => c.count && c.icon));
    assert.equal(products.length, 569);
    assert.equal(
        counters.reduce((sum, c) => sum + c.count, 0),
        products.length,
    );
    assert.equal(guides.length, 7);
    for (const id of currencies.keys()) assert.ok(guides.some((g) => g.id === id));
    const keys = new Set<string>();
    for (const product of products) {
        assert.ok(existsSync('public' + product.icon));
        assert.ok(product.variants.length);
        for (const variant of product.variants) {
            assert.ok(variant.key.startsWith(product.shopId + ':'));
            assert.ok(!keys.has(variant.key));
            keys.add(variant.key);
        }
    }
    assert.equal(keys.size, 1008);
});

void test('shop search combines unaccented terms, counters, exchange currency and variant codes', () => {
    assert.equal(filterProducts('the tich luy', '210', '').length, 15);
    assert.equal(filterProducts('', '', '18,1,476,1').length, 153);
    assert.equal(filterProducts('', '210', '18,1,476,1').length, 0);
    const [hat] = filterProducts('5267', '213', '');
    assert.equal(hat.variants.length, 5);
    assert.equal(filterProducts('4,9,1058,10', '213', '')[0].key, hat.key);
    const [seal] = filterProducts('4932 chien than', '204', '');
    assert.equal(seal.amount, 100);
    assert.ok(seal.conditions.includes('Hạn dùng 7 ngày'));
    assert.equal(filterProducts('khongtimthay', '', '').length, 0);
});

void test('missing or conflicting prices are not presented as free products', () => {
    assert.equal(price({ amount: null, priceOptions: [] }), 'Chưa rõ giá');
    assert.equal(price({ amount: null, priceOptions: [{ amount: 80 }, { amount: 40 }, { amount: 80 }] }), '40 / 80');
});
