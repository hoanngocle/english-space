import { Bars3Icon } from '@heroicons/react/24/outline';
import { Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { assetPath } from '../home/skills';

export function AppHeader({
    sidebarId,
    collapsed,
    onToggleSidebar,
    breadcrumb,
}: {
    sidebarId: string;
    collapsed: boolean;
    onToggleSidebar: () => void;
    breadcrumb?: ReactNode;
}) {
    const toggleLabel = collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng';

    return (
        <header className="app-header">
            <button
                type="button"
                className="sidebar-toggle"
                aria-label={toggleLabel}
                title={toggleLabel}
                aria-controls={sidebarId}
                aria-expanded={!collapsed}
                onClick={onToggleSidebar}
            >
                <Bars3Icon aria-hidden="true" />
            </button>
            {breadcrumb ?? (
                <Link href="/" className="mobile-brand">
                    <img src={assetPath + 'logo-pavilion.webp'} alt="" />
                    <span>E. SPACE</span>
                </Link>
            )}
        </header>
    );
}
