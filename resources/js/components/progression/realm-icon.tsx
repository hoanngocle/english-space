type RealmIconProps = {
    realmKey?: string;
    size: number;
    className?: string;
    lazy?: boolean;
};

export function RealmIcon({ realmKey, size, className, lazy = false }: RealmIconProps) {
    if (!realmKey || realmKey === 'mortal') return null;

    const resolution = size > 80 ? 256 : 80;
    return (
        <picture className="contents">
            <source media="(prefers-reduced-motion: reduce)" srcSet={`/realm-icons/png-256/${realmKey}.png`} />
            <img
                className={className}
                src={`/realm-icons/webp-${resolution}/${realmKey}.webp`}
                width={size}
                height={size}
                loading={lazy ? 'lazy' : 'eager'}
                alt=""
            />
        </picture>
    );
}
