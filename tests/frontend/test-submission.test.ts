import test from 'node:test';
import assert from 'node:assert/strict';
import { savePractice } from '../../resources/js/lib/learning/save-practice.ts';
import { previewTest } from '../../resources/js/lib/learning/practice.ts';
import type { SaveRequest } from '../../resources/js/lib/learning/types.ts';

const payload: SaveRequest = {
    id: 'essential-test-03',
    lesson: 'essential-03',
    mode: 'test',
    durationMs: 1500,
    answers: [
        { wordId: 1, direction: 'en-vi', answer: 'đặc điểm' },
        { wordId: 2, direction: 'vi-en', answer: 'wrong' },
    ],
};

void test('Test previews mixed answers without awarding EXP', () => {
    const preview = previewTest(
        [
            { id: 1, spokenText: 'characteristic', meaning: 'đặc điểm, đặc trưng' },
            { id: 2, spokenText: 'protect', meaning: 'bảo vệ' },
        ],
        payload.answers,
    );
    assert.equal(preview.score, 1);
    assert.equal(preview.results[1].expected, 'protect');
    assert.equal('reward' in preview, false);
});
void test('Test retries a gateway timeout with the same attempt and answers', async () => {
    const bodies: unknown[] = [];
    const result = await savePractice(payload, async (_url, init) => {
        bodies.push(init?.body);
        if (bodies.length === 1) return new Response('Gateway Timeout', { status: 504 });
        return Response.json({ id: payload.id, results: [], score: 1 });
    });
    assert.deepEqual(bodies, [JSON.stringify(payload), JSON.stringify(payload)]);
    assert.equal(result.score, 1);
});
void test('Test exposes validation errors without resubmission', async () => {
    let calls = 0;
    await assert.rejects(
        savePractice(payload, async () => {
            calls++;
            return Response.json({ message: 'Invalid answer' }, { status: 422 });
        }),
        /Invalid answer/,
    );
    assert.equal(calls, 1);
});
void test('Test stops after one automatic network retry and offers manual saving', async () => {
    let calls = 0;
    await assert.rejects(
        savePractice(payload, async () => {
            calls++;
            throw new TypeError('Failed to fetch');
        }),
        /thử lưu lại/,
    );
    assert.equal(calls, 2);
});
