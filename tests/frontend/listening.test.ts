import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { EssentialLesson } from '../../resources/js/lib/essential/types.ts';
import { listeningProgress } from '../../resources/js/lib/essential/listening.ts';
import { savePractice } from '../../resources/js/lib/learning/save-practice.ts';

const lessons: EssentialLesson[] = JSON.parse(
    readFileSync(new URL('../../database/content/essential/book.json', import.meta.url), 'utf8'),
);

void test('Every Listening lesson has four parts with distinct question IDs and one complete answer sheet', () => {
    for (const lesson of lessons) {
        const parts = lesson.sections.listening.units;
        assert.equal(parts.length, 4);
        const answers: Record<string, string> = {};
        for (const [index, part] of parts.entries()) {
            assert.equal(part.id, `${lesson.slug}-listening-${index + 1}`);
            const before = listeningProgress(parts, part.id, answers, null);
            assert.equal(before.currentComplete, false);
            assert.equal(before.completed, index);
            for (const q of part.questions) {
                assert.equal(answers[q.id], undefined);
                answers[q.id] = q.answer;
            }
            const after = listeningProgress(parts, part.id, answers, null);
            assert.equal(after.next?.id, parts[index + 1]?.id);
            assert.equal(after.completed, index + 1);
            assert.equal(after.currentComplete, true);
        }
        assert.equal(Object.keys(answers).length, 9);
    }
});
void test('Listening wraps to skipped parts and retries only missed questions', () => {
    const parts = lessons[0].sections.listening.units;
    const progress = listeningProgress(parts, parts[3].id, { '7': 'A', '8': 'B', '9': 'A' }, null);
    assert.equal(progress.completed, 1);
    assert.equal(progress.next?.id, parts[0].id);
    const retry = listeningProgress(parts, parts[3].id, { '8': 'A' }, ['2', '8']);
    assert.deepEqual(
        retry.questions.map((q) => q.id),
        ['2', '8'],
    );
    assert.equal(retry.next?.id, parts[1].id);
});
void test('Listening retries a failed connection with the same full submission', async () => {
    const parts = lessons[0].sections.listening.units;
    const payload = {
        id: 'listening-replay',
        unitId: 'essential-01-listening',
        durationMs: 5000,
        answers: Object.fromEntries(parts.flatMap((p) => p.questions.map((q) => [q.id, q.answer]))),
    };
    const sent: unknown[] = [];
    await savePractice(payload, async (url, init) => {
        assert.equal(url, '/api/essential');
        sent.push(init?.body);
        if (sent.length === 1) return new Response(null, { status: 504 });
        return Response.json({ ...payload, results: [] });
    });
    assert.deepEqual(sent, [JSON.stringify(payload), JSON.stringify(payload)]);
});
