import { Link } from '@inertiajs/react';

export default function AuthBrand() {
    return (
        <Link className="auth-brand" href="/" aria-label="English Space — Trang chủ">
            <span className="auth-brand-mark" aria-hidden="true">
                e.
            </span>
            <span className="auth-brand-name">
                ENGLISH SPACE
                <span className="auth-brand-rule" aria-hidden="true">
                    <svg viewBox="0 0 40 24" fill="none">
                        <path d="M20 4c-8-9-13 3-7 5-12-4-15 8-4 8 0 7 10 6 11 1 1 5 11 6 11-1 11 0 8-12-4-8 6-2 1-14-7-5Z" />
                        <path d="m20 8 5 4-5 5-5-5 5-4Z" />
                    </svg>
                </span>
            </span>
        </Link>
    );
}
