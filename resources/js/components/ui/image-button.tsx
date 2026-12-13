import { Link } from '@inertiajs/react';
import type { ComponentPropsWithRef, ReactNode, Ref } from 'react';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import { LoadingSpinner } from './loading';
import styles from './image-button.module.css';

type ImageButtonProps = {
    busy?: boolean;
    icon?: ReactNode;
    disabled?: boolean;
} & (
    | (ComponentPropsWithRef<'button'> & { href?: never })
    | (Omit<ComponentPropsWithRef<typeof Link>, 'as' | 'ref'> & { href: string; ref?: Ref<HTMLAnchorElement> })
);

export function ImageButton({
    children,
    className = '',
    disabled,
    busy = false,
    icon = <ArrowRightIcon width={23} height={23} aria-hidden="true" />,
    ...props
}: ImageButtonProps) {
    const classes = `${styles.button} ${className}`.trim();
    const content = (
        <>
            <span>{children}</span>
            {busy ? <LoadingSpinner size={21} /> : icon}
        </>
    );
    if (props.href !== undefined) {
        return (
            <Link
                {...props}
                data-image-button
                className={classes}
                aria-disabled={disabled || busy || undefined}
                aria-busy={busy || undefined}
                tabIndex={disabled || busy ? -1 : props.tabIndex}
                onClick={(event) => {
                    if (disabled || busy) event.preventDefault();
                    else {
                        props.onClick?.(event);
                        if (props.href.startsWith('#') && !event.defaultPrevented) {
                            event.preventDefault();
                            window.location.hash = props.href;
                        }
                    }
                }}
            >
                {content}
            </Link>
        );
    }
    return (
        <button
            {...props}
            data-image-button
            type={props.type ?? 'button'}
            className={classes}
            disabled={disabled || busy}
            aria-busy={busy || undefined}
        >
            {content}
        </button>
    );
}
