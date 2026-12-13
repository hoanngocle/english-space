import type { BookPage, WordFamilyRow } from '../../lib/essential/types';
import type { Word } from '../../lib/learning/practice';

export interface LessonWord extends Word {
    term: string;
    pronunciation: string;
    definition?: string;
}
export interface Lesson {
    slug: string;
    number: number;
    title: string;
    sourceTitle: string;
    source?: 'essential';
    group?: number;
    groupTitle?: string;
    vocabularyPages?: BookPage[];
    wordFamilies?: WordFamilyRow[];
    words: LessonWord[];
}
export interface LessonSummary {
    slug: string;
    number: number;
    title: string;
    source?: 'essential';
    group?: number;
    groupTitle?: string;
    sourceLabel: string;
    count: number;
    preview: string[];
    searchText: string;
}
