import { Link } from '@inertiajs/react';
import type { MouseEvent } from 'react';

import { assetPath, skillPaths } from './skills';

interface HomeNavigationProps {
    activePage?: 'home' | 'vocabulary';
    journeyOpen?: boolean;
    onOpenJourney?: (event: MouseEvent<HTMLButtonElement>) => void;
}

const navigation = [
    { id: 'home', label: 'Trang chủ', icon: 'icon-home.webp' },
    { id: 'vocabulary', label: 'Từ vựng', icon: 'icon-book.webp' },
    { id: 'journey', label: 'Thành tích', icon: 'icon-trophy.webp' },
    { id: 'grammar', label: 'Ngữ pháp', icon: 'icon-grammar.webp' },
    { id: 'ets', label: 'Luyện đề', icon: 'icon-exam.webp' },
] as const;

export function HomeNavigation(props: HomeNavigationProps) {
    function items(mobile = false) {
        return navigation.map((item) => {
            const current = item.id === (props.activePage ?? 'home');
            const content = (
                <>
                    <img src={assetPath + item.icon} alt="" />
                    <span>{item.label}</span>
                </>
            );

            if (item.id === 'home') {
                return (
                    <Link
                        key={item.id}
                        className={`${mobile ? '' : 'nav-item'}${current ? ' current' : ''}`}
                        href="/"
                        aria-current={current ? 'page' : undefined}
                    >
                        {content}
                    </Link>
                );
            }

            if (item.id === 'journey') {
                if (!props.onOpenJourney)
                    return (
                        <Link key={item.id} className={mobile ? undefined : 'nav-item'} href="/#journey">
                            {content}
                        </Link>
                    );
                return (
                    <button
                        key={item.id}
                        type="button"
                        className={mobile ? undefined : 'nav-item'}
                        aria-controls="journey-detail"
                        aria-expanded={props.journeyOpen}
                        onClick={props.onOpenJourney}
                    >
                        {content}
                    </button>
                );
            }

            return (
                <Link
                    key={item.id}
                    className={`${mobile ? '' : 'nav-item'}${current ? ' current' : ''}`}
                    aria-current={current ? 'page' : undefined}
                    href={skillPaths[item.id]}
                >
                    {content}
                </Link>
            );
        });
    }

    return (
        <>
            <aside className="sidebar">
                <Link className="brand" href="/" aria-label="E. SPACE — Trang chủ">
                    <img
                        className="brand-emblem"
                        src={assetPath + 'logo-pavilion.webp'}
                        alt=""
                        width="783"
                        height="518"
                    />
                    <span>E. SPACE</span>
                    <span className="brand-rule" aria-hidden="true" />
                </Link>
                <nav className="main-nav" aria-label="Điều hướng chính">
                    {items()}
                </nav>
            </aside>
            <header className="mobile-header">
                <Link href="/" className="mobile-brand">
                    <img src={assetPath + 'logo-pavilion.webp'} alt="" />
                    <span>E. SPACE</span>
                </Link>
                <a
                    href={
                        props.activePage === 'vocabulary'
                            ? '/vocabulary/asset-gallery.html'
                            : '/cultivation-home/asset-gallery.html'
                    }
                    className="mobile-preview"
                >
                    Bản xem trước
                </a>
            </header>
            <nav className="mobile-nav" aria-label="Điều hướng trên điện thoại">
                {items(true)}
            </nav>
        </>
    );
}
