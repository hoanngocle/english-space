import { useId, useState } from 'react';
import { ChatBubbleLeftEllipsisIcon } from '@heroicons/react/24/outline';
import type { WordFamilyRow } from '../../../lib/essential/types';
import DeferredContent from '../../ui/deferred-content';
import PronounceButton from '../pronounce-button';
import WordExample from '../word-example';

export default function WordFamilies({ rows, total }: { rows: (WordFamilyRow & { index: number })[]; total: number }) {
    const [expanded, setExpanded] = useState<Set<number>>(() => new Set());
    const id = useId();
    function toggle(index: number) {
        setExpanded((current) => {
            const next = new Set(current);
            if (next.has(index)) next.delete(index);
            else next.add(index);
            return next;
        });
    }
    return (
        <section className="vocab-wordFamilies" aria-labelledby={`${id}-heading`} hidden={rows.length === 0}>
            <div className="vocab-wordToolbar">
                <div>
                    <h3 id={`${id}-heading`}>Word Families</h3>
                    <p role="status">
                        {rows.length} / {total} dạng từ
                    </p>
                </div>
            </div>
            <ol className="vocab-words">
                {rows.map((row) => (
                    <li key={row.index} value={row.index + 1}>
                        <span className="vocab-wordNumber">{String(row.index + 1).padStart(2, '0')}</span>
                        <div className="vocab-wordContent">
                            <h4 lang="en">
                                {row.word} <span className="vocab-partOfSpeech">({row.partOfSpeech})</span>
                            </h4>
                            <p className="vocab-phonetic" lang="en">
                                {row.pronunciation}
                            </p>
                        </div>
                        <div className="vocab-wordDefinition">
                            <p className="vocab-meaning" lang="vi">
                                {row.meaning}
                            </p>
                        </div>
                        <div className="vocab-wordActions">
                            <PronounceButton text={row.word} />
                            <button
                                type="button"
                                className="vocab-exampleToggle"
                                aria-expanded={expanded.has(row.index)}
                                aria-controls={`${id}-example-${row.index}`}
                                aria-label={`${expanded.has(row.index) ? 'Ẩn' : 'Xem'} ví dụ cho ${row.word}`}
                                title={`${expanded.has(row.index) ? 'Ẩn' : 'Xem'} ví dụ`}
                                onClick={() => toggle(row.index)}
                            >
                                <ChatBubbleLeftEllipsisIcon width={22} height={22} aria-hidden="true" />
                            </button>
                        </div>
                        <div
                            id={`${id}-example-${row.index}`}
                            className="vocab-example"
                            hidden={!expanded.has(row.index)}
                        >
                            <DeferredContent active={expanded.has(row.index)}>
                                <WordExample english={row.example} vietnamese={row.translation} term={row.word} />
                            </DeferredContent>
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
}
