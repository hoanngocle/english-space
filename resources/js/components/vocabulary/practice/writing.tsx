import { PencilSquareIcon } from '@heroicons/react/24/outline';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { newAttemptId } from '../../../lib/learning/attempt-id';
import { wordPrompt } from '../../../lib/learning/practice';
import type { Direction, Word } from '../../../lib/learning/practice';
import { learningFetch } from '../../../lib/learning/request';
import type { Session, WritingRun } from '../../../lib/learning/types';
import { ImageButton } from '../../ui/image-button';
import { LoadingStatus } from '../../ui/loading';
import { DirectionPicker, SaveNotice } from './shared';
import { elapsed, useRecord } from './use-record';
import WritingResults from './writing-results';
import './writing.css';

type Props = { lessonSlug: string; words: Word[]; onSaved: () => void; onFinish: () => void };

export default function Writing({ lessonSlug, words, onSaved, onFinish }: Props) {
    const families = words.some((word) => word.family);
    const [direction, setDirection] = useState<Direction>('vi-en');
    const [runs, setRuns] = useState<WritingRun[] | null>(null);
    const [error, setError] = useState(false);
    const [revision, setRevision] = useState(0);
    const [review, setReview] = useState<Session | null>(null);
    const [completed, setCompleted] = useState<Session | null>(null);
    const [answer, setAnswer] = useState('');
    const input = useRef<HTMLInputElement>(null);
    const started = useRef(0);
    const run = runs?.find((item) => item.direction === direction);
    const feedback = run?.feedback;
    const reviewIds = review?.writing?.counts?.filter((c) => c.wrong > 0);
    const total = run?.total ?? reviewIds?.length ?? words.length;
    const wordId = run?.wordId ?? reviewIds?.[0]?.wordId ?? words[0]?.id;
    const word = words.find((item) => item.id === wordId);

    useEffect(() => {
        const controller = new AbortController();
        learningFetch(`/api/learning?lesson=${encodeURIComponent(lessonSlug)}&view=writing`, {
            signal: controller.signal,
            cache: 'no-store',
        })
            .then(async (response) => {
                if (!response.ok) throw new Error();
                const data: { runs: WritingRun[] } = await response.json();
                if (controller.signal.aborted) return;
                const active = data.runs.filter((item) => item.families === families);
                setRuns(active);
                setDirection(active[0]?.direction ?? 'vi-en');
                setAnswer(active[0]?.feedback?.answer ?? '');
            })
            .catch(() => {
                if (!controller.signal.aborted) setError(true);
            });
        return () => controller.abort();
    }, [lessonSlug, families, revision]);

    const record = useRecord((session) => {
        const next = session.writing;
        if (!next) throw new Error('Chưa nhận được tiến trình Writing.');
        setRuns((current) => [
            ...(next.counts ? [] : [next]),
            ...(current ?? []).filter((item) => item.direction !== direction),
        ]);
        setAnswer(next.feedback?.answer ?? '');
        setReview(null);
        started.current = 0;
        if (next.counts) setCompleted(session);
    }, onSaved);

    useEffect(() => {
        if (!input.current || record.blocked || !input.current.getClientRects().length) return;
        input.current.focus({ preventScroll: true });
        if (feedback) input.current.select();
    }, [runs, direction, feedback, completed, record.blocked]);

    function check(event: FormEvent) {
        event.preventDefault();
        if (!word || record.blocked) return;
        void record.submit({
            id: newAttemptId(),
            lesson: lessonSlug,
            mode: 'writing',
            writingVersion: run?.version,
            retryOf: review?.id,
            includeWordFamilies: families,
            durationMs: started.current ? elapsed(started.current) : 0,
            answers: [{ wordId: word.id, direction, answer }],
        });
    }

    if (error)
        return (
            <ImageButton
                type="button"
                onClick={() => {
                    setError(false);
                    setRevision((value) => value + 1);
                }}
            >
                Tải lại tiến trình Writing
            </ImageButton>
        );
    if (!runs) return <LoadingStatus label="Đang tải Writing…" />;
    if (completed?.writing?.counts)
        return (
            <section className="vocabulary-writing" aria-label="Kết quả Writing">
                <div className="writing-summary">
                    <span className="study-eyebrow">
                        {completed.writing.review ? 'HOÀN THÀNH ÔN TẬP' : 'HOÀN THÀNH WRITING'}
                    </span>
                    <h2>
                        Đã nhớ {completed.total}/{completed.total} từ
                    </h2>
                    {!completed.writing.review && <strong>+{completed.reward?.exp ?? 0} EXP</strong>}
                    <WritingResults counts={completed.writing.counts} turn={completed.writing.turn} words={words} />
                    <div className="study-rating">
                        {completed.writing.counts.some((c) => c.wrong > 0) && (
                            <ImageButton
                                type="button"
                                onClick={() => {
                                    setReview(completed);
                                    setCompleted(null);
                                }}
                            >
                                Ôn lại từ sai
                            </ImageButton>
                        )}
                        <ImageButton type="button" onClick={() => setCompleted(null)}>
                            Học lại cả bài
                        </ImageButton>
                        <ImageButton
                            type="button"
                            onClick={() => {
                                setCompleted(null);
                                onFinish();
                            }}
                        >
                            Hoàn thành
                        </ImageButton>
                    </div>
                </div>
            </section>
        );
    if (!word) return <p>Không tìm thấy từ cần học.</p>;
    return (
        <section className="vocabulary-writing" aria-label="Writing">
            <div className="writing-toolbar">
                <span className="writing-counter">
                    {run?.review || review ? 'Ôn lại · ' : ''}Lượt {run?.turn ?? 1} · Câu {(run?.position ?? 0) + 1}/
                    {run?.length ?? total}
                </span>
                <DirectionPicker
                    value={direction}
                    disabled={record.blocked}
                    onChange={(value) => {
                        if (value === direction) return;
                        setReview(null);
                        setDirection(value);
                        setAnswer(runs.find((item) => item.direction === value)?.feedback?.answer ?? '');
                        started.current = 0;
                    }}
                />
                <progress aria-label="Số từ đã nhớ trong bài Writing" max={total} value={run?.learned ?? 0} />
            </div>
            <form onSubmit={check} className="writing-form">
                <label className="writing-instruction" htmlFor={`writing-${lessonSlug}`}>
                    <PencilSquareIcon aria-hidden="true" />
                    {direction === 'en-vi' ? 'VIẾT NGHĨA TIẾNG VIỆT' : 'VIẾT TỪ TIẾNG ANH'}
                </label>
                <h2 aria-live="polite" lang={direction === 'en-vi' ? 'en' : 'vi'}>
                    {wordPrompt(word, direction)}
                </h2>
                <input
                    ref={input}
                    id={`writing-${lessonSlug}`}
                    aria-label="Câu trả lời"
                    value={answer}
                    aria-invalid={!!feedback}
                    aria-describedby={feedback ? 'writing-feedback' : undefined}
                    onChange={(event) => {
                        setAnswer(event.target.value);
                        started.current ||= Date.now();
                    }}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' && (event.repeat || event.nativeEvent.isComposing || record.blocked))
                            event.preventDefault();
                    }}
                    readOnly={record.blocked}
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={2000}
                    placeholder={direction === 'en-vi' ? 'Nhập một nghĩa tiếng Việt…' : 'Nhập từ tiếng Anh…'}
                />
                {feedback && (
                    <div id="writing-feedback" role="status">
                        <strong>{feedback.expected}</strong>
                    </div>
                )}
                <ImageButton type="submit" className="writing-submit" busy={record.saving} disabled={record.blocked}>
                    Kiểm tra
                </ImageButton>
            </form>
            <SaveNotice {...record} />
        </section>
    );
}
