export const assetPath = '/cultivation-home/assets/';

export const skillPaths = {
    vocabulary: '/tu-vung',
    grammar: '/ngu-phap',
    ets: '/luyen-de',
} as const;

export const skills = [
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
            { icon: 'icon-book.webp', label: '74 bài học', green: true },
            { icon: 'icon-layers.webp', label: '1670 từ' },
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
            { icon: 'icon-headphones.webp', label: '10 đề' },
            { icon: 'icon-layers.webp', label: '200 câu / đề' },
        ],
        action: 'Luyện đề ngay',
    },
] as const;

export type Skill = (typeof skills)[number];
