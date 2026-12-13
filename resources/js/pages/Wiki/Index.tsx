import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import { RealmIcon } from '../../components/progression/realm-icon';
import { WikiSectionLinks } from './section-links';
import '../../../css/learning.css';
import './wiki.css';

type Realm = {
    key: string;
    name: string;
    phase: 'inner_world' | 'immortal' | 'divine' | 'hong_mong';
    levelFrom: number;
    levelTo: number;
    requiredExp: number;
};

const phases = [
    { key: 'inner_world', name: 'Nội thế giới' },
    { key: 'immortal', name: 'Tiên Giới' },
    { key: 'divine', name: 'Thần Giới' },
    { key: 'hong_mong', name: 'Hồng Mông Giới' },
] as const;

export default function WikiIndex({
    realms,
    maxLevel,
    maxLevelExp,
    stages,
}: {
    realms: Realm[];
    maxLevel: number;
    maxLevelExp: number;
    stages: string[];
}) {
    const finalRealm = realms[realms.length - 1];
    return (
        <AppLayout
            className="learning-page wiki-page"
            activePage="wiki"
            breadcrumb={<LearningBreadcrumb section="Wiki" />}
        >
            <article className="wiki-content">
                <WikiSectionLinks current="realms" />
                <header className="wiki-heading ornate-frame">
                    <RealmIcon realmKey={finalRealm.key} size={98} />
                    <div>
                        <h1>Cảnh giới tu luyện</h1>
                        <p>
                            {maxLevel} Level qua {realms.length} cảnh giới, từ Phàm Nhân đến {finalRealm.name}.
                        </p>
                    </div>
                </header>

                <section className="wiki-rules" aria-labelledby="wiki-rules">
                    <h2 id="wiki-rules">Cách tu luyện</h2>
                    <dl>
                        <div>
                            <dt>Nhận EXP</dt>
                            <dd>
                                Luyện viết, kiểm tra từ vựng và làm bài Essential để nhận EXP theo kết quả. Flashcard
                                ghi nhận tiến độ ôn từ.
                            </dd>
                        </div>
                        <div>
                            <dt>Lên Level</dt>
                            <dd>
                                Máy chủ cộng EXP một lần cho mỗi lượt nộp và lấy Level cao nhất đã đủ mốc EXP tích lũy.
                            </dd>
                        </div>
                        <div>
                            <dt>Đột phá</dt>
                            <dd>
                                Phàm Nhân chỉ có Level 1. Từ Luyện Khí (Level 2) đến Thượng Vị Thần, mỗi cảnh giới có
                                bốn kỳ theo thứ tự {stages.join(' → ')}. Bạn đạt Chân Thần ở Level 90 rồi trải qua bốn
                                kỳ này ở Level 91–94. Từ Thần Vương trở đi, mỗi cảnh giới có một Level. Khi sang cảnh
                                giới kế tiếp, kết quả bài học sẽ báo Đột phá.
                            </dd>
                        </div>
                        <div>
                            <dt>Level tối đa</dt>
                            <dd>
                                {finalRealm.name} ở Level {maxLevel}, cần {maxLevelExp.toLocaleString('vi-VN')} EXP. Sau
                                mốc này, tổng EXP tiếp tục được ghi nhận.
                            </dd>
                        </div>
                    </dl>
                    <details className="wiki-exp-calculation">
                        <summary>Cách tính EXP theo kết quả</summary>
                        <p>
                            Mỗi câu từ vựng có 16 EXP cơ bản, đọc hiểu 80 EXP và nghe hiểu 120 EXP. Bài nghe được tính
                            chung cả 4 phần. Tổng EXP cơ bản của lượt học được nhân theo tỉ lệ đúng rồi làm tròn xuống.
                        </p>
                        <ul>
                            <li>Sai toàn bộ · ×0</li>
                            <li>Có câu đúng, dưới 50% · ×0,5</li>
                            <li>Từ 50% đến dưới 90% · ×0,7</li>
                            <li>Từ 90% đến dưới 100% · ×1,5</li>
                            <li>Đúng toàn bộ · ×2</li>
                        </ul>
                    </details>
                </section>

                {phases.map(({ key, name }) => (
                    <section className="wiki-milestones" key={key} aria-labelledby={`wiki-${key}`}>
                        <h2 id={`wiki-${key}`}>{name}</h2>
                        <table aria-labelledby={`wiki-${key}`}>
                            <thead>
                                <tr>
                                    <th scope="col">Cảnh giới</th>
                                    <th scope="col">Level</th>
                                    <th scope="col">EXP mở cảnh giới</th>
                                </tr>
                            </thead>
                            <tbody>
                                {realms
                                    .filter((realm) => realm.phase === key)
                                    .map((realm) => (
                                        <tr key={realm.key}>
                                            <th scope="row">
                                                <span className="wiki-realm-name">
                                                    <RealmIcon realmKey={realm.key} size={40} lazy />
                                                    {realm.name}
                                                </span>
                                            </th>
                                            <td>
                                                {realm.levelFrom === realm.levelTo
                                                    ? realm.levelFrom
                                                    : `${realm.levelFrom}–${realm.levelTo}`}
                                            </td>
                                            <td>{realm.requiredExp.toLocaleString('vi-VN')}</td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </section>
                ))}
            </article>
        </AppLayout>
    );
}
