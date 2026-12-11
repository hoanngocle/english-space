export const assetPath = '/cultivation-home/assets/';

export const skillPaths = {
    vocabulary: '/tu-vung',
    grammar: '/ngu-phap',
    ets: '/luyen-de',
} as const;

export interface CatalogStats {
    lessons: number;
    words: number;
    tests: number;
    questionsPerTest: number | null;
}
export const getSkills = (catalog: CatalogStats) =>
    [
        {
            id: 'vocabulary',
            href: skillPaths.vocabulary,
            title: 'Từ Vựng',
            english: 'Vocabulary',
            image: 'skill-vocabulary.webp',
            imageAlt: 'Quyển bí kíp từ vựng xanh ngọc',
            imageClass: 'book-art',
            width: 1113,
            height: 1019,
            badges: [
                { icon: 'icon-book.webp', label: `${catalog.lessons} bài học`, green: true },
                { icon: 'icon-layers.webp', label: `${catalog.words} từ` },
            ],
            action: 'Xem các bài học',
        },
        {
            id: 'grammar',
            href: skillPaths.grammar,
            title: 'Ngữ Pháp',
            english: 'Grammar',
            image: 'skill-grammar.webp',
            imageAlt: 'Cuộn ngữ pháp cùng bút lông',
            imageClass: 'scroll-art',
            width: 1062,
            height: 1030,
            badges: [
                { icon: 'icon-book.webp', label: 'Ngữ pháp TOEIC', green: true },
                { icon: 'icon-flask.webp', label: 'Lý thuyết & luyện tập' },
            ],
            action: 'Xem các bài học',
        },
        {
            id: 'ets',
            href: skillPaths.ets,
            title: 'TOEIC 2024',
            english: 'Listening & Reading',
            image: 'skill-portal.webp',
            imageAlt: 'Cổng thử thách luyện đề TOEIC',
            imageClass: 'portal-art',
            width: 1159,
            height: 1135,
            badges: [
                { icon: 'icon-headphones.webp', label: `${catalog.tests} đề` },
                {
                    icon: 'icon-layers.webp',
                    label: catalog.questionsPerTest ? `${catalog.questionsPerTest} câu / đề` : 'Listening & Reading',
                },
            ],
            action: 'Luyện đề ngay',
        },
    ] as const;

export type Skill = ReturnType<typeof getSkills>[number];
