import { ProgressBar } from '../progress-bar';

export function CultivationProgress() {
    return (
        <section className="progression" id="journey" aria-label="Cảnh giới và tiến độ minh họa">
            <div className="panel-background" aria-hidden="true"></div>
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
                        Luyện Khí
                        <img src="/cultivation-home/assets/ornament-cloud.webp" alt="" />
                    </h2>
                </div>
            </div>
            <div className="experience">
                <div className="experience-top">
                    <h3>
                        Level <strong>1</strong>
                    </h3>
                    <span className="numeric">0 / 281 EXP</span>
                </div>
                <ProgressBar className="experience-track" value={0} max={281} label="EXP minh họa" />
                <div className="experience-bottom">
                    <span>
                        Cảnh giới tiếp theo: <strong>Trúc Cơ</strong>
                    </span>
                    <span className="numeric">Tổng 0 EXP</span>
                </div>
            </div>
        </section>
    );
}
