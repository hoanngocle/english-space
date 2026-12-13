import { useId } from 'react';

const shapes = [
    [/Khỉ|Viên/, 'ape'],
    [/Xà|Giao|Long/, 'dragon'],
    [/Quy|Giải/, 'shell'],
    [/Hạc|Điểu|Loan|Ô$|Ưng|Bằng|Băng Hoàng/, 'bird'],
    [/Ngư|Kình|Côn/, 'fish'],
    [/Trùng|Điệp/, 'moth'],
    [/Nhãn|Hồn|Quỷ|Đăng|Phách|Thủy Mẫu/, 'spirit'],
    [/Thú|Lang|Hồ|Lộc|Thử|Trạch/, 'beast'],
    [/Nhân|Tướng|Giáp|Binh|Thủ Vệ|La Hán|Thi Vương|Kỵ/, 'guard'],
] as const;

export function Opponent({ name, boss }: { name: string; boss: boolean }) {
    const id = useId().replaceAll(':', '');
    if (name.includes('Hổ'))
        return (
            <img
                src="/idle/assets/ho-vang.webp"
                alt={name}
                style={{
                    filter: name.includes('Bạch')
                        ? 'grayscale(1) brightness(1.45)'
                        : boss
                          ? 'saturate(1.6)'
                          : undefined,
                }}
            />
        );
    const kind = shapes.find(([match]) => match.test(name))?.[1] ?? 'mage';
    const hue = /Hỏa|Xích|Hồng/.test(name)
        ? 9
        : /Băng|Hàn|Tuyết|Thủy/.test(name)
          ? 190
          : Array.from(name).reduce((v, c) => (v * 31 + c.charCodeAt(0)) % 360, 0);
    const tone = (level: number) => 'hsl(' + hue + ' ' + (name.includes('Xám') ? 9 : 57) + '% ' + level + '%)';
    const rim = boss ? '#ffbf50' : '#ffe8ad';
    const coat = 'url(#' + id + ')';
    const dark = tone(15);
    const animal = ['ape', 'beast', 'shell'].includes(kind);
    return (
        <svg role="img" aria-label={name} viewBox="0 0 240 188" className="spirit">
            <defs>
                <linearGradient id={id} x1="0" x2=".4" y1="0" y2="1">
                    <stop stopColor={tone(80)} />
                    <stop offset=".43" stopColor={tone(40)} />
                    <stop offset="1" stopColor={dark} />
                </linearGradient>
                <radialGradient id={id + 'a'}>
                    <stop stopColor={rim} />
                    <stop offset=".6" stopColor={tone(60)} stopOpacity=".7" />
                    <stop offset="1" stopColor={tone(60)} stopOpacity="0" />
                </radialGradient>
            </defs>
            <ellipse cx="120" cy="92" rx="120" ry="92" fill={'url(#' + id + 'a)'} />
            {boss && (
                <g stroke={rim} fill="none">
                    <circle cx="120" cy="90" r="74" strokeWidth="4" strokeDasharray="1 6" />
                    <circle cx="120" cy="90" r="68" />
                </g>
            )}
            <g fill={coat} stroke={dark} strokeWidth="2.2" strokeLinejoin="round">
                {animal ? (
                    <g>
                        {kind === 'ape' ? (
                            <path d="M142 143C216 184 235 62 187 60C160 58 164 92 192 81C154 122 139 49 186 42C251 34 239 201 142 163Z" />
                        ) : kind === 'shell' ? (
                            <path d="M70 132Q111 -30 190 75L216 140L169 145Z" />
                        ) : (
                            <path d="M145 127Q201 104 226 41Q239 139 173 149Z" />
                        )}
                        <path d="M49 134Q61 49 108 53C121 51 143 77 167 102Q196 117 184 157L209 169L164 169L134 130L79 152L83 171L33 171L52 158Z" />
                        <path d="M86 64Q146 51 150 112L123 151L134 165L86 166L106 152L111 119Z" />
                        <path d="M39 87L17 49L59 64L108 49L94 84L106 116L68 141L30 122Z" />
                        {kind === 'ape' && (
                            <>
                                <circle cx="34" cy="91" r="15" />
                                <circle cx="93" cy="89" r="16" />
                                <path
                                    fill="#c28b5c"
                                    d="M34 90Q40 72 60 90Q89 68 84 99L77 109Q92 134 52 132Q29 127 41 109Z"
                                />
                            </>
                        )}
                        {kind === 'shell' && (
                            <path stroke={rim} fill="none" d="M130 55L149 103L180 74M149 103L181 123L207 109" />
                        )}
                        <path fill={dark} d="M33 89L54 99L43 103ZM87 87L62 100L71 105ZM45 113L61 113L54 121Z" />
                        <path d="M39 96L49 100M67 101L78 95" stroke={rim} strokeWidth="4" />
                    </g>
                ) : kind === 'dragon' || kind === 'fish' ? (
                    <g>
                        <path d="M48 65C136 0 188 98 125 118C69 138 178 164 202 87L231 58L220 99L237 115L199 115C148 215 14 148 85 100C132 73 90 64 48 90Z" />
                        <path d="M41 45L78 52L124 22L99 61L128 50L96 97L40 98L14 87L37 69Z" />
                        <path d="M33 82Q68 81 65 69L83 89Q56 103 33 82" fill={dark} />
                        <path d="M46 60L65 65" stroke={rim} strokeWidth="5" />
                        <path fill="none" stroke={rim} d="M27 88Q3 116 51 134M79 96C224 39 36 167 143 154" />
                    </g>
                ) : kind === 'bird' || kind === 'moth' ? (
                    <g>
                        {[1, -1].map((side) => (
                            <path
                                key={side}
                                transform={'translate(120 0) scale(' + side + ' 1)'}
                                d={
                                    kind === 'bird'
                                        ? 'M-2 128L32 69L113 18L91 72L107 69L74 101L87 110L28 130Z'
                                        : 'M0 119Q112 -52 108 60L59 106Q124 149 42 162L0 127Z'
                                }
                            />
                        ))}
                        <path d="M122 108L102 65L64 88L91 97L115 144L167 166L148 122Z" />
                        <path stroke={rim} d="M89 80L97 82M50 75L99 116M193 75L148 116" fill="none" strokeWidth="4" />
                    </g>
                ) : kind === 'spirit' ? (
                    <g>
                        <path d="M121 7C148 52 202 53 164 114L208 151L151 136L155 176L110 133L80 163L84 121Q5 81 90 45Z" />
                        <path fill={rim} d="M65 79Q123 29 173 76Q118 132 65 79Z" />
                        <ellipse cx="112" cy="78" rx="19" ry="26" fill={dark} />
                        <circle cx="108" cy="71" r="8" fill="white" />
                    </g>
                ) : (
                    <g>
                        <path d="M97 71L144 59L175 86L212 119L171 121L202 170L136 155L109 180L87 154L48 171L72 102L39 133L26 107Z" />
                        <path d="M75 78Q57 55 93 29L130 44L171 97L127 80L119 119Z" />
                        <path fill={dark} d="M76 62L102 43L126 63L110 86L89 82Z" />
                        <path
                            fill="none"
                            stroke={rim}
                            strokeWidth="3"
                            d="M82 61L94 67M105 66L116 60M75 78L121 114L157 74M120 114L103 152M67 109L40 104M142 118L184 111"
                        />
                        {kind === 'guard' ? (
                            <path d="M68 65L51 26L90 42L111 21L135 43L162 29L143 74L102 49Z" />
                        ) : (
                            <path d="M31 54L107 16L167 51L112 43Z" />
                        )}
                        <path fill={rim} d="M97 107L112 97L123 112L109 126Z" />
                    </g>
                )}
            </g>
        </svg>
    );
}
