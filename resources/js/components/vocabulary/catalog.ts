import type { BookPage, WordFamilyRow } from '../../lib/essential/types';
export interface LessonWord {
    id: number;
    term: string;
    spokenText: string;
    pronunciation: string;
    meaning: string;
    definition?: string;
    example?: { english: string; vietnamese: string };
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
