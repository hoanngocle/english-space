import { Head } from '@inertiajs/react';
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
        <AppLayout className="learning-page" activePage="achievements">
            <Head title="Thành tích — E. SPACE" />
            <LearningBreadcrumb section="Thành tích" />
            {!loadedData && (
                <p className="learning-service-notice" role="status">
                    Chưa tải được dữ liệu thành tích. Các cột mốc sẽ cập nhật khi kết nối dữ liệu học tập.
                </p>
            )}
            <Achievements data={data} progression={progression} unavailable={!loadedData} />
        </AppLayout>
    );
}
