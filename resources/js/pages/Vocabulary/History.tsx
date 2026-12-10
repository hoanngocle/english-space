import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import '../../../css/vocabulary-history.css';
import { assetPath } from '../../components/home/skills';
import { AppLayout } from '../../components/layout/app-layout';

function Cloud({ className = '' }: { className?: string }) {
    return <img className={`lesson-cloud ${className}`} src={assetPath + 'ornament-cloud.webp'} alt="" />;
}

function RefreshIcon({ spinning }: { spinning: boolean }) {
    return (
        <svg
            className={spinning ? 'is-spinning' : ''}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <path d="M20 7v5h-5M4 17v-5h5" />
            <path d="M5.6 7a7.5 7.5 0 0 1 12.2-2L20 8M4 16l2.2 3A7.5 7.5 0 0 0 18.4 17" />
        </svg>
    );
}

export default function VocabularyHistory() {
    const [refreshing, setRefreshing] = useState(false);
    const [notice, setNotice] = useState('');

    function refreshHistory() {
        if (refreshing) return;
        setNotice('');
        router.reload({
            onStart: () => setRefreshing(true),
            onSuccess: () => setNotice('Chưa tải được lịch sử học bài. Vui lòng thử lại sau.'),
            onError: () => setNotice('Không thể tải lại lịch sử. Vui lòng thử lại sau.'),
            onFinish: () => setRefreshing(false),
        });
    }

    return (
        <AppLayout activePage="vocabulary" className="vocabulary-history-page">
            <Head>
                <link rel="preload" as="image" href="/vocabulary-history/assets/lesson-landscape.webp" />
            </Head>
            <nav className="lesson-breadcrumb" aria-label="Đường dẫn">
                <Link href="/">
                    <img src={assetPath + 'icon-home.webp'} alt="" />
                    Home
                </Link>
                <span aria-hidden="true">/</span>
                <Link href="/tu-vung">Từ vựng</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">Lesson 1</span>
            </nav>

            <header className="lesson-banner">
                <img
                    className="lesson-landscape"
                    src="/vocabulary-history/assets/lesson-landscape.webp"
                    alt=""
                    width="2172"
                    height="724"
                />
                <div className="lesson-banner-copy">
                    <p>BÀI 01 / 24 · TỪ VỰNG TIẾNG ANH</p>
                    <h1>
                        Lesson 1 <Cloud />
                    </h1>
                </div>
                <span className="lesson-banner-number" aria-hidden="true">
                    01
                </span>
            </header>

            <section className="lesson-progress" aria-labelledby="lesson-progress-title">
                <div className="lesson-progress-copy">
                    <h2 id="lesson-progress-title">
                        <Cloud />
                        TIẾN ĐỘ CỦA BẠN
                        <Cloud />
                    </h2>
                    <p className="lesson-progress-state">
                        <span className="lesson-progress-ring" aria-hidden="true" />
                        Chưa tải được tiến độ
                    </p>
                    <p className="lesson-progress-note">Tiến độ sẽ hiển thị khi có dữ liệu học tập.</p>
                </div>
                <div
                    className="lesson-progress-track"
                    role="progressbar"
                    aria-label="Tiến độ học bài chưa khả dụng"
                    aria-valuetext="Chưa có dữ liệu"
                />
            </section>

            <nav className="lesson-tabs" aria-label="Nội dung bài học">
                <div className="lesson-tabs-items">
                    {['Danh sách từ', 'Flash Card', 'Writing', 'Test'].map((label) => (
                        <button
                            key={label}
                            type="button"
                            onClick={() => setNotice(`Nội dung ${label} chưa khả dụng. Vui lòng thử lại sau.`)}
                        >
                            {label}
                        </button>
                    ))}
                    <a className="is-current" href="#lesson-history" aria-current="page">
                        Lịch sử
                    </a>
                </div>
                <Cloud className="lesson-tabs-flourish" />
            </nav>

            <section
                className="lesson-history-panel"
                id="lesson-history"
                aria-labelledby="lesson-history-title"
                aria-busy={refreshing}
            >
                <div className="lesson-history-heading">
                    <h2 id="lesson-history-title">
                        Lịch sử học bài <Cloud />
                    </h2>
                    <button
                        className="lesson-history-button"
                        type="button"
                        onClick={refreshHistory}
                        disabled={refreshing}
                    >
                        <RefreshIcon spinning={refreshing} />
                        {refreshing ? 'Đang tải...' : 'Cập nhật'}
                    </button>
                </div>
                <div className="lesson-history-error">
                    <p>Chưa thể thực hiện. Vui lòng kiểm tra cấu hình hoặc thử lại sau.</p>
                    <button
                        className="lesson-history-button"
                        type="button"
                        onClick={refreshHistory}
                        disabled={refreshing}
                    >
                        {refreshing ? 'Đang tải lịch sử...' : 'Tải lại lịch sử'}
                    </button>
                </div>
                <p className="lesson-history-notice" role="status" aria-live="polite">
                    {notice}
                </p>
            </section>
        </AppLayout>
    );
}
