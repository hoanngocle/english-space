import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readingBlocks } from '../../resources/js/lib/essential/reading-layout.ts';

const lessons = JSON.parse(readFileSync('database/content/essential/book.json', 'utf8'));
const units = lessons[0].sections.reading.units;

void test('Part 6 reflows scanned prose while keeping its headings and numbered blanks', () => {
    const blocks = readingBlocks(units[1].readingPassage).flat();
    assert.equal(blocks[0], 'Rental Property for Everyone');
    assert.ok(blocks.some((block) => block.includes('house to rent')));
    assert.ok(blocks.includes('Leases'));
    for (const id of [16, 17, 18]) assert.ok(blocks.join(' ').includes(`[${id}] ____`));
});

void test('Part 7 preserves letter fields and questionnaire sections while reflowing the body', () => {
    const sections = readingBlocks(units[2].readingPassage);
    assert.deepEqual(sections[0].slice(0, 3), ['Santos Office Cleaners', '112 Main St.', 'Windsor, Ontario']);
    assert.ok(sections[0].some((block) => block.includes('your cleaning service contract')));
    assert.ok(sections[0].includes('Sincerely,'));
    assert.ok(sections[1].includes('☒ single office'));
    assert.ok(sections[2].includes('Frequency of service:'));
});

void test('Layout preserves every word, blank and checkbox across the reading catalog', () => {
    for (const lesson of lessons) {
        for (const unit of lesson.sections.reading.units) {
            if (!unit.readingPassage) continue;
            assert.equal(
                readingBlocks(unit.readingPassage).flat().join(' ').replace(/\s+/g, ' ').trim(),
                unit.readingPassage.replace(/\s+/g, ' ').trim(),
                unit.id,
            );
        }
    }
});

void test('Short scan lines never split a letter body mid-sentence', () => {
    const unit = lessons[2].sections.reading.units[2];
    const blocks = readingBlocks(unit.readingPassage).flat();
    const body = blocks.find((block) => block.startsWith('We received the defective toaster'));
    assert.ok(body?.includes('such an arrangement would be satisfactory to you.'));
    assert.ok(
        body?.includes("Please don't hesitate to contact me if you have any questions. We appreciate your business."),
    );
    assert.ok(blocks.includes('Sincerely,'));
    assert.ok(blocks.includes('Matthew Bodine'));
});

void test('Prose reflows regardless of scan line length', () => {
    assert.deepEqual(
        readingBlocks(
            'Dear Alex,\nThis is a fairly long sentence that was wrapped in the scan\nwith a short ending.\nPlease contact us if you have any\nquestions. We appreciate your business.\nSincerely,\nCustomer Service',
        ),
        [
            [
                'Dear Alex,',
                'This is a fairly long sentence that was wrapped in the scan with a short ending. Please contact us if you have any questions. We appreciate your business.',
                'Sincerely,',
                'Customer Service',
            ],
        ],
    );
});
