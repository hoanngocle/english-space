import { ProgressBar } from '../progress-bar';
import { RealmIcon } from '../progression/realm-icon';
import type { ProgressionSummary } from '../../lib/progression/types';

export function CultivationProgress({ summary }: { summary: ProgressionSummary | null }) {
    const max = summary?.isMaxLevel ? 1 : (summary?.currentLevelExp ?? 0) + (summary?.expToNextLevel ?? 0);
    const number = (value: number) => value.toLocaleString('vi-VN');
    return (
        <section className="progression" id="journey" aria-label="Cảnh giới và tiến độ học tập">
            <div className="panel-background" aria-hidden="true" />
            <div className="realm">
                <RealmIcon className="realm-emblem" realmKey={summary?.realmKey} size={144} />
                <div className="realm-copy">
                    <h2>
                        <img className="realm-cloud-left" src="/cultivation-home/assets/ornament-cloud.webp" alt="" />
                        <span>{summary?.realmName ?? 'Cảnh giới'}</span>
                        <img src="/cultivation-home/assets/ornament-cloud.webp" alt="" />
                    </h2>
                    {summary?.stageName && <p>{summary.stageName}</p>}
                </div>
            </div>
            <div className="experience">
                <div className="experience-top">
                    <h3>
                        Level <strong>{summary?.level ?? '—'}</strong>
                    </h3>
                    <span className="numeric">
                        {summary
                            ? summary.isMaxLevel
                                ? 'Level tối đa'
                                : `${number(summary.currentLevelExp)} / ${number(max)} EXP`
                            : 'Chưa có dữ liệu EXP'}
                    </span>
                </div>
                {summary ? (
                    <ProgressBar
                        className="experience-track"
                        value={summary.isMaxLevel ? max : summary.currentLevelExp}
                        max={max || 1}
                        label="Tiến độ EXP"
                    />
                ) : (
                    <div
                        className="progress experience-track"
                        role="progressbar"
                        aria-label="Tiến độ EXP"
                        aria-valuetext="Chưa có dữ liệu"
                    />
                )}
                <div className="experience-bottom">
                    <span>
                        {summary
                            ? summary.isMaxLevel
                                ? 'Đã đạt cấp tối đa'
                                : `Còn ${number(summary.expToNextLevel)} EXP đến cấp tiếp theo`
                            : 'Tiến độ sẽ hiển thị khi có dữ liệu học tập.'}
                    </span>
                    <span className="numeric">{summary ? `Tổng ${number(summary.totalExp)} EXP` : '— EXP'}</span>
                </div>
            </div>
        </section>
    );
}
