import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import LessonDetail from '../../components/vocabulary/lesson-detail';
import type { Lesson, LessonSummary } from '../../components/vocabulary/catalog';
import type { EssentialTab, PublicBookSection } from '../../lib/essential/types';
import '../../../css/learning.css';

export default function VocabularyLesson({
    lesson,
    navigation,
    sections,
    initialTab,
}: {
    lesson: Lesson;
    navigation: Pick<LessonSummary, 'slug' | 'title' | 'count'>[];
    sections: Partial<Record<EssentialTab, PublicBookSection>> | null;
    initialTab?: 'history';
}) {
    return (
        <AppLayout
            activePage="vocabulary"
            className="learning-page vocabulary-lesson-page"
            breadcrumb={<LearningBreadcrumb section="Từ vựng" href="/tu-vung" current={lesson.title} />}
        >
            <LessonDetail
                key={`${lesson.slug}:${initialTab ?? 'list'}`}
                lesson={lesson}
                navigation={navigation}
                sections={sections ?? undefined}
                initialTab={initialTab}
            />
        </AppLayout>
    );
}
