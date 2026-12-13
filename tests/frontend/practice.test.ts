import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
    gradeAnswer,
    meanings,
    makeQuestions,
    normalizeAnswer,
    withWordFamilies,
} from '../../resources/js/lib/learning/practice.ts';
import type { EssentialLesson } from '../../resources/js/lib/essential/types.ts';
const lessons = JSON.parse(
    readFileSync(new URL('../../database/content/vocabulary/lessons.json', import.meta.url), 'utf8'),
);

void test('Writing accepts a listed meaning, optional annotations and normalized case/spacing, not partial or accentless answers', () => {
    const word = { id: 1, spokenText: 'cash register', meaning: 'máy tính tiền (ở quầy thu ngân), quầy thu ngân' };
    assert.equal(gradeAnswer(word, 'en-vi', '  MÁY   TÍNH TIỀN. '), true);
    assert.equal(gradeAnswer(word, 'en-vi', 'quầy thu ngân'), true);
    assert.equal(gradeAnswer(word, 'en-vi', 'may tinh tien'), false);
    assert.equal(gradeAnswer(word, 'en-vi', 'tiền'), false);
    assert.equal(gradeAnswer(word, 'vi-en', ' CASH REGISTER '), true);
    assert.equal(gradeAnswer(word, 'vi-en', ''), false);
    assert.deepEqual(meanings('cởi ra (quần áo, giày dép), tháo ra'), ['cởi ra', 'tháo ra']);
});

void test('Every lesson generates 20 unique mixed questions with four unambiguous choices', () => {
    for (const lesson of lessons) {
        for (let run = 0; run < 3; run++) {
            const questions = makeQuestions(lesson.words);
            assert.equal(questions.length, 20);
            assert.equal(new Set(questions.map((q) => q.wordId)).size, 20);
            assert.equal(questions.filter((q) => q.direction === 'en-vi').length, 10);
            for (const q of questions) {
                assert.equal(q.choices.length, 4);
                assert.equal(new Set(q.choices).size, 4);
                const word = lesson.words.find((w: { id: number }) => w.id === q.wordId);
                assert.equal(q.choices.filter((choice) => gradeAnswer(word, q.direction, choice)).length, 1);
            }
        }
    }
});

void test('Retry questions include only requested words and handle a single wrong word', () => {
    const questions = makeQuestions(lessons[1].words, [3]);
    assert.equal(questions.length, 1);
    assert.equal(questions[0].wordId, 3);
    assert.equal(questions[0].choices.length, 4);
});

void test('Writing accepts each listed meaning with its explanatory parentheses intact', () => {
    const word = { id: 1, spokenText: 'turn up', meaning: 'xuất hiện, tăng lên (âm lượng, nhiệt độ)' };
    assert.equal(gradeAnswer(word, 'en-vi', 'tăng lên (âm lượng, nhiệt độ)'), true);
    assert.equal(gradeAnswer(word, 'en-vi', 'tăng lên'), true);
    assert.equal(gradeAnswer(word, 'en-vi', 'nhiệt độ'), false);
});

void test('Typing generates balanced questions without exposing choices, even for a small vocabulary', () => {
    const words = lessons[0].words.slice(0, 2);
    const questions = makeQuestions(words, undefined, 'typing');
    assert.equal(questions.length, 2);
    assert.equal(questions.filter((q) => q.direction === 'en-vi').length, 1);
    for (const question of questions) {
        assert.deepEqual(question.choices, []);
        const word = words.find((word: { id: number }) => word.id === question.wordId);
        assert.equal(question.prompt, question.direction === 'en-vi' ? word.spokenText : word.meaning);
    }
    const retry = makeQuestions(words, [words[1].id], 'typing');
    assert.deepEqual(
        retry.map((q) => q.wordId),
        [words[1].id],
    );
    assert.deepEqual(retry[0].choices, []);
});

void test('Essential practice includes the same unique family forms as the lesson list', () => {
    const essentialLessons: EssentialLesson[] = JSON.parse(
        readFileSync(new URL('../../database/content/essential/book.json', import.meta.url), 'utf8'),
    );
    for (const lesson of essentialLessons) {
        const familyRows = lesson.sections.families.units.flatMap((unit) => unit.wordFamilies ?? []);
        const words = withWordFamilies(lesson.words, familyRows);
        assert.deepEqual(words.slice(0, lesson.words.length), lesson.words);
        const expectedTerms = new Set([
            ...lesson.words.map((word) => normalizeAnswer(word.spokenText)),
            ...familyRows.map((row) => normalizeAnswer(row.word)),
        ]);
        assert.deepEqual(
            words.map((word) => normalizeAnswer(word.spokenText)),
            [...expectedTerms],
        );
        const familyWords = words.slice(lesson.words.length);
        for (const word of familyWords) {
            const row = familyRows[word.id - 1001];
            assert.equal(word.term, row.word);
            assert.equal(word.pronunciation, row.pronunciation);
            assert.deepEqual(word.example, { english: row.example, vietnamese: row.translation });
        }
        for (const format of ['multiple-choice', 'typing'] as const) {
            const questions = makeQuestions(words, undefined, format);
            assert.equal(questions.length, Math.min(20, words.length));
            assert.ok(questions.some((question) => familyWords.some((word) => word.id === question.wordId)));
        }
    }
});
