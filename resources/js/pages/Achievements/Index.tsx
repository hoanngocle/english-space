import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import '../../../css/learning.css';
import Achievements from '../../components/achievements/achievements';
import { buildCollection } from '../../lib/achievements/collection';
import { summarizeActivity } from '../../lib/achievements/summary';
import type { AchievementsData } from '../../lib/achievements/summary';
import type { ProgressionSummary } from '../../lib/progression/types';
export default function AchievementsIndex({
    today,
    data: loadedData,
    progression = null,
}: {
    today: string;
    data?: AchievementsData | null;
    progression?: ProgressionSummary | null;
}) {
    const data = loadedData ?? {
        ...summarizeActivity([], today),
        days: [],
        today,
        totalSessions: 0,
        collection: buildCollection([], []),
    };
    return (
        <AppLayout
            className="learning-page"
            activePage="achievements"
            breadcrumb={<LearningBreadcrumb section="Thành tích" />}
        >
            <Achievements
                key={loadedData ? 'loaded' : 'unavailable'}
                data={data}
                progression={progression}
                unavailable={!loadedData}
            />
        </AppLayout>
    );
}
