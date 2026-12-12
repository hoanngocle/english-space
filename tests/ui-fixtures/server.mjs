import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const read = (file) => JSON.parse(readFileSync(`database/content/${file}`, 'utf8'));
const books = read('essential/book.json');
const original = read('vocabulary/lessons.json');
const tests = read('ets-2024/tests.json');
const source = books[0];
const unit = ({ passageTranslation: _translation, questions, ...rest }) => ({
    ...rest,
    questions: questions.map(({ id, label, choices, prompt, choiceTexts }) => ({
        id,
        label,
        choices,
        prompt,
        choiceTexts,
    })),
});
const { sections: _sections, ...lesson } = source;
lesson.wordFamilies = source.sections.families.units.flatMap((unit) => unit.wordFamilies ?? []);
const sections = Object.fromEntries(
    Object.entries(source.sections).map(([key, section]) => [key, { ...section, units: section.units.map(unit) }]),
);
const test = tests[0];
const publicTest = {
    ...test,
    parts: test.parts.map((part) => ({
        ...part,
        groups: part.groups.map(({ transcript: _transcript, ...group }) => ({
            ...group,
            questions: group.questions.map(({ answer: _answer, ...question }) => ({
                ...question,
                prompt: part.number <= 2 ? '' : question.prompt,
                choices: question.choices.map((choice) => ({ ...choice, text: part.number <= 2 ? '' : choice.text })),
            })),
        })),
    })),
};
const lessons = [...original, ...books].map((lesson) => ({
    slug: lesson.slug,
    title: lesson.title,
    number: lesson.number,
    source: lesson.source,
    group: lesson.group,
    groupTitle: lesson.groupTitle,
    sourceLabel: lesson.source === 'essential' ? 'Essential Word' : '',
    count: lesson.words.length,
    preview: [],
    searchText: '',
}));
const fixture = {
    lesson,
    firstLesson: original[0],
    sections,
    test: publicTest,
    lessons,
    catalog: {
        lessons: lessons.length,
        words: lessons.reduce((sum, lesson) => sum + lesson.count, 0),
        tests: tests.length,
        questionsPerTest: 200,
    },
};
const server = await createServer({
    configFile: false,
    server: { host: '127.0.0.1', port: 8090, strictPort: true },
    plugins: [
        react(),
        tailwindcss(),
        {
            name: 'isolated-ui-fixtures',
            resolveId(id) {
                if (id === 'virtual:ui-fixture-data') return '\0ui-fixture-data';
            },
            load(id) {
                if (id === '\0ui-fixture-data') return `export default ${JSON.stringify(fixture)}`;
                if (id.replaceAll('\\', '/').endsWith('/resources/js/lib/learning/request.ts')) {
                    return readFileSync('tests/ui-fixtures/service.txt', 'utf8');
                }
            },
        },
    ],
});
await server.listen();
server.printUrls();
