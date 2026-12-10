import { Head } from '@inertiajs/react';
import type { ReactNode } from 'react';
import '../../../css/home.css';
import { HomeNavigation } from '../home/home-navigation';

export function AppLayout({
    children,
    navigation,
    className = '',
    activePage = 'home',
}: {
    children: ReactNode;
    navigation?: ReactNode;
    className?: string;
    activePage?: 'home' | 'vocabulary';
}) {
    return (
        <div className={`cultivation-home ${className}`.trim()}>
            <Head>
                <meta name="theme-color" content="#153e34" />
                <meta name="color-scheme" content="light" />
            </Head>
            <a className="skip" href="#main">
                Đến nội dung chính
            </a>
            {navigation ?? <HomeNavigation activePage={activePage} />}
            <main id="main" className="main" tabIndex={-1}>
                {children}
            </main>
        </div>
    );
}
