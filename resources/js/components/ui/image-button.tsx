import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import { LoadingSpinner } from './loading';
import styles from './image-button.module.css';

type ImageButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    busy?: boolean;
    icon?: ReactNode;
};

export function ImageButton({
    children,
    className = '',
    type = 'button',
    disabled,
    busy = false,
    icon = <ArrowRightIcon width={23} height={23} aria-hidden="true" />,
    ...props
}: ImageButtonProps) {
    return (
        <button
            {...props}
            type={type}
            className={`${styles.button} ${className}`.trim()}
            disabled={disabled || busy}
            aria-busy={busy || undefined}
        >
            <span>{children}</span>
            {busy ? <LoadingSpinner size={21} /> : icon}
        </button>
    );
}
