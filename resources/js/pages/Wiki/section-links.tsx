import { Link } from '@inertiajs/react';

export function WikiSectionLinks({ current }: { current: 'realms' | 'items' | 'shops' }) {
    return (
        <nav className="wiki-section-links" aria-label="Các mục Wiki">
            <Link href="/wiki" aria-current={current === 'realms' ? 'page' : undefined}>
                Cảnh giới
            </Link>
            <Link href="/wiki/vat-pham" aria-current={current === 'items' ? 'page' : undefined}>
                Vật phẩm
            </Link>
            <Link href="/wiki/cua-hang" aria-current={current === 'shops' ? 'page' : undefined}>
                Cửa hàng
            </Link>
        </nav>
    );
}
