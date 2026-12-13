import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import '../../../css/vocabulary.css';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import { OrnamentHeading } from '../../components/ornament-heading';
import { assetPath } from '../../components/home/skills';
import { normalizeSearch } from '../../components/vocabulary/search';
import type { LessonSummary } from '../../components/vocabulary/catalog';

const collections = [
    { id: 'essential', label: '600 TOEIC' },
    { id: 'original', label: 'Từ vựng tiếng Anh' },
] as const;
const books = ['contracts', 'marketing', 'warranties', 'negotiation', 'customer-service'];
export default function VocabularyIndex({
    lessons,
    completion = null,
}: {
    lessons: LessonSummary[];
    completion?: Record<string, { learned: number; percent: number; completed: boolean }> | null;
}) {
    const [collection, setCollection] = useState<(typeof collections)[number]['id'] | null>(null);
    const [query, setQuery] = useState('');
    const term = normalizeSearch(query);
    const visible = lessons.filter((lesson) => {
        const kind = lesson.source === 'essential' ? 'essential' : 'original';
        return (
            (collection === null || collection === kind) &&
            normalizeSearch(
                `${lesson.title} ${lesson.groupTitle ?? ''} ${lesson.sourceLabel} Bài ${lesson.number} ${lesson.searchText}`,
            ).includes(term)
        );
    });
    visible.sort((a, b) => Number(b.source === 'essential') - Number(a.source === 'essential'));
    const groups = new Map<string, { title: string; lessons: LessonSummary[] }>();
    for (const lesson of visible) {
        const key = lesson.source === 'essential' ? `essential-${lesson.group}` : 'original';
        const group = groups.get(key) ?? {
            title: lesson.source === 'essential' ? (lesson.groupTitle ?? 'Essential Word') : 'Từ vựng tiếng Anh',
            lessons: [],
        };
        group.lessons.push(lesson);
        groups.set(key, group);
    }
    return (
        <AppLayout
            activePage="vocabulary"
            className="vocabulary-page"
            breadcrumb={<LearningBreadcrumb section="Từ vựng" />}
        >
            <Head>
                <link rel="preload" as="image" href="/vocabulary/assets/library-landscape.webp" />
            </Head>
            <header className="vocabulary-hero">
                <img
                    className="vocabulary-hero-art"
                    src="/vocabulary/assets/library-landscape.webp"
                    alt=""
                    width="2172"
                    height="724"
                />
                <div className="vocabulary-hero-scholar" aria-hidden="true">
                    <img src="/vocabulary/assets/library-scholar.webp" alt="" width="1752" height="897" />
                </div>
                <div className="vocabulary-hero-copy">
                    <h1>
                        Thư viện từ vựng <img src={assetPath + 'ornament-cloud.webp'} alt="" />
                    </h1>
                    <p>Thêm một từ mới. Mở thêm một cách diễn đạt.</p>
                </div>
            </header>
            <section className="vocabulary-library" aria-labelledby="library-title">
                <div className="vocabulary-toolbar">
                    <div>
                        <OrnamentHeading id="library-title">Danh sách bài</OrnamentHeading>
                        <div className="collection-filters" role="group" aria-label="Bộ từ vựng">
                            {collections.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    className="ornate-frame"
                                    aria-pressed={collection === item.id}
                                    onClick={() => setCollection((current) => (current === item.id ? null : item.id))}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="vocabulary-search ornate-frame" role="search">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                            <circle cx="10.5" cy="10.5" r="7.5" />
                            <path d="m16 16 5 5" />
                        </svg>
                        <label className="sr-only" htmlFor="vocabulary-search">
                            Tìm bài, từ vựng hoặc nghĩa
                        </label>
                        <input
                            id="vocabulary-search"
                            type="search"
                            placeholder="Tìm bài, từ vựng hoặc nghĩa..."
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </div>
                </div>
                {Array.from(groups, ([key, group]) => (
                    <section className="vocabulary-collection-group" key={key} aria-labelledby={`collection-${key}`}>
                        <OrnamentHeading id={`collection-${key}`} count={`${group.lessons.length} bài`}>
                            {group.title}
                        </OrnamentHeading>
                        <div className="vocabulary-grid">
                            {group.lessons.map((lesson) => (
                                <article
                                    className="vocabulary-card ornate-frame"
                                    key={lesson.slug}
                                    data-accent={lesson.number % 2 === 0 ? 'gold' : 'jade'}
                                >
                                    <Link
                                        href={`/tu-vung/${lesson.slug}`}
                                        className="vocabulary-card-link"
                                        aria-label={`Mở bài ${lesson.title}`}
                                    >
                                        <div className="vocabulary-card-tags">
                                            <span>{lesson.count} từ</span>
                                        </div>
                                        <div className="lesson-summary">
                                            <img
                                                className="lesson-book"
                                                src={`/vocabulary/assets/${books[(lesson.number - 1) % books.length]}.png`}
                                                alt=""
                                                width="480"
                                                height="480"
                                                loading="lazy"
                                            />
                                            <span className="lesson-card-copy">
                                                <span className="lesson-number">
                                                    {String(lesson.number).padStart(2, '0')}
                                                    <img src={assetPath + 'ornament-cloud.webp'} alt="" />
                                                </span>
                                                <span className="lesson-name" lang="en">
                                                    {lesson.title}
                                                </span>
                                            </span>
                                        </div>
                                        <div className="lesson-memory">
                                            <span>
                                                {completion?.[lesson.slug]?.completed ? 'Đã học xong' : 'Đã nhớ'}
                                            </span>
                                            <span className="vocabulary-memory-track">
                                                {completion && (
                                                    <span
                                                        style={{ width: `${completion[lesson.slug]?.percent ?? 0}%` }}
                                                    />
                                                )}
                                            </span>
                                            <span className="numeric">
                                                {completion
                                                    ? `${completion[lesson.slug]?.percent ?? 0}% · ${completion[lesson.slug]?.learned ?? 0}/${lesson.count} từ`
                                                    : 'Chưa có dữ liệu'}
                                            </span>
                                        </div>
                                    </Link>
                                </article>
                            ))}
                        </div>
                    </section>
                ))}
                {!visible.length && (
                    <div className="vocabulary-empty">
                        <img src={assetPath + 'icon-book.webp'} alt="" />
                        <h3>Chưa tìm thấy bài phù hợp</h3>
                        <p>Thử tên bài, từ tiếng Anh hoặc nghĩa tiếng Việt khác.</p>
                        <button type="button" className="close-button" onClick={() => setQuery('')}>
                            Xóa tìm kiếm
                        </button>
                    </div>
                )}
            </section>
        </AppLayout>
    );
}
