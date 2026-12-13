import { Link } from '@inertiajs/react';
import {
    MagnifyingGlassIcon,
    ChatBubbleLeftEllipsisIcon,
    ArrowLeftIcon,
    ArrowRightIcon,
} from '@heroicons/react/24/outline';
import { useMemo, useState } from 'react';
import type { Lesson, LessonSummary } from './catalog';
import PracticeWorkspace from './practice/workspace';
import PronounceButton from './pronounce-button';
import WordExample from './word-example';
import { normalizeSearch } from './search';
import type { EssentialTab, PublicBookSection } from '../../lib/essential/types';
import { withWordFamilies } from '../../lib/learning/practice';
import DeferredContent from '../ui/deferred-content';
import Dropdown from '../ui/dropdown';
import './lesson-word-list.css';

type Navigation = Pick<LessonSummary, 'slug' | 'title' | 'count'>[];
export default function LessonDetail({
    lesson,
    navigation,
    sections,
    initialTab,
}: {
    lesson: Lesson;
    navigation: Navigation;
    sections?: Partial<Record<EssentialTab, PublicBookSection>>;
    initialTab?: 'history';
}) {
    const [query, setQuery] = useState('');
    const [order, setOrder] = useState('original');
    const [expandedExamples, setExpandedExamples] = useState<Set<number>>(() => new Set());
    function toggleExample(id: number) {
        setExpandedExamples((current) => {
            const next = new Set(current);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }
    const studyWords = useMemo(
        () => withWordFamilies(lesson.words, lesson.wordFamilies),
        [lesson.words, lesson.wordFamilies],
    );
    const term = normalizeSearch(query);
    const filteredWords = studyWords.filter((word) =>
        normalizeSearch(`${word.term} ${word.meaning} ${word.partOfSpeech ?? ''}`).includes(term),
    );
    const index = navigation.findIndex((item) => item.slug === lesson.slug);
    const previous = navigation[index - 1];
    const next = navigation[index + 1];
    return (
        <>
            <section className="vocab-lessonHero">
                <div>
                    <p className="vocab-eyebrow">
                        BÀI {String(lesson.number).padStart(2, '0')} / {navigation.length} ·{' '}
                        {lesson.source === 'essential'
                            ? lesson.groupTitle
                            : (lesson.sourceTitle.match(/BTVN \d+/)?.[0] ?? 'TỪ VỰNG TIẾNG ANH')}
                    </p>
                    <h1>{lesson.title}</h1>
                    {lesson.source === 'essential' && (
                        <span className="vocab-badge essential-sourceBadge">Essential Word</span>
                    )}
                </div>
                <span className="vocab-lessonNumber" aria-hidden="true">
                    {String(lesson.number).padStart(2, '0')}
                </span>
            </section>
            <PracticeWorkspace lesson={lesson} studyWords={studyWords} sections={sections} initialTab={initialTab}>
                {(state, progressLoading) => {
                    const progressByWord = new Map(state?.progress.map((progress) => [progress.wordId, progress]));
                    const originalNumbers = new Map(studyWords.map((word, index) => [word.id, index + 1]));
                    const memory = (id: number) => {
                        const progress = progressByWord.get(id);
                        return (progress?.correct ?? 0) - (progress?.incorrect ?? 0);
                    };
                    const words = [...filteredWords].sort((a, b) => {
                        if (order === 'least-remembered') return memory(a.id) - memory(b.id);
                        if (order === 'most-remembered') return memory(b.id) - memory(a.id);
                        return 0;
                    });
                    return (
                        <section className="vocab-lessonWordList" aria-labelledby="words-heading">
                            <div className="vocab-wordToolbar">
                                <div>
                                    <h2 id="words-heading">
                                        Từ vựng trong bài
                                        <img src="/ui/assets/section-rule-cloud.png" alt="" />
                                    </h2>
                                    <p role="status">
                                        {words.length} / {studyWords.length} từ
                                    </p>
                                </div>
                                <label className="vocab-search">
                                    <MagnifyingGlassIcon
                                        className="vocab-searchIcon"
                                        width={24}
                                        height={24}
                                        aria-hidden="true"
                                    />
                                    <input
                                        type="search"
                                        aria-label="Tìm từ trong bài"
                                        placeholder="Tìm từ hoặc nghĩa trong bài…"
                                        value={query}
                                        onChange={(event) => setQuery(event.target.value)}
                                    />
                                </label>
                            </div>
                            <div className="vocab-orderToolbar">
                                <Dropdown
                                    label="Thứ tự từ vựng"
                                    value={order}
                                    onChange={setOrder}
                                    options={[
                                        { value: 'original', label: 'Thứ tự gốc' },
                                        { value: 'least-remembered', label: 'Ít nhớ trước', disabled: !state },
                                        { value: 'most-remembered', label: 'Nhớ nhiều trước', disabled: !state },
                                    ]}
                                />
                            </div>
                            {words.length ? (
                                <ol className="vocab-words">
                                    {words.map((word) => (
                                        <li key={word.id} value={originalNumbers.get(word.id)}>
                                            <span className="vocab-wordNumber">
                                                {String(originalNumbers.get(word.id)).padStart(2, '0')}
                                            </span>
                                            <div className="vocab-wordContent">
                                                <h3 lang="en">
                                                    {word.term}
                                                    {word.partOfSpeech && (
                                                        <>
                                                            {' '}
                                                            <span className="vocab-partOfSpeech">
                                                                ({word.partOfSpeech})
                                                            </span>
                                                        </>
                                                    )}
                                                </h3>
                                                <p className="vocab-phonetic" lang="en">
                                                    {word.pronunciation}
                                                </p>
                                            </div>
                                            <div className="vocab-wordDefinition">
                                                <p className="vocab-meaning">{word.meaning}</p>
                                                {state ? (
                                                    <>
                                                        {!progressByWord.get(word.id) ||
                                                        !(
                                                            (progressByWord.get(word.id)?.correct ?? 0) +
                                                            (progressByWord.get(word.id)?.incorrect ?? 0)
                                                        ) ? null : (
                                                            <p className="vocab-wordMemory">
                                                                Độ nhớ:{' '}
                                                                <b
                                                                    className={
                                                                        memory(word.id) > 0
                                                                            ? 'study-wordCorrect'
                                                                            : memory(word.id) < 0
                                                                              ? 'study-wordIncorrect'
                                                                              : undefined
                                                                    }
                                                                >
                                                                    {memory(word.id) > 0 ? '+' : ''}
                                                                    {memory(word.id)}
                                                                </b>
                                                                <span className="study-wordCounts">
                                                                    <b
                                                                        className="study-wordCorrect"
                                                                        aria-label={`${progressByWord.get(word.id)?.correct ?? 0} lần đúng`}
                                                                    >
                                                                        +{progressByWord.get(word.id)?.correct ?? 0}
                                                                    </b>
                                                                    <b
                                                                        className="study-wordIncorrect"
                                                                        aria-label={`${progressByWord.get(word.id)?.incorrect ?? 0} lần sai`}
                                                                    >
                                                                        −{progressByWord.get(word.id)?.incorrect ?? 0}
                                                                    </b>
                                                                </span>
                                                            </p>
                                                        )}
                                                    </>
                                                ) : (
                                                    <p className="vocab-wordMemory">
                                                        {progressLoading ? 'Đang tải độ nhớ…' : 'Chưa tải được độ nhớ'}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="vocab-wordActions">
                                                <PronounceButton text={word.spokenText} />
                                                {word.example && (
                                                    <button
                                                        type="button"
                                                        className="vocab-exampleToggle"
                                                        onClick={() => toggleExample(word.id)}
                                                        aria-expanded={expandedExamples.has(word.id)}
                                                        aria-controls={`example-${lesson.slug}-${word.id}`}
                                                        aria-label={`${expandedExamples.has(word.id) ? 'Ẩn' : 'Xem'} ví dụ cho ${word.spokenText}`}
                                                        title={`${expandedExamples.has(word.id) ? 'Ẩn' : 'Xem'} ví dụ`}
                                                    >
                                                        <ChatBubbleLeftEllipsisIcon
                                                            width={22}
                                                            height={22}
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                )}
                                            </div>
                                            {word.example && (
                                                <div
                                                    id={`example-${lesson.slug}-${word.id}`}
                                                    className="vocab-example"
                                                    hidden={!expandedExamples.has(word.id)}
                                                >
                                                    <DeferredContent active={expandedExamples.has(word.id)}>
                                                        <WordExample
                                                            english={word.example.english}
                                                            vietnamese={word.example.vietnamese}
                                                            term={word.spokenText}
                                                        />
                                                    </DeferredContent>
                                                </div>
                                            )}
                                        </li>
                                    ))}
                                </ol>
                            ) : (
                                <div className="vocab-empty">
                                    <h3>Không tìm thấy từ phù hợp</h3>
                                    <p>Thử từ tiếng Anh hoặc nghĩa tiếng Việt khác.</p>
                                    <button onClick={() => setQuery('')}>Xóa tìm kiếm</button>
                                </div>
                            )}
                            <nav className="vocab-pagination" aria-label="Chuyển bài">
                                <div>
                                    {previous && (
                                        <Link href={`/tu-vung/${previous.slug}`}>
                                            <small>
                                                <ArrowLeftIcon width={18} height={18} aria-hidden="true" /> BÀI TRƯỚC
                                            </small>
                                            <strong>{previous.title}</strong>
                                        </Link>
                                    )}
                                </div>
                                <div>
                                    {next && (
                                        <Link href={`/tu-vung/${next.slug}`}>
                                            <small>
                                                BÀI TIẾP THEO{' '}
                                                <ArrowRightIcon width={18} height={18} aria-hidden="true" />
                                            </small>
                                            <strong>{next.title}</strong>
                                        </Link>
                                    )}
                                </div>
                            </nav>
                        </section>
                    );
                }}
            </PracticeWorkspace>
        </>
    );
}
