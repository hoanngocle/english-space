import { ChevronDownIcon, Square3Stack3DIcon } from '@heroicons/react/24/outline';
import { ImageButton } from '../../ui/image-button';
import './test-mode.css';
import { newAttemptId } from '../../../lib/learning/attempt-id';
import { RewardPopup } from '../../progression/reward-popup';
import { RewardNotice } from '../../progression/progression-card';
import { useState } from 'react';
import type { Lesson } from '../catalog';
import { makeQuestions, withWordFamilies } from '../../../lib/learning/practice';
import type { Question, TestFormat } from '../../../lib/learning/practice';
import type { Session } from '../../../lib/learning/types';
import { AnswerReview, SaveNotice, WordFamiliesOption } from './shared';
import { elapsed, useRecord } from './use-record';

export default function TestMode({ lesson, onSaved }: { lesson: Lesson; onSaved: () => void }) {
    const [format, setFormat] = useState<TestFormat>('multiple-choice');
    const [includeWordFamilies, setIncludeWordFamilies] = useState(false);
    const expandedWords = withWordFamilies(lesson.words, lesson.wordFamilies);
    const familyCount = expandedWords.length - lesson.words.length;
    const words = includeWordFamilies ? expandedWords : lesson.words;
    const [questions, setQuestions] = useState<Question[]>([]);
    const [answers, setAnswers] = useState<Record<number, string>>({});
    const [retryOf, setRetryOf] = useState<string | undefined>();
    const [started, setStarted] = useState(0);
    const [result, setResult] = useState<Session | null>(null);
    const [error, setError] = useState('');
    const record = useRecord(setResult, onSaved);
    function start(ids?: number[]) {
        setRetryOf(ids ? result?.id : undefined);
        try {
            setQuestions(makeQuestions(words, ids, format));
            setAnswers({});
            setStarted(Date.now());
            setResult(null);
            setError('');
        } catch (error) {
            setError(error instanceof Error ? error.message : 'Chưa tạo được bài kiểm tra.');
        }
    }
    const answeredCount = questions.filter((question) => answers[question.wordId]?.trim()).length;
    function chooseFormat() {
        setQuestions([]);
        setAnswers({});
        setResult(null);
        setError('');
    }
    function submit() {
        if (record.blocked || answeredCount !== questions.length) return;
        void record.submit({
            id: newAttemptId(),
            lesson: lesson.slug,
            mode: 'test',
            ...(includeWordFamilies ? { includeWordFamilies: true } : {}),
            ...(retryOf ? { retryOf } : {}),
            durationMs: elapsed(started),
            answers: questions.map((question) => ({
                wordId: question.wordId,
                direction: question.direction,
                answer: answers[question.wordId] ?? '',
            })),
        });
    }
    const wrong = result?.results.filter((answer) => !answer.correct).map((answer) => answer.wordId) ?? [];
    const total = result?.total ?? (questions.length || Math.min(20, words.length));
    const active = questions.length > 0 && !result;
    const formatLocked = active || record.blocked;

    return (
        <section className="vocabulary-test" aria-labelledby="vocabulary-test-title">
            <header className="vocabulary-test-header">
                <img
                    className="vocabulary-test-scroll"
                    src="/vocabulary-test/assets/test-scroll.png"
                    alt=""
                    width="420"
                    height="299"
                />
                <div className="vocabulary-test-heading">
                    <h2 id="vocabulary-test-title">Bài kiểm tra từ vựng</h2>
                </div>
                <label className="vocabulary-test-format">
                    <svg
                        width="25"
                        height="25"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <circle cx="11" cy="13" r="8" />
                        <circle cx="11" cy="13" r="4" />
                        <path d="m11 13 10-10m-5 0h5v5" />
                    </svg>
                    <span className="sr-only">Loại bài test</span>
                    <select
                        aria-label="Loại bài test"
                        value={format}
                        disabled={formatLocked}
                        onChange={(event) => {
                            setFormat(event.target.value as TestFormat);
                            chooseFormat();
                        }}
                    >
                        <option value="multiple-choice">Trắc nghiệm</option>
                        <option value="typing">Typing</option>
                    </select>
                    <ChevronDownIcon width={21} height={21} aria-hidden="true" />
                </label>
            </header>
            <div className="vocabulary-test-content">
                <div className="vocabulary-test-progress">
                    <span className="vocabulary-test-total">
                        <Square3Stack3DIcon width={29} height={29} aria-hidden="true" />
                        {total} câu
                    </span>
                    <progress max={total || 1} value={answeredCount} aria-label="Số câu đã trả lời" />
                    <span className="vocabulary-test-answered" aria-live="polite" aria-atomic="true">
                        Đã trả lời {answeredCount} / {total}
                    </span>
                </div>
                {!questions.length ? (
                    <div className="vocabulary-test-ready">
                        <h3>Sẵn sàng kiểm tra?</h3>
                        <p>
                            {format === 'typing'
                                ? 'Nhập từ hoặc nghĩa phù hợp cho từng câu hỏi.'
                                : 'Chọn một đáp án đúng cho mỗi câu hỏi.'}
                        </p>
                        <WordFamiliesOption
                            value={includeWordFamilies}
                            onChange={setIncludeWordFamilies}
                            count={familyCount}
                        />
                        <p className="vocabulary-test-scope">
                            {total} câu · {includeWordFamilies ? 'Từ vựng + Word Families' : 'Từ vựng trong bài'}
                        </p>
                        <ImageButton onClick={() => start()} disabled={!words.length}>
                            Bắt đầu Test
                        </ImageButton>
                    </div>
                ) : result ? (
                    <>
                        <div className="vocabulary-test-result">
                            <h3>
                                {result.score} / {result.total} câu đúng
                            </h3>
                            <RewardNotice result={result} />
                            <p>
                                {Math.round(((result.score ?? 0) / result.total) * 100)}% ·{' '}
                                {Math.ceil(result.durationMs / 1000)} giây
                            </p>
                            <p>
                                {wrong.length
                                    ? `${wrong.length} từ cần ôn lại bên dưới.`
                                    : 'Bạn đã trả lời đúng tất cả các câu!'}
                            </p>
                            <div className="vocabulary-test-actions">
                                {!!wrong.length && (
                                    <ImageButton onClick={() => start(wrong)}>
                                        Làm lại {wrong.length} câu sai
                                    </ImageButton>
                                )}
                                <ImageButton onClick={() => start()}>Tạo đề mới</ImageButton>
                                <ImageButton onClick={chooseFormat} icon={null}>
                                    Chọn loại bài khác
                                </ImageButton>
                            </div>
                        </div>
                        <p className="vocabulary-test-scope">
                            {result.includeWordFamilies ? 'Từ vựng + Word Families' : 'Từ vựng trong bài'}
                        </p>
                        <AnswerReview session={result} />
                    </>
                ) : (
                    <>
                        {includeWordFamilies && <p className="vocabulary-test-scope">Từ vựng + Word Families</p>}
                        <div className="vocabulary-test-questions">
                            {questions.map((question, index) => {
                                const directionLabel =
                                    question.direction === 'en-vi' ? 'nghĩa tiếng Việt' : 'từ tiếng Anh';
                                return (
                                    <fieldset
                                        key={question.wordId}
                                        className="vocabulary-test-question"
                                        disabled={record.blocked}
                                    >
                                        <legend className="sr-only">
                                            Câu {index + 1}: {question.prompt} · {format === 'typing' ? 'Nhập' : 'Chọn'}{' '}
                                            {directionLabel}
                                        </legend>
                                        <div className="vocabulary-test-question-layout">
                                            <div className="vocabulary-test-prompt" aria-hidden="true">
                                                <span className="vocabulary-test-question-number">Câu {index + 1}</span>
                                                <h3 lang={question.direction === 'en-vi' ? 'en' : 'vi'}>
                                                    {question.prompt}
                                                </h3>
                                            </div>
                                            {format === 'typing' ? (
                                                <input
                                                    className="vocabulary-test-typing"
                                                    aria-label={`Câu ${index + 1}: ${question.prompt}`}
                                                    value={answers[question.wordId] ?? ''}
                                                    onChange={(event) =>
                                                        setAnswers((current) => ({
                                                            ...current,
                                                            [question.wordId]: event.target.value,
                                                        }))
                                                    }
                                                    autoComplete="off"
                                                    spellCheck={false}
                                                    maxLength={2000}
                                                    placeholder={
                                                        question.direction === 'en-vi'
                                                            ? 'Nhập một nghĩa tiếng Việt…'
                                                            : 'Nhập từ tiếng Anh…'
                                                    }
                                                />
                                            ) : (
                                                <div className="vocabulary-test-choices">
                                                    {question.choices.map((choice, i) => (
                                                        <label
                                                            className={
                                                                answers[question.wordId] === choice ? 'is-selected' : ''
                                                            }
                                                            key={choice}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name={`question-${question.wordId}`}
                                                                value={choice}
                                                                checked={answers[question.wordId] === choice}
                                                                onChange={() =>
                                                                    setAnswers((current) => ({
                                                                        ...current,
                                                                        [question.wordId]: choice,
                                                                    }))
                                                                }
                                                            />
                                                            <span className="vocabulary-test-choice-letter">
                                                                {String.fromCharCode(65 + i)}
                                                            </span>
                                                            <span lang={question.direction === 'en-vi' ? 'vi' : 'en'}>
                                                                {choice}
                                                            </span>
                                                        </label>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </fieldset>
                                );
                            })}
                        </div>
                        <div className="vocabulary-test-submit">
                            <ImageButton
                                disabled={answeredCount !== questions.length || record.blocked}
                                busy={record.saving}
                                onClick={submit}
                            >
                                {record.saving ? 'Đang nộp bài…' : 'Nộp bài'}
                            </ImageButton>
                            {answeredCount !== questions.length && <p>Trả lời đủ {questions.length} câu để nộp bài.</p>}
                        </div>
                    </>
                )}
                {result && <RewardPopup result={result} />}
                {error && (
                    <p className="vocabulary-test-error" role="alert">
                        {error}
                    </p>
                )}
                <SaveNotice {...record} retryButton={<ImageButton onClick={record.retry}>Thử lưu lại</ImageButton>} />
            </div>
        </section>
    );
}
