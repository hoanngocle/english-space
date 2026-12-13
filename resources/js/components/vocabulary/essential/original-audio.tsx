import { ImageButton } from '../../ui/image-button';
import { useEffect, useRef, useState } from 'react';
import AudioSpeed from './audio-speed';

const stopEvent = 'vocabulary-stop-audio';

export default function OriginalAudio({ src, active }: { src: string; active: boolean }) {
    const player = useRef<HTMLAudioElement>(null);
    const [speed, setSpeed] = useState('1');
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        const audio = player.current;
        function stop(event: Event) {
            if ((event as CustomEvent).detail !== audio) audio?.pause();
        }
        window.addEventListener(stopEvent, stop);
        return () => {
            audio?.pause();
            window.removeEventListener(stopEvent, stop);
        };
    }, [src]);

    useEffect(() => {
        if (!active) player.current?.pause();
    }, [active]);

    return (
        <div className="essential-audio essential-originalAudio">
            <audio
                ref={player}
                src={src}
                controls
                preload="none"
                aria-label="Audio gốc của bài Listening"
                onPlay={() => window.dispatchEvent(new CustomEvent(stopEvent, { detail: player.current }))}
                onLoadedMetadata={() => {
                    if (player.current) player.current.playbackRate = Number(speed);
                }}
                onCanPlay={() => setFailed(false)}
                onError={() => setFailed(true)}
            />
            <AudioSpeed
                value={speed}
                onChange={(value) => {
                    setSpeed(value);
                    if (player.current) player.current.playbackRate = Number(value);
                }}
            />
            {failed && (
                <p className="study-error" role="alert">
                    Chưa tải được audio gốc.{' '}
                    <ImageButton
                        type="button"

                        onClick={() => {
                            setFailed(false);
                            player.current?.load();
                        }}
                    >
                        Thử tải lại
                    </ImageButton>{' '}
                    <a href={src} target="_blank" rel="noreferrer">
                        Mở file audio
                    </a>
                </p>
            )}
        </div>
    );
}
