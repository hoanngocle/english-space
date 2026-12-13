import { ChevronDownIcon } from '@heroicons/react/24/outline';
import type { ReactNode } from 'react';
import styles from './dropdown.module.css';

type DropdownOption<Value extends string> = {
    value: Value;
    label: string;
    disabled?: boolean;
};

export default function Dropdown<Value extends string>({
    options,
    value,
    onChange,
    disabled,
    id,
    label,
    icon,
    className,
}: {
    options: readonly DropdownOption<Value>[];
    value: Value;
    onChange: (value: Value) => void;
    disabled?: boolean;
    id?: string;
    label?: string;
    icon?: ReactNode;
    className?: string;
}) {
    return (
        <span className={className ? `${styles.field} ${className}` : styles.field}>
            <select
                id={id}
                className={`${styles.trigger} ${styles.select}`}
                aria-label={label}
                value={value}
                disabled={disabled}
                data-icon={icon ? '' : undefined}
                onChange={(event) => onChange(event.currentTarget.value as Value)}
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value} disabled={option.disabled}>
                        {option.label}
                    </option>
                ))}
            </select>
            {icon && (
                <span className={styles.icon} aria-hidden="true">
                    {icon}
                </span>
            )}
            <ChevronDownIcon className={styles.chevron} aria-hidden="true" />
        </span>
    );
}
