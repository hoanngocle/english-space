import type { PublicBookUnit } from './types';

export function listeningProgress(
    parts: PublicBookUnit[],
    selected: string,
    answers: Record<string, string>,
    retryIds: string[] | null,
) {
    const current = parts.findIndex((part) => part.id === selected);
    const included = parts.map((part) =>
        part.questions.filter((question) => !retryIds || retryIds.includes(question.id)),
    );
    const missing = included.map((questions) => questions.some((question) => !answers[question.id]?.trim()));
    const nextIndex = missing.findIndex((value, index) => value && index > current);
    const next = nextIndex >= 0 ? nextIndex : missing.findIndex((value, index) => value && index < current);
    return {
        questions: included.flat(),
        currentComplete: !missing[current],
        completed: missing.filter((value) => !value).length,
        total: parts.length,
        next: next < 0 ? undefined : parts[next],
    };
}
