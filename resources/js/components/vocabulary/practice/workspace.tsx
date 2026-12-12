import { learningFetch } from '../../../lib/learning/request';
import { lessonCompletion } from '../../../lib/learning/completion';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode, KeyboardEvent } from 'react';
import type { Lesson } from '../catalog';
import type { LearningState } from '../../../lib/learning/types';
import { lazy, Suspense } from 'react';
import DeferredContent from '../../ui/deferred-content';
import { useRememberedTab } from '../use-remembered-tab';
import type { EssentialTab, PublicBookSection } from '../../../lib/essential/types';
import { LoadingStatus } from '../../ui/loading';
import './context-progress.css';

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
    children,
    sections,
    initialTab,
}: {
    lesson: Lesson;
    children: ReactNode | ((state: LearningState | null, progressLoading: boolean) => ReactNode);
    sections?: Partial<Record<EssentialTab, PublicBookSection>>;
    initialTab?: 'history';
}) {
    const availableBookTabs = bookTabs.filter(([id]) => (sections?.[id]?.units.length ?? 0) > 0);
    const tabs: readonly (readonly [Tab, string])[] = [...practiceTabs, ...availableBookTabs, ['history', 'Lịch sử']];
    const [tab, setTab] = useRememberedTab<Tab>(
        `vocabulary:${lesson.slug}:tab`,
        tabs.map(([id]) => id),
        'list',
        initialTab,
    );
    const [progress, setProgress] = useState<LearningState | 'loading' | null>('loading');
    const state = progress === 'loading' ? null : progress;
    const learned = tab === 'context' && state ? lessonCompletion(lesson.words, state.progress).learned : undefined;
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
    return (
        <>
            {tab === 'context' && (
                <section className="context-progress" aria-labelledby="context-progress-heading">
                    <div>
                        <h2 id="context-progress-heading">
                            <img src="/ui/assets/section-rule-cloud.png" alt="" />
                            Tiến độ của bạn
                            <img src="/ui/assets/section-rule-cloud.png" alt="" />
                        </h2>
                        {learned !== undefined ? (
                            <p>
                                {learned} / {lesson.words.length} từ đã thuộc
                            </p>
                        ) : progress === 'loading' ? (
                            <LoadingStatus label="Đang tải tiến độ…" />
                        ) : (
                            <p>Chưa tải được tiến độ</p>
                        )}
                    </div>
                    <progress
                        aria-labelledby="context-progress-heading"
                        max={lesson.words.length || 1}
                        value={learned ?? 0}
                        hidden={!state}
                    />
                </section>
            )}
            <div className="study-tabs study-modeTabs" role="tablist" aria-label="Chế độ học">
                {tabs.map(([id, label], index) => (
                    <button
                        key={id}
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
            <Suspense fallback={<LoadingStatus label="Đang tải nội dung…" />}>
                <div id="panel-list" role="tabpanel" aria-labelledby="tab-list" hidden={tab !== 'list'}>
                    {typeof children === 'function' ? children(state, progress === 'loading') : children}
                </div>
                <div id="panel-flashcard" role="tabpanel" aria-labelledby="tab-flashcard" hidden={tab !== 'flashcard'}>
                    <DeferredContent active={tab === 'flashcard'}>
                        <FlashCards lesson={lesson} progress={state?.progress ?? null} onSaved={refresh} />
                    </DeferredContent>
                </div>
                <div id="panel-writing" role="tabpanel" aria-labelledby="tab-writing" hidden={tab !== 'writing'}>
                    <DeferredContent active={tab === 'writing'}>
                        <Writing lesson={lesson} onSaved={refresh} />
                    </DeferredContent>
                </div>
                <div id="panel-test" role="tabpanel" aria-labelledby="tab-test" hidden={tab !== 'test'}>
                    <DeferredContent active={tab === 'test'}>
                        <TestMode lesson={lesson} onSaved={refresh} />
                    </DeferredContent>
                </div>
                <div id="panel-history" role="tabpanel" aria-labelledby="tab-history" hidden={tab !== 'history'}>
                    <DeferredContent active={tab === 'history'}>
                        <LessonHistory
                            lesson={lesson}
                            progress={state?.progress}
                            revision={revision}
                            onRefresh={refresh}
                            onPractice={(mode) => {
                                choose(mode);
                                document.getElementById(`tab-${mode}`)?.focus();
                            }}
                        />
                    </DeferredContent>
                </div>
                {availableBookTabs.map(([id]) => (
                    <div key={id} id={`panel-${id}`} role="tabpanel" aria-labelledby={`tab-${id}`} hidden={tab !== id}>
                        <DeferredContent active={tab === id}>
                            <EssentialSection
                                section={sections![id]!}
                                active={tab === id}
                                storageKey={`vocabulary:${lesson.slug}:${id}:part`}
                            />
                        </DeferredContent>
                    </div>
                ))}
            </Suspense>
        </>
    );
}
