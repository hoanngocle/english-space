export type CollectionId = 'part-1' | 'part-2' | 'toeic';
export interface VocabularyLesson {
    id: string;
    number: number;
    title: string;
    meaning: string;
    image: string;
    collection: CollectionId;
    words: readonly (readonly [string, string])[];
}

export const collections: { id: CollectionId; label: string; heading: string }[] = [
    { id: 'part-1', label: 'Từ vựng Part 1', heading: 'Từ vựng Part 1' },
    { id: 'part-2', label: 'Từ vựng Part 2', heading: 'Từ vựng Part 2' },
    { id: 'toeic', label: '600 TOEIC', heading: 'General Business' },
];

export const lessons: VocabularyLesson[] = [
    {
        id: 'contracts',
        number: 1,
        title: 'Contracts',
        meaning: 'Hợp đồng',
        image: 'contracts',
        collection: 'toeic',
        words: [
            ['abide by', 'tuân thủ'],
            ['agreement', 'thỏa thuận'],
            ['assurance', 'sự bảo đảm'],
            ['cancellation', 'sự hủy bỏ'],
            ['determine', 'xác định'],
            ['engage', 'tham gia'],
            ['establish', 'thiết lập'],
            ['obligate', 'bắt buộc'],
            ['party', 'bên tham gia'],
            ['provision', 'điều khoản'],
            ['resolve', 'giải quyết'],
            ['specific', 'cụ thể'],
        ],
    },
    {
        id: 'marketing',
        number: 2,
        title: 'Marketing',
        meaning: 'Tiếp thị',
        image: 'marketing',
        collection: 'toeic',
        words: [
            ['attract', 'thu hút'],
            ['compare', 'so sánh'],
            ['competition', 'sự cạnh tranh'],
            ['consume', 'tiêu thụ'],
            ['convince', 'thuyết phục'],
            ['currently', 'hiện tại'],
            ['fad', 'xu hướng nhất thời'],
            ['inspiration', 'cảm hứng'],
            ['market', 'thị trường'],
            ['persuasion', 'sự thuyết phục'],
            ['productive', 'có năng suất'],
            ['satisfaction', 'sự hài lòng'],
        ],
    },
    {
        id: 'warranties',
        number: 3,
        title: 'Warranties',
        meaning: 'Bảo hành',
        image: 'warranties',
        collection: 'toeic',
        words: [
            ['characteristic', 'đặc điểm'],
            ['consequence', 'hệ quả'],
            ['consider', 'cân nhắc'],
            ['cover', 'bao gồm'],
            ['expiration', 'sự hết hạn'],
            ['frequently', 'thường xuyên'],
            ['imply', 'ngụ ý'],
            ['promise', 'lời hứa'],
            ['protect', 'bảo vệ'],
            ['reputation', 'danh tiếng'],
            ['require', 'yêu cầu'],
            ['variety', 'sự đa dạng'],
        ],
    },
    {
        id: 'negotiation',
        number: 4,
        title: 'Negotiation',
        meaning: 'Đàm phán',
        image: 'negotiation',
        collection: 'toeic',
        words: [
            ['alternative', 'phương án thay thế'],
            ['bargain', 'thương lượng'],
            ['compromise', 'thỏa hiệp'],
            ['concession', 'sự nhượng bộ'],
            ['cooperation', 'sự hợp tác'],
            ['deadline', 'hạn chót'],
            ['dispute', 'tranh chấp'],
            ['offer', 'đề nghị'],
            ['proposal', 'đề xuất'],
            ['settle', 'dàn xếp'],
            ['strategy', 'chiến lược'],
            ['terms', 'các điều kiện'],
        ],
    },
    {
        id: 'customer-service',
        number: 5,
        title: 'Customer Service',
        meaning: 'Chăm sóc khách hàng',
        image: 'customer-service',
        collection: 'toeic',
        words: [
            ['accommodate', 'đáp ứng'],
            ['assistance', 'sự hỗ trợ'],
            ['complaint', 'lời phàn nàn'],
            ['courteous', 'lịch sự'],
            ['customer', 'khách hàng'],
            ['feedback', 'phản hồi'],
            ['inquiry', 'yêu cầu thông tin'],
            ['loyalty', 'sự trung thành'],
            ['refund', 'hoàn tiền'],
            ['replacement', 'sự thay thế'],
            ['respond', 'phản hồi'],
            ['support', 'hỗ trợ'],
        ],
    },
    {
        id: 'part-1-lesson-1',
        number: 1,
        title: 'Lesson 1',
        meaning: 'Tủ trưng bày và mua sắm',
        image: 'contracts',
        collection: 'part-1',
        words: [
            ['display case', 'tủ trưng bày'],
            ['purchase', 'mua hàng'],
            ['switch off', 'tắt'],
        ],
    },
    {
        id: 'part-1-lesson-2',
        number: 2,
        title: 'Lesson 2',
        meaning: 'Máy tính và siêu thị',
        image: 'marketing',
        collection: 'part-1',
        words: [
            ['computer system', 'hệ thống máy tính'],
            ['technician', 'kỹ thuật viên'],
            ['supermarket', 'siêu thị'],
        ],
    },
    {
        id: 'part-2-lesson-3',
        number: 3,
        title: 'Lesson 3',
        meaning: 'Hội thảo và giao thông',
        image: 'warranties',
        collection: 'part-2',
        words: [
            ['seminar', 'hội thảo'],
            ['bottom', 'phần dưới cùng'],
            ['road construction', 'thi công đường'],
        ],
    },
];

export function normalizeSearch(value: string) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[đĐ]/g, 'd')
        .toLowerCase()
        .trim();
}

export function matchesLesson(lesson: VocabularyLesson, query: string) {
    const text = [lesson.title, lesson.meaning, ...lesson.words.flat()].join(' ');
    return normalizeSearch(text).includes(normalizeSearch(query));
}
