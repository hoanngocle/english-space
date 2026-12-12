import { Link } from '@inertiajs/react';
import { assetPath } from '../home/skills';

export function LearningBreadcrumb({ section, href, current }: { section: string; href?: string; current?: string }) {
    return (
        <nav className="learning-breadcrumb ornate-frame" aria-label="Đường dẫn">
            <Link href="/">
                <img src={assetPath + 'icon-home.webp'} alt="" />
                <span>Home</span>
            </Link>
            <span aria-hidden="true">/</span>
            {href ? <Link href={href}>{section}</Link> : <span aria-current="page">{section}</span>}
            {current && (
                <>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page">{current}</span>
                </>
            )}
        </nav>
    );
}
