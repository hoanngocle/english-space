import { learningFetch } from '../../../lib/learning/request';
import { lessonCompletion } from '../../../lib/learning/completion';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode, KeyboardEvent } from 'react';
import type { Lesson, LessonWord } from '../catalog';
import type { LearningState } from '../../../lib/learning/types';
import { lazy, Suspense } from 'react';
import DeferredContent from '../../ui/deferred-content';
import type { EssentialTab, PublicBookSection } from '../../../lib/essential/types';
import { LoadingStatus } from '../../ui/loading';
import './workspace.css';

const FlashCards = lazy(() => import('./flash-cards'));
const Writing = lazy(() => import('./writing'));
const TestMode = lazy(() => import('./test-mode'));
const EssentialSection = lazy(() => import('../essential/section'));
const LessonHistory = lazy(() => import('./history'));

const practiceTabs = [
    ['list', 'Danh sách từ'],
    ['flashcard', 'Flash Card'],
    ['writing', 'Writing'],
    ['test', 'Test'],
] as const;
const bookTabs = [
    ['context', 'Words in Context'],
    ['reading', 'Reading'],
    ['listening', 'Listening'],
    ['review', 'Word Review'],
] as const;
type Tab = (typeof practiceTabs)[number][0] | (typeof bookTabs)[number][0] | 'history';
export default function PracticeWorkspace({
    lesson,
    studyWords,
    children,
    sections,
    initialTab,
}: {
    lesson: Lesson;
    studyWords: LessonWord[];
    children: ReactNode | ((state: LearningState | null, progressLoading: boolean) => ReactNode);
    sections?: Partial<Record<EssentialTab, PublicBookSection>>;
    initialTab?: 'history';
}) {
    const availableBookTabs = bookTabs.flatMap(([id, label]) => {
        const section = sections?.[id];
        return section?.units.length ? [{ id, label, section }] : [];
    });
    const tabs: readonly (readonly [Tab, string])[] = [
        ...practiceTabs,
        ...availableBookTabs.map(({ id, label }) => [id, label] as const),
        ['history', 'Lịch sử'],
    ];
    const [tab, setTab] = useState<Tab>(initialTab ?? 'list');
    const [progress, setProgress] = useState<LearningState | 'loading' | null>('loading');
    const state = progress === 'loading' ? null : progress;
    const learned = state ? lessonCompletion(studyWords, state.progress).learned : undefined;
    const [revision, setRevision] = useState(0);
    const refresh = useCallback(() => setRevision((value) => value + 1), []);
    useEffect(() => {
        const controller = new AbortController();
        learningFetch(`/api/learning?lesson=${encodeURIComponent(lesson.slug)}&view=progress`, {
            cache: 'no-store',
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return;
                const data = (await response.json()) as LearningState;
                if (!controller.signal.aborted) setProgress(data);
            })
            .catch(() => {
                // Practice remains available when progress cannot be loaded.
            })
            .finally(() => {
                if (!controller.signal.aborted) setProgress((current) => (current === 'loading' ? null : current));
            });
        return () => controller.abort();
    }, [lesson.slug, revision]);
    function choose(next: Tab) {
        window.dispatchEvent(new Event('vocabulary-stop-audio'));
        setTab(next);
    }
    function handleKeys(event: KeyboardEvent<HTMLButtonElement>, index: number) {
        let target = index;
        if (event.key === 'ArrowRight') target = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') target = (index + tabs.length - 1) % tabs.length;
        else if (event.key === 'Home') target = 0;
        else if (event.key === 'End') target = tabs.length - 1;
        else return;
        event.preventDefault();
        choose(tabs[target][0]);
        document.getElementById(`tab-${tabs[target][0]}`)?.focus();
    }
    const panels: Partial<Record<Tab, ReactNode>> = {
        list: typeof children === 'function' ? children(state, progress === 'loading') : children,
        flashcard: <FlashCards lesson={lesson} progress={state?.progress ?? null} onSaved={refresh} />,
        writing: (
            <Writing
                key={lesson.slug}
                onFinish={() => choose('list')}
                lessonSlug={lesson.slug}
                words={studyWords}
                onSaved={refresh}
            />
        ),
        test: <TestMode lessonSlug={lesson.slug} words={studyWords} onSaved={refresh} />,
        history: (
            <LessonHistory
                lessonSlug={lesson.slug}
                words={studyWords}
                progress={state?.progress}
                revision={revision}
                onRefresh={refresh}
                onPractice={(mode) => {
                    choose(mode);
                    document.getElementById(`tab-${mode}`)?.focus();
                }}
            />
        ),
    };
    for (const { id, section } of availableBookTabs) {
        panels[id] = (
            <EssentialSection
                section={section}
                active={tab === id}
                storageKey={`vocabulary:${lesson.slug}:${id}:part`}
            />
        );
    }
    return (
        <>
            <section className="vocab-lessonProgress" aria-labelledby="lesson-progress-heading">
                <div>
                    <h2 id="lesson-progress-heading">
                        <img src="/ui/assets/section-rule-cloud.png" alt="" />
                        Tiến độ của bạn
                        <img src="/ui/assets/section-rule-cloud.png" alt="" />
                    </h2>
                    {learned !== undefined ? (
                        <p>
                            {learned} / {studyWords.length} từ đã thuộc
                        </p>
                    ) : progress === 'loading' ? (
                        <LoadingStatus label="Đang tải tiến độ…" />
                    ) : (
                        <p>Chưa tải được tiến độ</p>
                    )}
                </div>
                <progress
                    aria-labelledby="lesson-progress-heading"
                    max={studyWords.length || 1}
                    value={learned ?? 0}
                    hidden={!state}
                />
            </section>
            <div className="study-tabs vocab-lessonTabs" role="tablist" aria-label="Chế độ học">
                {tabs.map(([id, label], index) => (
                    <button
                        key={id}
                        type="button"
                        id={`tab-${id}`}
                        role="tab"
                        aria-selected={tab === id}
                        aria-controls={`panel-${id}`}
                        tabIndex={tab === id ? 0 : -1}
                        onKeyDown={(event) => handleKeys(event, index)}
                        onClick={() => choose(id)}
                    >
                        {label}
                    </button>
                ))}
            </div>
            {tabs.map(([id]) => (
                <div
                    key={id}
                    className="vocab-tabPanel"
                    id={`panel-${id}`}
                    role="tabpanel"
                    aria-labelledby={`tab-${id}`}
                    hidden={tab !== id}
                >
                    <Suspense fallback={<LoadingStatus label="Đang tải nội dung…" />}>
                        <DeferredContent active={tab === id}>{panels[id]}</DeferredContent>
                    </Suspense>
                </div>
            ))}
        </>
    );
}
