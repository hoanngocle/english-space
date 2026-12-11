import { Head, usePage } from '@inertiajs/react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import '../../../css/learning.css';
import EtsWorkspace from '../../components/ets/workspace';
import type { PublicEtsTest } from '../../lib/ets/types';
export default function ExamPractice({ test, part }: { test: PublicEtsTest; part: number }) {
    const { auth } = usePage<{ auth?: { user: { id: string } | null } }>().props;
    const userId = auth?.user?.id ?? 'ui-preview';
    return (
        <AppLayout activePage="ets" className="learning-page">
            <Head title={`${test.title}${part ? ` · Part ${part}` : ''} — E. SPACE`} />
            <LearningBreadcrumb section="Luyện đề" href="/ets-2024" current={test.title} />
            <EtsWorkspace key={`${userId}:${test.id}:${part}`} userId={userId} test={test} part={part} />
        </AppLayout>
    );
}
