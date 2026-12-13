import { Link } from '@inertiajs/react';
import { AccountMenu } from '../auth/account-menu';
import { assetPath, skillPaths } from '../home/skills';

const navigation = [
    { id: 'home', label: 'Trang chủ', icon: 'icon-home.webp', href: '/' },
    { id: 'vocabulary', label: 'Từ vựng', icon: 'icon-book.webp', href: skillPaths.vocabulary },
    { id: 'achievements', label: 'Thành tích', icon: 'icon-trophy.webp', href: '/achievements' },
    { id: 'grammar', label: 'Ngữ pháp', icon: 'icon-grammar.webp', href: skillPaths.grammar },
    { id: 'ets', label: 'Luyện đề', icon: 'icon-exam.webp', href: skillPaths.ets },
    { id: 'wiki', label: 'Wiki', icon: 'icon-layers.webp', href: '/wiki' },
] as const;

export type ActivePage = (typeof navigation)[number]['id'] | 'admin' | 'idle';

export function Sidebar({ activePage, id, collapsed }: { activePage: ActivePage; id: string; collapsed: boolean }) {
    return (
        <aside className="sidebar" id={id}>
            <div className="sidebar-content">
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
                    {navigation.map(({ id, label, icon, href }) => (
                        <Link
                            key={id}
                            className={id === activePage ? 'nav-item current' : 'nav-item'}
                            href={href}
                            aria-current={id === activePage ? 'page' : undefined}
                            aria-label={label}
                            title={collapsed ? label : undefined}
                        >
                            <img src={assetPath + icon} alt="" />
                            <span>{label}</span>
                        </Link>
                    ))}
                </nav>
            </div>
            <div className="app-account">
                <AccountMenu />
            </div>
        </aside>
    );
}
