import {
    ArrowPathIcon,
    ArrowRightIcon,
    CalendarDaysIcon,
    CheckIcon,
    ClockIcon,
    FlagIcon,
    PencilIcon,
    RectangleStackIcon,
    SparklesIcon,
    XMarkIcon,
} from '@heroicons/react/24/outline';
import { useEffect, useState } from 'react';
import { ACTIVITY_TIME_ZONE, activityDay, shiftDay } from '../../../lib/achievements/summary';
import { learningFetch } from '../../../lib/learning/request';
import type { Lesson } from '../catalog';
import type { Mode, Progress, SessionSummary } from '../../../lib/learning/types';
import { withWordFamilies } from '../../../lib/learning/practice';
import { assetPath } from '../../home/skills';
import { LoadingStatus } from '../../ui/loading';
import './history.css';

const reviewModes = {
    flashcard: {
        label: 'Flash Card',
        title: 'Xem lại Flash Card',
        description: 'Ôn nhanh nghĩa và cách dùng.',
        image: assetPath + 'skill-vocabulary.webp',
        icon: RectangleStackIcon,
    },
    writing: {
        label: 'Writing',
        title: 'Luyện viết',
        description: 'Gõ lại từ vựng để ghi nhớ.',
        image: assetPath + 'skill-grammar.webp',
        icon: PencilIcon,
    },
    test: {
        label: 'Test',
        title: 'Làm bài Test',
        description: 'Kiểm tra mức độ ghi nhớ.',
        image: '/vocabulary-history/assets/review-target.png',
        icon: FlagIcon,
    },
};

const modes: Mode[] = ['flashcard', 'writing', 'test'];
const timeFormat = new Intl.DateTimeFormat('vi-VN', { timeZone: ACTIVITY_TIME_ZONE, timeStyle: 'short' });
const dateFormat = new Intl.DateTimeFormat('vi-VN', { timeZone: ACTIVITY_TIME_ZONE, dateStyle: 'short' });

type HistoryResult = {
    revision: number;
    sessions: SessionSummary[];
    error?: string;
};

export default function LessonHistory({
    lesson,
    progress,
    revision,
    onRefresh,
    onPractice,
}: {
    lesson: Lesson;
    progress?: Progress[];
    revision: number;
    onRefresh: () => void;
    onPractice: (mode: Mode) => void;
}) {
    const [result, setResult] = useState<HistoryResult | null>(null);
    const loading = result?.revision !== revision;
    const { sessions = [], error } = result ?? {};
    useEffect(() => {
        const controller = new AbortController();
        learningFetch(`/api/learning?lesson=${encodeURIComponent(lesson.slug)}&view=history`, {
            cache: 'no-store',
            signal: controller.signal,
        })
            .then(async (response) => {
                if (response.status === 401)
                    return { revision, sessions: [], error: 'Vui lòng đăng nhập lại để xem lịch sử học.' };
                if (!response.ok || !response.headers.get('content-type')?.includes('application/json'))
                    throw new Error();
                const data = (await response.json()) as { sessions: SessionSummary[] };
                if (!Array.isArray(data.sessions)) throw new Error();
                return { revision, sessions: data.sessions };
            })
            .then((data) => {
                if (!controller.signal.aborted) setResult(data);
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setResult({
                        revision,
                        sessions: [],
                        error: 'Chưa thể thực hiện. Vui lòng kiểm tra cấu hình hoặc thử lại sau.',
                    });
                }
            });
        return () => controller.abort();
    }, [lesson.slug, revision]);

    const words = withWordFamilies(lesson.words, lesson.wordFamilies);
    const today = sessions.length ? activityDay() : '';
    const yesterday = today ? shiftDay(today, -1) : '';
    return (
        <section className="lesson-history" aria-labelledby="lesson-history-title">
            <header className="lesson-history-banner">
                <h2 id="lesson-history-title">
                    <img className="history-title-cloud" src={assetPath + 'ornament-cloud.webp'} alt="" />
                    <img className="history-title-book" src={assetPath + 'icon-layers.webp'} alt="" />
                    <span>Lịch sử &amp; Ôn tập</span>
                    <img className="history-title-cloud" src={assetPath + 'ornament-cloud.webp'} alt="" />
                </h2>
                <p>Xem lại quá trình học và luyện tập từ vựng này.</p>
            </header>

            <div className="history-section-heading">
                <SparklesIcon aria-hidden="true" />
                <h3>Ôn tập thông minh</h3>
            </div>
            <div className="history-review-options">
                {modes.map((mode) => {
                    const { title, description, image } = reviewModes[mode];
                    return (
                        <button
                            key={mode}
                            type="button"
                            className={`history-review-card history-review-${mode}`}
                            onClick={() => onPractice(mode)}
                        >
                            <img src={image} alt="" />
                            <span className="history-review-text">
                                <strong>{title}</strong>
                                <span>{description}</span>
                            </span>
                            <ArrowRightIcon aria-hidden="true" />
                        </button>
                    );
                })}
            </div>

            <div className="history-section-heading">
                <ClockIcon aria-hidden="true" />
                <h3>Lịch sử học tập</h3>
                <button type="button" className="study-button" onClick={onRefresh} disabled={loading}>
                    <ArrowPathIcon aria-hidden="true" />
                    Cập nhật
                </button>
            </div>
            {loading ? (
                <LoadingStatus label="Đang tải lịch sử…" />
            ) : error ? (
                <div className="lesson-history-error">
                    <span role="alert">{error}</span>
                    <button type="button" className="study-button" onClick={onRefresh}>
                        Tải lại lịch sử
                    </button>
                </div>
            ) : !sessions.length ? (
                <h3 className="study-complete">Chưa có kết quả</h3>
            ) : (
                <ul className="history-records">
                    {sessions.map((session) => {
                        const { label, icon: ModeIcon } = reviewModes[session.mode];
                        const date = new Date(session.createdAt);
                        const day = activityDay(date);
                        const dayLabel =
                            day === today ? 'Hôm nay' : day === yesterday ? 'Hôm qua' : dateFormat.format(date);
                        const { status, tone } = sessionStatus(session);
                        return (
                            <li className="history-record" key={session.id}>
                                <span className="history-record-mode">
                                    <span className="history-mode-icon">
                                        <ModeIcon aria-hidden="true" />
                                    </span>
                                    <span>
                                        <strong>{label}</strong>
                                        {session.includeWordFamilies && <small>+ Word Families</small>}
                                    </span>
                                </span>
                                <time
                                    dateTime={session.createdAt}
                                    title={`${dateFormat.format(date)}, ${timeFormat.format(date)} · ${Math.ceil(session.durationMs / 1000)} giây`}
                                >
                                    <CalendarDaysIcon aria-hidden="true" />
                                    {dayLabel}, {timeFormat.format(date)}
                                </time>
                                <span className={`history-record-status history-status-${tone}`}>
                                    {tone === 'good' && <CheckIcon aria-hidden="true" />}
                                    {tone === 'wrong' && <XMarkIcon aria-hidden="true" />}
                                    {status}
                                </span>
                            </li>
                        );
                    })}
                </ul>
            )}
            {!!progress?.length && (
                <details className="study-wordProgress">
                    <summary>Tiến độ từng từ ({progress.length} từ đã luyện)</summary>
                    <p className="study-hint">Số lần trả lời đúng (+) và sai (−) của từng từ.</p>
                    <ul>
                        {progress.map((item) => (
                            <li key={item.wordId}>
                                <strong>{words.find((word) => word.id === item.wordId)?.spokenText}</strong>
                                <span className="study-wordCounts">
                                    <b className="study-wordCorrect" aria-label={`${item.correct} lần đúng`}>
                                        +{item.correct}
                                    </b>
                                    <b className="study-wordIncorrect" aria-label={`${item.incorrect} lần sai`}>
                                        −{item.incorrect}
                                    </b>
                                </span>
                            </li>
                        ))}
                    </ul>
                </details>
            )}
        </section>
    );
}

function sessionStatus({ mode, score, total }: SessionSummary) {
    if (mode === 'flashcard') return { status: 'Đã ôn tập', tone: 'good' };
    if (score === null) return { status: 'Chưa có điểm', tone: 'neutral' };
    if (score === 0) return { status: total > 1 ? `0/${total} đúng` : 'Sai', tone: 'wrong' };
    if (score === total) return { status: total > 1 ? `${score}/${total} đúng` : 'Đúng', tone: 'good' };
    return { status: `${score}/${total} đúng`, tone: 'neutral' };
}
