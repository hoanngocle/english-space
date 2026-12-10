import { Head, Link } from '@inertiajs/react';
import { useState } from 'react';
import '../../../css/vocabulary.css';
import { AppLayout } from '../../components/layout/app-layout';
import { OrnamentHeading } from '../../components/ornament-heading';
import { assetPath } from '../../components/home/skills';
import { LessonCard } from '../../components/vocabulary/lesson-card';
import { collections, lessons, matchesLesson } from '../../components/vocabulary/lessons';
import type { CollectionId } from '../../components/vocabulary/lessons';

export default function VocabularyIndex() {
    const [collection, setCollection] = useState<CollectionId>('toeic');
    const [query, setQuery] = useState('');
    const visible = lessons.filter((lesson) => lesson.collection === collection && matchesLesson(lesson, query));
    const currentCollection = collections.find((item) => item.id === collection)!;

    return (
        <AppLayout activePage="vocabulary" className="vocabulary-page">
            <Head>
                <link rel="preload" as="image" href="/vocabulary/assets/library-landscape.webp" />
                <link rel="preload" as="image" href="/vocabulary/assets/library-scholar.webp" />
            </Head>
            <nav className="vocabulary-breadcrumb" aria-label="Đường dẫn">
                <Link href="/">
                    <img src={assetPath + 'icon-home.webp'} alt="" />
                    Home
                </Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Từ vựng</span>
            </nav>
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
                                    className={collection === item.id ? 'is-active' : ''}
                                    aria-pressed={collection === item.id}
                                    onClick={() => setCollection(item.id)}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="vocabulary-search" role="search">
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
                <div className="vocabulary-results" aria-live="polite" aria-atomic="true">
                    <OrnamentHeading id="collection-title" count={`${visible.length} bài`}>
                        {currentCollection.heading}
                    </OrnamentHeading>
                </div>
                <div className="vocabulary-grid" aria-labelledby="collection-title">
                    {visible.map((lesson) => (
                        <LessonCard key={lesson.id} lesson={lesson} />
                    ))}
                </div>
                {visible.length === 0 && (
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
