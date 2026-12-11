import { Head } from '@inertiajs/react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import '../../../css/learning.css';
import UserManager from '../../components/admin/user-manager';
export default function AdminUsers() {
    return (
        <AppLayout className="learning-page" activePage="admin">
            <Head title="Quản lý tài khoản — E. SPACE" />
            <LearningBreadcrumb section="Quản lý tài khoản" />
            <UserManager />
        </AppLayout>
    );
}
