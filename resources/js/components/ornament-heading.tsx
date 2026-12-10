import type { ReactNode } from 'react';
import { assetPath } from './home/skills';

export function OrnamentHeading({ children, id, count }: { children: ReactNode; id?: string; count?: string }) {
    return (
        <div className={`section-title${count ? ' section-title-lined' : ''}`}>
            <img src={assetPath + 'ornament-cloud.webp'} alt="" />
            <h2 id={id}>{children}</h2>
            <img className="title-flourish" src={assetPath + 'ornament-cloud.webp'} alt="" />
            {count && (
                <>
                    <span className="section-rule" aria-hidden="true" />
                    <span className="section-count">{count}</span>
                    <img className="section-end" src={assetPath + 'ornament-cloud.webp'} alt="" />
                </>
            )}
        </div>
    );
}
