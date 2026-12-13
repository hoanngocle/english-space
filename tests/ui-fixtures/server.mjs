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
    equipment: equipmentFixture(),
    lesson,
    firstLesson: original[0],
    sections,
    test: publicTest,
    lessons,
    workshop: {
        level: 1,
        revision: 0,
        energy: 0,
        bottles: [
            {
                id: 1,
                count: 2,
                name: 'Tinh Khí Tán (500)',
                icon: '/item-icons/6fedff72a42ad91abdb5.png',
                effect: 500,
                locked: false,
            },
        ],
        recipes: [
            { id: 101, name: 'Đơn đao', group: 'weapon', level: 1, icon: '/item-icons/acf459cba362102d951e.png' },
            { id: 1, name: 'Thỏi đồng', group: 'material', level: 1, icon: '/item-icons/e22ddfcdf8ada3e8784b.png' },
            { id: 102, name: 'Quỷ Đầu Đao', group: 'weapon', level: 11, icon: null },
        ],
        initial: {
            cost: 30,
            base: 20,
            fits: true,
            locked: null,
            materials: [
                {
                    code: '22,1,1,1',
                    name: 'Đồng khoáng thạch [cấp1]',
                    count: 2,
                    have: 1,
                    icon: '/item-icons/7c227f3c14e4dd89aa9d.png',
                },
                {
                    code: '22,1,2,1',
                    name: 'Thỏi đồng',
                    count: 2,
                    have: 2,
                    icon: '/item-icons/e22ddfcdf8ada3e8784b.png',
                },
            ],
            outputs: [
                {
                    code: '2,1,2,1',
                    name: 'Đơn đao',
                    quality: 3,
                    chance: 80,
                    icon: '/item-icons/acf459cba362102d951e.png',
                },
                {
                    code: '2,1,182,1',
                    name: 'Đơn đao',
                    quality: 4,
                    chance: 20,
                    icon: '/item-icons/acf459cba362102d951e.png',
                },
            ],
        },
    },
    catalog: {
        lessons: lessons.length,
        words: lessons.reduce((sum, lesson) => sum + lesson.count, 0),
        tests: tests.length,
        questionsPerTest: 200,
    },
};
function equipmentFixture() {
    const { items, sets } = read('progression/idle-equipment.v1.json');
    const inventory = read('progression/idle-inventory.v1.json');
    const slots = ['weapon', 'helm', 'armor', 'belt', 'boots', 'cuff', 'amulet', 'ring', 'necklace', 'pendant'];
    const slotIcons = Object.fromEntries(
        slots.map((slot) => {
            const item = items.find((i) => i.slot === slot && i.tier === 1);
            return [slot, inventory[item.codes[0]].icon];
        }),
    );
    const stats = { health: 1000, attack: 104, defense: 57, power: 404 };
    return {
        revision: 1,
        level: 11,
        realm: 'Trúc Cơ',
        avatar: '/cultivation-home/assets/hero-character.webp',
        stats,
        slotIcons,
        sets,
        stoneTenths: 6000,
        full: false,
        crystals: Array.from({ length: 12 }, (_, i) => ({
            icon: inventory['18,1,1,' + (i + 1)].icon,
            count: i === 0 ? 5 : 0,
            locked: false,
        })),
        pieces: ['4,10,1,10', 'alt:4,7,2,10', '4,11,1,10', '2,1,2,1'].map((code, i) => {
            const { name, slot, quality, tier, set } = items.find((item) => item.codes.includes(code));
            const after = i === 2 ? { ...stats, health: 1041, attack: 111, power: 426 } : stats;
            return {
                name,
                slot,
                quality,
                tier,
                set: set ?? null,
                after,
                id: i + 1,
                icon: inventory[code].icon,
                requiredLevel: 1 + 10 * (tier - 1),
                equipped: i < 2,
                enhancement: 0,
                cap: 4,
                upgrade: {
                    spiritStones: 20,
                    crystalGrade: 1,
                    crystals: 1,
                    after: { ...after, power: after.power + 1 },
                },
            };
        }),
    };
}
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
