declare module 'virtual:ui-fixture-data' {
    import type { Lesson, LessonSummary } from '../../resources/js/components/vocabulary/catalog';
    import type { PublicBookSection, EssentialTab } from '../../resources/js/lib/essential/types';
    import type { PublicEtsTest } from '../../resources/js/lib/ets/types';
    import type { CatalogStats } from '../../resources/js/components/home/skills';
    const fixture: {
        lesson: Lesson;
        firstLesson: Lesson;
        lessons: LessonSummary[];
        sections: Record<EssentialTab, PublicBookSection>;
        test: PublicEtsTest;
        catalog: CatalogStats;
    };
    export default fixture;
}
