import { Head, Link } from '@inertiajs/react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import '../../../css/learning.css';
import { ArrowRightIcon, DocumentTextIcon } from '@heroicons/react/24/outline';
import type { EtsTestSummary } from '../../lib/ets/types';
export default function ExamsIndex({ tests }: { tests: EtsTestSummary[] }) {
    return (
        <AppLayout activePage="ets" className="learning-page">
            <Head title="ETS 2024 — E. SPACE" />
            <LearningBreadcrumb section="Luyện đề" />
            <div className="ets-page">
                <header className="ets-hero">
                    <p className="ets-eyebrow">LUYỆN ĐỀ TOEIC</p>
                    <h1>ETS 2024</h1>
                    <p>Listening & Reading. Chọn một đề và luyện theo nhịp của bạn.</p>
                    <div className="ets-tags">
                        <span>{tests.length} đề gốc</span>
                        <span>
                            {tests.every((test) => test.total === tests[0]?.total)
                                ? `${tests[0]?.total ?? 0} câu / đề`
                                : 'Listening & Reading'}
                        </span>
                        <span>{Math.max(0, ...tests.map((test) => test.parts.length))} Parts</span>
                    </div>
                </header>
                {tests.length ? (
                    <div className="ets-testGrid">
                        {tests.map((test) => (
                            <Link className="ets-testCard" href={`/ets-2024/${test.id}`} key={test.id}>
                                <div className="ets-cardTop">
                                    <DocumentTextIcon width={26} height={26} aria-hidden="true" />
                                    <span>{String(test.id).padStart(2, '0')}</span>
                                </div>
                                <h2>{test.title}</h2>
                                <p>
                                    Listening{' '}
                                    {test.parts
                                        .filter((part) => part.number <= 4)
                                        .reduce((sum, part) => sum + part.total, 0)}{' '}
                                    câu · Reading{' '}
                                    {test.parts
                                        .filter((part) => part.number > 4)
                                        .reduce((sum, part) => sum + part.total, 0)}{' '}
                                    câu
                                </p>
                                <div className="ets-tags">
                                    <span>{test.total} câu</span>
                                    <span>120 phút</span>
                                </div>
                                <div className="ets-cardAction">
                                    Chọn chế độ luyện <ArrowRightIcon width={18} height={18} aria-hidden="true" />
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="ets-panel">
                        <h2>Đang đối chiếu nội dung đề</h2>
                        <p>
                            Các đề sẽ xuất hiện sau khi câu hỏi, đáp án và audio được kiểm tra đầy đủ từ tài liệu gốc.
                        </p>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
