import { Link, usePage } from '@inertiajs/react';
import { useId, useRef, useState } from 'react';
import { learningFetch } from '../../lib/learning/request';
import './account-menu.css';

interface Account {
    id: string;
    email: string;
    role: 'admin' | 'learner';
}

export function AccountMenu() {
    const { auth } = usePage<{ auth?: { user: Account | null } }>().props;
    const user = auth?.user;
    const [open, setOpen] = useState(false);
    const [notice, setNotice] = useState('');
    const id = useId();
    const trigger = useRef<HTMLButtonElement>(null);
    async function logout() {
        try {
            await learningFetch('/api/auth/logout', { method: 'POST' });
        } catch {
            setNotice('Chưa kết nối dịch vụ tài khoản. Vui lòng thử lại sau.');
        }
    }
    if (!user)
        return (
            <Link className="account-login" href="/login">
                Đăng nhập <span aria-hidden="true">↗</span>
            </Link>
        );
    return (
        <div
            className="account-menu"
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}
            onKeyDown={(event) => {
                if (event.key === 'Escape' && open) {
                    setOpen(false);
                    trigger.current?.focus();
                }
            }}
        >
            <button
                ref={trigger}
                className="account-avatar"
                type="button"
                aria-label="Tài khoản"
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen(!open)}
            >
                {user.email.slice(0, 1).toUpperCase()}
            </button>
            <div className="account-dropdown" hidden={!open} id={id}>
                <p>{user.email}</p>
                {user.role === 'admin' && <Link href="/admin/users">Quản lý tài khoản</Link>}
                <button type="button" onClick={() => void logout()}>
                    Đăng xuất
                </button>
                <p role="status">{notice}</p>
            </div>
        </div>
    );
}
