import type { GrammarBlock } from '../../lib/grammar/types';
import type { PublicBookUnit } from '../../lib/essential/types';

export interface GrammarLessonSummary {
    slug: string;
    title: string;
    questionCount: number;
}
export interface GrammarCategorySummary {
    slug: string;
    title: string;
    description: string;
    lessons: GrammarLessonSummary[];
}
export interface GrammarLessonView {
    slug: string;
    title: string;
    blocks: GrammarBlock[];
    exercises: PublicBookUnit[];
}
export function grammarLessonHref(category: string, lesson: { slug: string }) {
    return `/ngu-phap/${category}/${lesson.slug.slice(category.length + 1)}`;
}
