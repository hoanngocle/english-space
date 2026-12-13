import type { ProgressionResult } from '../progression/types';
import type { Direction } from './practice';
export type Mode = 'flashcard' | 'writing' | 'test';
export type Answer = { wordId: number; direction: Direction; answer: string };
export type SaveRequest = {
    id: string;
    lesson: string;
    mode: Mode;
    durationMs: number;
    answers: Answer[];
    retryOf?: string;
    writingVersion?: string;
    includeWordFamilies?: boolean;
};
export type AnswerResult = Answer & {
    term: string;
    meaning: string;
    expected: string;
    correct: boolean;
    partOfSpeech?: string;
    example?: { english: string; vietnamese: string };
};
export type WritingCount = { wordId: number; correct: number; wrong: number };
export type WritingRun = {
    version: string;
    direction: Direction;
    families: boolean;
    review: boolean;
    turn: number;
    position: number;
    length: number;
    wordId: number | null;
    feedback: AnswerResult | null;
    learned: number;
    total: number;
    counts?: WritingCount[];
};
export type Session = ProgressionResult & {
    id: string;
    lesson: string;
    mode: Mode;
    durationMs: number;
    createdAt: string;
    score: number | null;
    total: number;
    results: AnswerResult[];
    writing?: WritingRun;
    fullTest?: boolean;
    includeWordFamilies?: boolean;
};
export type Progress = {
    wordId: number;
    reviews: number;
    correct: number;
    incorrect: number;
    streak: number;
    status: 'learning' | 'learned';
    lastReviewedAt: string;
};
export type LearningState = { progress: Progress[]; sessions: Session[]; totalSessions: number };
export type HistoryMode = 'writing' | 'test' | 'context' | 'reading' | 'listening' | 'review';
export type SessionSummary = Pick<
    Session,
    'id' | 'durationMs' | 'createdAt' | 'score' | 'total' | 'includeWordFamilies' | 'writing'
> & { mode: HistoryMode };
