import { Head } from '@inertiajs/react';
import '../../css/home.css';
import { CultivationProgress } from '../components/home/cultivation-progress';
import { HomeHero } from '../components/home/home-hero';
import { AppLayout } from '../components/layout/app-layout';
import { SkillSection } from '../components/home/skill-section';
import type { CatalogStats } from '../components/home/skills';
import type { ProgressionSummary } from '../lib/progression/types';

export default function Welcome({
    catalog,
    progression,
}: {
    catalog: CatalogStats;
    progression: ProgressionSummary | null;
}) {
    return (
        <AppLayout className="home-page">
            <Head>
                <meta name="theme-color" content="#153e34" />
                <meta name="color-scheme" content="light" />
                <link rel="preload" as="image" href="/cultivation-home/assets/hero-landscape.webp" />
                <link rel="preload" as="image" href="/cultivation-home/assets/hero-character.webp" />
            </Head>
            <HomeHero />
            <CultivationProgress summary={progression} />
            <SkillSection catalog={catalog} />
        </AppLayout>
    );
}
