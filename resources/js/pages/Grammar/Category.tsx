import { Head, Link } from '@inertiajs/react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import '../../../css/learning.css';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import { grammarLessonHref } from '../../components/grammar/catalog';
import type { GrammarCategorySummary } from '../../components/grammar/catalog';
export default function GrammarCategory({ category }: { category: GrammarCategorySummary }) {
    return (
        <AppLayout activePage="grammar" className="learning-page">
            <Head title={`${category.title} — E. SPACE`} />
            <LearningBreadcrumb section="Ngữ pháp" href="/ngu-phap" current={category.title} />
            <div className="grammar-page">
                <Link className="grammar-back" href="/ngu-phap">
                    ← Tất cả hạng mục
                </Link>
                <header className="grammar-hero">
                    <p className="grammar-eyebrow">NGỮ PHÁP · {category.lessons.length} BÀI HỌC</p>
                    <h1 lang="en">{category.title}</h1>
                    <p>{category.description}</p>
                </header>
                <ol className="grammar-lessonList">
                    {category.lessons.map((lesson, index) => {
                        const count = lesson.questionCount;
                        return (
                            <li key={lesson.slug}>
                                <Link href={grammarLessonHref(category.slug, lesson)}>
                                    <span className="grammar-lessonNumber">{String(index + 1).padStart(2, '0')}</span>
                                    <div>
                                        <h2>{lesson.title}</h2>
                                        <p>Lý thuyết & ví dụ{count ? ` · ${count} câu luyện tập` : ''}</p>
                                    </div>
                                    <ArrowRightIcon width={20} height={20} aria-hidden="true" />
                                </Link>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </AppLayout>
    );
}
