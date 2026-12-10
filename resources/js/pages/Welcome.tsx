import { Head } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';

import '../../css/home.css';
import { CultivationProgress } from '../components/home/cultivation-progress';
import { HomeHero } from '../components/home/home-hero';
import { HomeNavigation } from '../components/home/home-navigation';
import { AppLayout } from '../components/layout/app-layout';
import { JourneyDetails } from '../components/home/learning-details';
import { SkillSection } from '../components/home/skill-section';

export default function Welcome() {
    const [journeyOpen, setJourneyOpen] = useState(false);
    const journeyTrigger = useRef<HTMLButtonElement | null>(null);
    const journeyPanel = useRef<HTMLDivElement>(null);

    function closeJourney() {
        setJourneyOpen(false);
        journeyTrigger.current?.focus({ preventScroll: true });
    }

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            if (event.key !== 'Escape' || !journeyOpen) return;
            event.preventDefault();
            closeJourney();
        }
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [journeyOpen]);

    function reveal(target: HTMLElement | null) {
        if (!target) return;
        target.focus({ preventScroll: true });
        target.scrollIntoView({
            block: 'nearest',
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
    }

    function openJourney(event: MouseEvent<HTMLButtonElement>) {
        journeyTrigger.current = event.currentTarget;
        setJourneyOpen(true);
        requestAnimationFrame(() => reveal(journeyPanel.current));
    }

    return (
        <AppLayout navigation={<HomeNavigation journeyOpen={journeyOpen} onOpenJourney={openJourney} />}>
            <Head>
                <meta name="theme-color" content="#153e34" />
                <meta name="color-scheme" content="light" />
                <link rel="preload" as="image" href="/cultivation-home/assets/hero-landscape.webp" />
                <link rel="preload" as="image" href="/cultivation-home/assets/hero-character.webp" />
            </Head>
            <HomeHero />
            <CultivationProgress />
            <JourneyDetails ref={journeyPanel} open={journeyOpen} onClose={closeJourney} />
            <SkillSection />
        </AppLayout>
    );
}
