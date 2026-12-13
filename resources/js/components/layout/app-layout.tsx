import { Head } from '@inertiajs/react';
import { type ReactNode, useEffect, useId, useState } from 'react';
import '../../../css/home.css';
import '../../../css/ornate-frame.css';
import { AppHeader } from './app-header';
import { type ActivePage, Sidebar } from './sidebar';

const sidebarPreference = 'english-space:sidebar-collapsed';

export function AppLayout({
    children,
    breadcrumb,
    className = '',
    activePage = 'home',
}: {
    children: ReactNode;
    breadcrumb?: ReactNode;
    className?: string;
    activePage?: ActivePage;
}) {
    const sidebarId = useId();
    const [collapsed, setCollapsed] = useState(false);
    const [animateSidebar, setAnimateSidebar] = useState(false);
    const [inGame, setInGame] = useState(false);

    useEffect(() => {
        setInGame(window.frameElement?.id === 'idle-window');
        try {
            setCollapsed(window.localStorage.getItem(sidebarPreference) === 'true');
        } catch {
            // Browsers may disable access to local storage.
        }
    }, []);

    function toggleSidebar() {
        const next = !collapsed;
        setAnimateSidebar(true);
        setCollapsed(next);
        try {
            window.localStorage.setItem(sidebarPreference, String(next));
        } catch {
            // The current layout still responds to the toggle.
        }
    }

    if (inGame && activePage === 'idle') {
        return (
            <div
                className={`cultivation-home ${className}`}
                style={{ display: 'block', minHeight: '100dvh', padding: 14 }}
            >
                {children}
            </div>
        );
    }
    return (
        <div
            className={`cultivation-home ${className}`.trim()}
            data-sidebar-collapsed={collapsed}
            data-sidebar-animated={animateSidebar}
        >
            <Head>
                <meta name="theme-color" content="#153e34" />
                <meta name="color-scheme" content="light" />
            </Head>
            <a className="skip" href="#main">
                Đến nội dung chính
            </a>
            <Sidebar id={sidebarId} activePage={activePage} collapsed={collapsed} />
            <div className="app-body">
                <AppHeader
                    sidebarId={sidebarId}
                    collapsed={collapsed}
                    onToggleSidebar={toggleSidebar}
                    breadcrumb={breadcrumb}
                />
                <main id="main" className="main" tabIndex={-1}>
                    {children}
                </main>
            </div>
        </div>
    );
}
