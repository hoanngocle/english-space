import { Link } from '@inertiajs/react';

export function LearningBreadcrumb({ section, href, current }: { section: string; href?: string; current?: string }) {
    return (
        <nav className="learning-breadcrumb" aria-label="Đường dẫn">
            <Link href="/">Home</Link>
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
