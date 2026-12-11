import { Link } from '@inertiajs/react';
import { OrnamentHeading } from '../ornament-heading';

import { assetPath, getSkills } from './skills';
import type { CatalogStats, Skill } from './skills';

function SkillCard({ skill }: { skill: Skill }) {
    return (
        <article className="skill-card" id={`${skill.id}-card`}>
            <div className="panel-background" aria-hidden="true"></div>
            <img
                className={`skill-art ${skill.imageClass}`}
                src={assetPath + skill.image}
                alt={skill.imageAlt}
                width={skill.width}
                height={skill.height}
            />
            <div className="skill-copy">
                <h3>{skill.title}</h3>
                <p className="english" lang="en">
                    {skill.english}
                </p>
                <div className={`badges${skill.id === 'grammar' ? ' grammar-badges' : ''}`}>
                    {skill.badges.map((badge) => (
                        <span key={badge.label}>
                            <img
                                className={'green' in badge && badge.green ? 'green-icon' : undefined}
                                src={assetPath + badge.icon}
                                alt=""
                            />
                            {badge.label}
                        </span>
                    ))}
                </div>
            </div>
            <Link className="jade-button card-button" href={skill.href}>
                {skill.action}
                <img className="arrow" src={assetPath + 'icon-arrow.webp'} alt="" />
            </Link>
        </article>
    );
}

export function SkillSection({ catalog }: { catalog: CatalogStats }) {
    return (
        <section className="skills" id="skills" aria-labelledby="skills-title">
            <OrnamentHeading id="skills-title">Kỹ năng</OrnamentHeading>
            <div className="skill-grid">
                {getSkills(catalog).map((skill) => (
                    <SkillCard key={skill.id} skill={skill} />
                ))}
            </div>
        </section>
    );
}
