import { Head, Link } from '@inertiajs/react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import '../../../css/learning.css';
import GrammarTheory from '../../components/grammar/theory';
import GrammarWorkspace from '../../components/grammar/lesson-workspace';
import { grammarLessonHref } from '../../components/grammar/catalog';
import type { GrammarCategorySummary, GrammarLessonView } from '../../components/grammar/catalog';
export default function GrammarLesson({
    category,
    lesson,
}: {
    category: GrammarCategorySummary;
    lesson: GrammarLessonView;
}) {
    const index = category.lessons.findIndex((item) => item.slug === lesson.slug);
    const previous = category.lessons[index - 1];
    const next = category.lessons[index + 1];
    return (
        <AppLayout activePage="grammar" className="learning-page">
            <Head title={`${lesson.title} — E. SPACE`} />
            <LearningBreadcrumb section="Ngữ pháp" href="/ngu-phap" current={category.title} />
            <div className="grammar-page grammar-detail">
                <Link className="grammar-back" href={`/ngu-phap/${category.slug}`}>
                    ← {category.title}
                </Link>
                <div className="grammar-detailGrid">
                    <aside className="grammar-lessonNav">
                        <details open>
                            <summary>
                                {category.title} · {category.lessons.length} bài
                            </summary>
                            <nav aria-label="Danh sách bài học">
                                {category.lessons.map((item, i) => (
                                    <Link
                                        key={item.slug}
                                        href={grammarLessonHref(category.slug, item)}
                                        aria-current={item.slug === lesson.slug ? 'page' : undefined}
                                    >
                                        <span>{String(i + 1).padStart(2, '0')}</span>
                                        {item.title}
                                    </Link>
                                ))}
                            </nav>
                        </details>
                    </aside>
                    <div className="grammar-lessonBody">
                        <header className="grammar-lessonHeader">
                            <p className="grammar-eyebrow">
                                BÀI {String(index + 1).padStart(2, '0')} / {category.lessons.length}
                            </p>
                            <h1>{lesson.title}</h1>
                            <p>Đọc để hiểu, luyện để nhớ.</p>
                        </header>
                        <GrammarWorkspace
                            key={lesson.slug}
                            exercises={lesson.exercises}
                            theory={<GrammarTheory blocks={lesson.blocks} />}
                        />
                        <nav className="grammar-pagination" aria-label="Chuyển bài học">
                            {previous ? (
                                <Link href={grammarLessonHref(category.slug, previous)}>
                                    ← Bài trước<span>{previous.title}</span>
                                </Link>
                            ) : (
                                <span />
                            )}
                            {next ? (
                                <Link href={grammarLessonHref(category.slug, next)}>
                                    Bài tiếp theo →<span>{next.title}</span>
                                </Link>
                            ) : (
                                <Link href={`/ngu-phap/${category.slug}`}>Về danh sách bài →</Link>
                            )}
                        </nav>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
