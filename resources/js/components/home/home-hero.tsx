import { ImageButton } from '../ui/image-button';
export function HomeHero() {
    return (
        <section className="hero" aria-labelledby="hero-title">
            <div className="hero-landscape" aria-hidden="true"></div>
            <div className="hero-frame" aria-hidden="true"></div>
            <div className="hero-character" aria-hidden="true">
                <img src="/cultivation-home/assets/hero-character.webp" alt="" width="1100" height="1203" />
            </div>
            <div className="hero-copy">
                <h1 id="hero-title">
                    Học tiếng Anh<span>trên con đường tu luyện.</span>
                </h1>
                <ImageButton className="hero-button" href="#skills">
                    Bắt đầu hành trình
                </ImageButton>
            </div>
        </section>
    );
}
