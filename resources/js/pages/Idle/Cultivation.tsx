import { CheckCircleIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { Form, Link, usePage } from '@inertiajs/react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import { ProgressBar } from '../../components/progress-bar';
import { RealmIcon } from '../../components/progression/realm-icon';
import { ImageButton } from '../../components/ui/image-button';
import './cultivation.css';

type Realm = { id: number; name: string; key: string };
type Cultivation = {
    realm: Realm;
    level: number;
    stage: string | null;
    totalExp: number;
    levelExp: number;
    nextLevelExp: number | null;
    grounds: string[];
    pills: number;
    locked: boolean;
    target: { realm: Realm; exp: number; ground: string; pill: string; recipe: number } | null;
};

const number = (value: number) => value.toLocaleString('vi-VN');

export default function CultivationPage({ cultivation }: { cultivation: Cultivation }) {
    const { realm, level, stage, totalExp, levelExp, nextLevelExp, grounds, pills, target } = cultivation;
    const advanced = usePage().flash.breakthrough === realm.id;
    const expNeeded = nextLevelExp === null ? 0 : Math.max(0, nextLevelExp - totalExp);
    const shortfall = target ? Math.max(0, target.exp - totalExp) : 0;
    const ready = shortfall === 0 && pills > 0 && !cultivation.locked;
    return (
        <AppLayout
            className="idle-cultivation"
            activePage="idle"
            breadcrumb={<LearningBreadcrumb section="Tu tiên" href="/tu-tien" current="Tu luyện" />}
        >
            <article className="cultivation-sheet">
                <header className="cultivation-scenery" key={realm.id} data-advanced={advanced}>
                    <div className="hero-landscape" />
                    <div className="hero-frame" />
                    <div className="cultivation-rank">
                        <p>
                            Cấp {level}
                            {stage && ` · ${stage}`}
                        </p>
                        <h1>{realm.name}</h1>
                        <p className="numeric">{number(totalExp)} EXP tích lũy</p>
                        {nextLevelExp !== null && (
                            <>
                                <ProgressBar
                                    value={Math.min(totalExp, nextLevelExp) - levelExp}
                                    max={nextLevelExp - levelExp}
                                    className="experience-track"
                                    label="EXP cấp hiện tại"
                                />
                                <p>
                                    {expNeeded
                                        ? `Còn ${number(expNeeded)} EXP đến cấp ${level + 1}`
                                        : 'Đã đủ EXP đột phá'}
                                </p>
                            </>
                        )}
                    </div>
                    {realm.key === 'mortal' ? (
                        <div className="hero-character">
                            <img src="/cultivation-home/assets/hero-character.webp" alt="" />
                        </div>
                    ) : (
                        <RealmIcon realmKey={realm.key} size={220} className="cultivation-emblem" />
                    )}
                </header>
                <div role="status" className="cultivation-result">
                    {advanced && `Đột phá thành công! Đã mở bãi ${grounds.at(-1)}.`}
                </div>
                {target ? (
                    <section className="cultivation-gate ornate-frame" aria-labelledby="gate-title">
                        <div className="cultivation-target">
                            <RealmIcon realmKey={target.realm.key} size={128} />
                            <div>
                                <p>Cảnh giới kế tiếp</p>
                                <h2 id="gate-title">{target.realm.name}</h2>
                                <p>
                                    Mở bãi <strong>{target.ground}</strong>
                                </p>
                            </div>
                        </div>
                        <div className="cultivation-cost">
                            <div className="cultivation-condition">
                                <span>{number(target.exp)} EXP tích lũy</span>
                                {shortfall ? <strong>Thiếu {number(shortfall)} EXP</strong> : <Met />}
                            </div>
                            <div className="cultivation-condition">
                                <span>1 viên {target.pill}</span>
                                {cultivation.locked ? (
                                    <strong>Đã khóa</strong>
                                ) : pills ? (
                                    <Met />
                                ) : (
                                    <strong>Thiếu 1 viên</strong>
                                )}
                            </div>
                            <p>
                                {cultivation.locked ? (
                                    <Link href="/tu-tien/tui-do" className="underline">
                                        Mở khóa đan trong túi đồ
                                    </Link>
                                ) : pills ? (
                                    `Có ${number(pills)} viên trong túi.`
                                ) : (
                                    <Link href={'/tu-tien/che-tao?recipe=' + target.recipe} className="underline">
                                        Chế {target.pill} từ nguyên liệu ở {grounds.at(-1)}
                                    </Link>
                                )}
                            </p>
                            <Form action="/tu-tien/dot-pha" method="post" options={{ preserveScroll: true }}>
                                {({ processing, errors }) => (
                                    <>
                                        <input type="hidden" name="realm_id" value={target.realm.id} />
                                        <ImageButton
                                            type="submit"
                                            disabled={!ready}
                                            busy={processing}
                                            icon={<SparklesIcon />}
                                        >
                                            {processing ? 'Đang đột phá…' : 'Đột phá'}
                                        </ImageButton>
                                        {errors.realm_id && <p role="alert">{errors.realm_id}</p>}
                                    </>
                                )}
                            </Form>
                            <p>Thành công 100%. Tiêu hao 1 viên, giữ toàn bộ EXP.</p>
                        </div>
                    </section>
                ) : (
                    <h2 className="cultivation-result">Đã đạt cấp tối đa</h2>
                )}
                <section className="cultivation-grounds">
                    <h2>Bãi săn đã mở ({grounds.length})</h2>
                    <ul>
                        {grounds.map((ground) => (
                            <li key={ground}>{ground}</li>
                        ))}
                    </ul>
                </section>
            </article>
        </AppLayout>
    );
}

function Met() {
    return (
        <span className="cultivation-met">
            <CheckCircleIcon width={19} aria-hidden="true" /> Đã đủ
        </span>
    );
}
