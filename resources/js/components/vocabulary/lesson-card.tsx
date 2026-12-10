import { assetPath } from '../home/skills';
import { ProgressBar } from '../progress-bar';
import type { VocabularyLesson } from './lessons';

export function LessonCard({ lesson }: { lesson: VocabularyLesson }) {
    return (
        <article
            className="vocabulary-card"
            data-accent={lesson.image === 'marketing' || lesson.image === 'customer-service' ? 'gold' : 'jade'}
        >
            <div className="vocabulary-card-tags">
                <span>Essential Word</span>
                <span>{lesson.words.length} từ</span>
            </div>
            <div className="lesson-summary">
                <img
                    className="lesson-book"
                    src={`/vocabulary/assets/${lesson.image}.png`}
                    alt=""
                    width="480"
                    height="480"
                />
                <span className="lesson-card-copy">
                    <span className="lesson-number">
                        {String(lesson.number).padStart(2, '0')}
                        <img src={assetPath + 'ornament-cloud.webp'} alt="" />
                    </span>
                    <span className="lesson-name" lang="en">
                        {lesson.title}
                    </span>
                </span>
            </div>
            <div className="lesson-memory">
                <span>Đã nhớ</span>
                <ProgressBar value={0} max={lesson.words.length} label={`Số từ đã nhớ trong ${lesson.title}`} />
                <span className="numeric">0% · 0/{lesson.words.length} từ</span>
            </div>
        </article>
    );
}
