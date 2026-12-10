export function ProgressBar({
    value,
    max,
    label,
    className = 'memory-track',
}: {
    value: number;
    max: number;
    label: string;
    className?: string;
}) {
    const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
    return (
        <div
            className={className}
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={value}
            aria-valuetext={`${value} / ${max}`}
        >
            <span
                className={className === 'experience-track' ? 'experience-fill' : 'memory-fill'}
                style={{ width: `${percent}%` }}
            />
            {className === 'experience-track' && <span className="experience-glint" aria-hidden="true" />}
        </div>
    );
}
