import type { Word } from '../../../lib/learning/practice';
import type { WritingCount } from '../../../lib/learning/types';
import './writing-results.css';

const groups = ['Đúng ngay lần đầu', 'Sai 1 lần', 'Sai 2 lần', 'Sai từ 3 lần'];

export default function WritingResults({
    counts,
    words,
    turn,
}: {
    counts: WritingCount[];
    words: Word[];
    turn: number;
}) {
    const vocabulary = new Map(words.map((word) => [word.id, word]));
    const sorted = [...counts].sort((a, b) => b.wrong - a.wrong);
    return (
        <div className="writing-results">
            <p>
                {turn} lượt · {counts.reduce((sum, item) => sum + item.wrong, 0)} lần sai ·{' '}
                {counts.filter((item) => !item.wrong).length} từ đúng ngay
            </p>
            {[3, 2, 1, 0].map((level) => {
                const rows = sorted.filter((item) => Math.min(item.wrong, 3) === level);
                if (!rows.length) return null;
                return (
                    <section key={level} data-level={level}>
                        <h3>
                            {groups[level]} <span>{rows.length} từ</span>
                        </h3>
                        <ul>
                            {rows.map((row) => {
                                const word = vocabulary.get(row.wordId);
                                return (
                                    <li key={row.wordId}>
                                        <strong lang="en">{word?.spokenText ?? `#${row.wordId}`}</strong>
                                        <span>{word?.meaning}</span>
                                        <span>
                                            {row.correct} đúng · {row.wrong} sai
                                        </span>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                );
            })}
        </div>
    );
}
