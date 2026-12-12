import { LanguageIcon } from '@heroicons/react/24/outline';
import { useId, useState } from 'react';

export default function WordExample({
    english,
    vietnamese,
    term,
    label = 'VÍ DỤ',
}: {
    english: string;
    vietnamese: string;
    term: string;
    label?: string;
}) {
    const translationId = useId();
    const [showTranslation, setShowTranslation] = useState(false);
    const start = english.toLowerCase().indexOf(term.toLowerCase());
    return (
        <>
            <div className="vocab-exampleHeader">
                <span className="vocab-exampleLabel">{label}</span>
                <button
                    type="button"
                    className="vocab-translationToggle"
                    aria-expanded={showTranslation}
                    aria-controls={translationId}
                    onClick={() => setShowTranslation((visible) => !visible)}
                >
                    <LanguageIcon width={18} height={18} aria-hidden="true" />
                    <span>Dịch</span>
                </button>
            </div>
            <p lang="en">
                {start < 0 ? (
                    english
                ) : (
                    <>
                        {english.slice(0, start)}
                        <strong>{english.slice(start, start + term.length)}</strong>
                        {english.slice(start + term.length)}
                    </>
                )}
            </p>
            <p id={translationId} lang="vi" className="vocab-exampleTranslation" hidden={!showTranslation}>
                {vietnamese}
            </p>
        </>
    );
}
