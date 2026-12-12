import { createInertiaApp, router } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import '../../resources/css/app.css';
import fixture from 'virtual:ui-fixture-data';
import VocabularyLesson from '../../resources/js/pages/Vocabulary/Lesson';
import VocabularyIndex from '../../resources/js/pages/Vocabulary/Index';
import AdminUsers from '../../resources/js/pages/Admin/Users';
import AchievementsIndex from '../../resources/js/pages/Achievements/Index';
import ExamPractice from '../../resources/js/pages/Exams/Practice';
import Welcome from '../../resources/js/pages/Welcome';

const screen = new URLSearchParams(location.search).get('screen') ?? 'vocabulary';
const pages = {
    vocabulary: VocabularyLesson,
    history: VocabularyLesson,
    library: VocabularyIndex,
    admin: AdminUsers,
    achievements: AchievementsIndex,
    exam: ExamPractice,
    expired: ExamPractice,
    home: Welcome,
};
const component = screen in pages ? (screen as keyof typeof pages) : 'vocabulary';
const progression = {
    level: 12,
    totalExp: 3700,
    realmName: 'Trúc Cơ',
    realmKey: 'fixture',
    stageName: 'Sơ Kỳ',
    currentLevelExp: 130,
    expToNextLevel: 300,
    progressPercent: 30,
    isMaxLevel: false,
};
const props = {
    ...fixture,
    navigation: fixture.lessons.filter((lesson) => lesson.source === 'essential'),
    ...(screen === 'history' && {
        lesson: fixture.firstLesson,
        navigation: fixture.lessons.filter((lesson) => lesson.source !== 'essential'),
        sections: null,
        initialTab: 'history' as const,
    }),
    auth: { user: { id: 'fixture-admin', name: 'Admin', email: 'admin@example.com', role: 'admin' } },
    completion: { 'essential-01': { learned: 10, percent: 83, completed: true } },
    today: '2026-12-11',
    part: 5,
    progression,
    data: {
        current: 3,
        longest: 7,
        activeDays: 8,
        totalSessions: 12,
        today: '2026-12-11',
        days: ['2026-12-09', '2026-12-10', '2026-12-11'],
        collection: {
            counts: { sessions: 12, lessons: 3, streak: 7, words: 20, tests: 5, perfect: 1, days: 8 },
            awards: { 'sessions:1': '2026-12-09', 'sessions:10': '2026-12-10', 'streak:3': '2026-12-11' },
        },
    },
};
if (screen === 'expired') {
    localStorage.setItem(
        'ets-2024:fixture-admin:1:5',
        JSON.stringify({
            id: 'fixture-expired',
            startedAt: Date.now() - 7200001,
            deadline: Date.now() - 1,
            answers: {},
            marked: [],
        }),
    );
}
document.getElementById('app')!.dataset.page = JSON.stringify({
    component,
    props,
    url: location.pathname + location.search,
    version: 'fixture',
    clearHistory: false,
    encryptHistory: false,
});
// This separate fixture server has no Laravel routes; state updates stay within the fixture.
Object.assign(router, { reload() {} });
void createInertiaApp({
    page: {
        component,
        props: { ...props, errors: {} },
        url: location.pathname + location.search,
        version: 'fixture',
        clearHistory: false,
        encryptHistory: false,
        rescuedProps: [],
        flash: {},
        rememberedState: {},
    },
    resolve: (name) => pages[name as keyof typeof pages],
    setup({ el, App, props }) {
        createRoot(el).render(
            <>
                <p style={{ padding: 8, background: '#e9e8cf', position: 'relative', zIndex: 100, fontSize: 12 }}>
                    UI fixtures — dữ liệu kiểm tra, không kết nối tài khoản hoặc kết quả thật.
                </p>
                <App {...props} />
            </>,
        );
    },
});
