import { ProgressBar } from '../progress-bar';
import type { ProgressionSummary } from '../../lib/progression/types';

export function CultivationProgress({ summary }: { summary: ProgressionSummary | null }) {
    const max = summary ? summary.currentLevelExp + summary.expToNextLevel : 0;
    return (
        <section className="progression" id="journey" aria-label="Cảnh giới và tiến độ học tập">
            <div className="panel-background" aria-hidden="true" />
            <div className="realm">
                <img
                    className="realm-emblem"
                    src="/cultivation-home/assets/realm-emblem.webp"
                    alt=""
                    width="1075"
                    height="1103"
                />
                <div className="realm-copy">
                    <h2>
                        <img className="realm-cloud-left" src="/cultivation-home/assets/ornament-cloud.webp" alt="" />
                        {summary?.realmName ?? 'Cảnh giới'}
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
                        {summary ? `${summary.currentLevelExp} / ${max} EXP` : 'Chưa có dữ liệu EXP'}
                    </span>
                </div>
                {summary ? (
                    <ProgressBar
                        className="experience-track"
                        value={summary.currentLevelExp}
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
                                : `Còn ${summary.expToNextLevel} EXP đến cấp tiếp theo`
                            : 'Tiến độ sẽ hiển thị khi có dữ liệu học tập.'}
                    </span>
                    <span className="numeric">{summary ? `Tổng ${summary.totalExp} EXP` : '— EXP'}</span>
                </div>
            </div>
        </section>
    );
}
