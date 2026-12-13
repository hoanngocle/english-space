import { ImageButton } from '../../ui/image-button';
import type { Direction } from '../../../lib/learning/practice';
import type { Session } from '../../../lib/learning/types';
import Dropdown from '../../ui/dropdown';
import { LoadingSpinner } from '../../ui/loading';
import type { ReactNode } from 'react';

const directions = [
    { value: 'en-vi', label: 'Anh → Việt' },
    { value: 'vi-en', label: 'Việt → Anh' },
] as const;

export function DirectionPicker({
    value,
    onChange,
    disabled = false,
}: {
    value: Direction;
    onChange: (value: Direction) => void;
    disabled?: boolean;
}) {
    return (
        <Dropdown
            className="study-direction"
            label="Chiều học"
            value={value}
            options={directions}
            disabled={disabled}
            onChange={onChange}
        />
    );
}
export function SaveNotice({
    saving,
    error,
    retry,
    retryButton,
}: {
    saving: boolean;
    error: string;
    retry: () => void;
    retryButton?: ReactNode;
}) {
    return (
        <div className="study-save" role="status">
            {saving ? (
                <>
                    <LoadingSpinner /> Đang lưu kết quả…
                </>
            ) : error ? (
                <>
                    <span>{error}</span>{' '}
                    {retryButton ?? (
                        <ImageButton type="submit" onClick={retry}>
                            Thử lưu lại
                        </ImageButton>
                    )}
                </>
            ) : null}
        </div>
    );
}
export function ResultMark({ correct }: { correct: boolean }) {
    return (
        <span className="study-resultTag">
            <span aria-hidden="true">{correct ? '✓' : '✕'}</span>
            <span className="sr-only">{correct ? 'Đúng' : 'Cần ôn lại'}</span>
        </span>
    );
}

export function AnswerReview({ session }: { session: Pick<Session, 'results'> }) {
    return (
        <ol className="study-review">
            {session.results.map((answer, index) => (
                <li key={`${answer.wordId}-${index}`} className={answer.correct ? 'is-correct' : 'is-wrong'}>
                    <div>
                        <strong>
                            {index + 1}. {answer.direction === 'en-vi' ? answer.term : answer.meaning}
                            {answer.partOfSpeech ? ` (${answer.partOfSpeech})` : ''}
                        </strong>
                        <ResultMark correct={answer.correct} />
                    </div>
                    <p>
                        Bạn trả lời: <span>{answer.answer || '(Bỏ trống)'}</span>
                    </p>
                    <p>
                        Đáp án: <strong>{answer.expected}</strong>
                    </p>
                    {answer.example && (
                        <div className="study-familyExample">
                            <p lang="en">{answer.example.english}</p>
                            <p lang="vi">{answer.example.vietnamese}</p>
                        </div>
                    )}
                </li>
            ))}
        </ol>
    );
}
