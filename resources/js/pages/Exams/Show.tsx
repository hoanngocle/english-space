import { Head, Link } from '@inertiajs/react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import '../../../css/learning.css';
import EtsHistory from '../../components/ets/history';
import type { EtsTestSummary } from '../../lib/ets/types';
export default function ExamShow({ test }: { test: EtsTestSummary }) {
    return (
        <AppLayout activePage="ets" className="learning-page">
            <Head title={`${test.title} — E. SPACE`} />
            <LearningBreadcrumb section="Luyện đề" href="/ets-2024" current={test.title} />
            <div className="ets-page">
                <Link className="ets-back" href="/ets-2024">
                    ← Tất cả đề
                </Link>
                <header className="ets-hero">
                    <p className="ets-eyebrow">ETS 2024</p>
                    <h1>{test.title}</h1>
                    <p>{test.total} câu Listening & Reading. Luyện trọn đề hoặc chọn một Part.</p>
                </header>
                <section className="ets-fullCard">
                    <div>
                        <h2>Làm trọn đề</h2>
                        <p>{test.total} câu · 120 phút · Tự nộp khi hết giờ</p>
                    </div>
                    <Link className="ets-button ets-primary" href={`/ets-2024/${test.id}/practice`}>
                        Bắt đầu làm đề →
                    </Link>
                </section>
                <section aria-labelledby="ets-parts">
                    <h2 id="ets-parts">Luyện từng Part</h2>
                    <div className="ets-partGrid">
                        {test.parts.map((part) => (
                            <Link
                                className="ets-partCard"
                                key={part.number}
                                href={`/ets-2024/${test.id}/practice?part=${part.number}`}
                            >
                                <span className="ets-eyebrow">PART {part.number}</span>
                                <h3>{part.title}</h3>
                                <p>{part.total} câu · Không giới hạn thời gian</p>
                                <span className="ets-link">Luyện Part {part.number} →</span>
                            </Link>
                        ))}
                    </div>
                </section>
                <EtsHistory key={test.id} testId={test.id} />
            </div>
        </AppLayout>
    );
}
