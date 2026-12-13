import { readingBlocks } from '../../../lib/essential/reading-layout';

export default function ReadingPassage({ text }: { text: string }) {
    return (
        <article className="essential-readingPassage essential-readingDocument" aria-label="Đoạn đọc">
            <div className="essential-readingDocumentContent">
                <span className="study-eyebrow">ĐOẠN ĐỌC</span>
                <div lang="en">
                    {readingBlocks(text).map((section, index) => (
                        <div className="essential-documentSection" key={index}>
                            {section.map((block, index) => (
                                <p key={index} className={block.length < 45 ? 'essential-documentLine' : undefined}>
                                    {block.split(/(\[\d+\]\s*_+)/g).map((part, index) =>
                                        /^\[\d+\]\s*_+$/.test(part) ? (
                                            <strong className="essential-readingBlank" key={index}>
                                                {part}
                                            </strong>
                                        ) : (
                                            part
                                        ),
                                    )}
                                </p>
                            ))}
                        </div>
                    ))}
                </div>
            </div>
        </article>
    );
}
