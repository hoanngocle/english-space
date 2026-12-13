import { Form, Link, usePage } from '@inertiajs/react';
import { ArrowRightEndOnRectangleIcon, ChevronDownIcon, UserCircleIcon } from '@heroicons/react/24/outline';
import { useId, useRef, useState } from 'react';
import dropdown from '../ui/dropdown.module.css';
import './account-menu.css';

interface Account {
    id: string;
    name: string;
    email: string;
    role: 'admin' | 'learner';
}

export function AccountMenu() {
    const { auth } = usePage<{ auth?: { user: Account | null } }>().props;
    const user = auth?.user;
    const [open, setOpen] = useState(false);
    const id = useId();
    const trigger = useRef<HTMLButtonElement>(null);
    if (!user)
        return (
            <Link className="account-trigger" href="/login" aria-label="Đăng nhập" title="Đăng nhập">
                <ArrowRightEndOnRectangleIcon aria-hidden="true" />
                <span>Đăng nhập</span>
            </Link>
        );
    const name = user.name?.trim() || 'Tài khoản';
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
                className={`account-trigger ${dropdown.trigger}`}
                type="button"
                aria-label={name}
                title={name}
                aria-expanded={open}
                aria-controls={id}
                onClick={() => setOpen(!open)}
            >
                <UserCircleIcon aria-hidden="true" />
                <span>{name}</span>
                <ChevronDownIcon className="account-chevron" aria-hidden="true" />
            </button>
            <div className={`account-dropdown ${dropdown.menu}`} hidden={!open} id={id}>
                <p>{user.email}</p>
                <Link className={dropdown.menuItem} href="/tu-tien">
                    Tu tiên
                </Link>
                {user.role === 'admin' && (
                    <Link className={dropdown.menuItem} href="/admin/users">
                        Quản lý tài khoản
                    </Link>
                )}
                <Form action="/logout" method="post">
                    {({ processing }) => (
                        <button className={dropdown.menuItem} type="submit" disabled={processing}>
                            {processing ? 'Đang đăng xuất…' : 'Đăng xuất'}
                        </button>
                    )}
                </Form>
            </div>
        </div>
    );
}
