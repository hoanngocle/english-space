import { Link, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Opponent } from './opponent';
import './farming.css';

type Rates = { equipmentBps: number; crystalBps: number };
type Monster = { name: string; id: number };
type Ground = {
    id: number;
    name: string;
    realm: string;
    group: string;
    open: boolean;
    from: number;
    to: number;
    monsters: { normal: Monster[]; elite: Monster; boss: Monster };
    normal: Rates;
    elite: Rates;
    bossRates: Rates;
    bossWin: boolean;
    bossRounds: number;
    set: string | null;
    crystal: number;
    pill: string | null;
    materialEvery: number;
    materials: { code: string; name: string }[];
};
const windows = {
    hero: ['Nhân vật', 'portrait', 'F1', '/tu-tien/trang-bi'],
    bag: ['Túi đồ', 'bag', 'B', '/tu-tien/tui-do'],
    realm: ['Đột phá', 'lotus', 'T', '/tu-tien/tu-luyen'],
    forge: ['Cường hóa', 'hammer', 'C', '/tu-tien/trang-bi?forge=1'],
    craft: ['Chế tạo', 'furnace', 'V', '/tu-tien/che-tao'],
    shop: ['Cửa hàng', 'shop', 'P', '/tu-tien/cua-hang'],
} as const;
type Frame = keyof typeof windows;
type Panel = Frame | 'map' | 'report' | 'boss';
type Farm = {
    name: string;
    level: number;
    realm: string;
    capacity: number;
    used: number;
    pending: number;
    offlineMs: number;
    roundMs: number;
    maps: Ground[];
    fighter: { health: number; attack: number; defense: number };
    power: number;
    exp: number;
    levelExp: number;
    nextExp: number | null;
    stage: string | null;
    stones: number;
    energy: number;
    targetInterval: number;
    session: null | {
        id: number;
        map: number;
        elites: boolean;
        elapsed: number;
        material: string | null;
        boss: boolean;
        firstWin: boolean;
        recent: string[];
        remaining: number;
        duration: number;
        enemy: null | { name: string; level: number; elite: boolean; damage: number; counter: number };
        phase: 'fight' | 'search' | 'revive' | 'stopped';
        reason: null | 'full' | 'manual' | 'limit' | 'unavailable' | 'victory' | 'defeat';
        totals: {
            wins: number;
            losses: number;
            streak: number;
            elites: number;
            exp: number;
            stones: number;
            gear: number;
            crystals: number;
            materials: number;
            collected: number;
        };
    };
};

const labels = {
    exp: 'EXP',
    stones: 'Linh Thạch',
    gear: 'Trang bị',
    crystals: 'Huyền Tinh',
    materials: 'Nguyên liệu đan',
    collected: 'Nguyên liệu chọn',
};
const reasons = {
    victory: 'Thắng boss',
    defeat: 'Thua boss',
    full: 'Túi đã đầy',
    manual: 'Đã dừng',
    limit: 'Đã đủ 24 giờ offline',
    unavailable: 'Bãi săn đã đóng',
};
const format = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
function clock(ms: number) {
    const s = Math.floor(ms / 1000);
    return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':');
}

export default function Farming({ farm }: { farm: Farm }) {
    const [data, setData] = useState(farm);
    const params = new URLSearchParams(usePage().url.split('?')[1]);
    const requested = farm.maps.find((m) => m.id === Number(params.get('map')));
    const [map, setMap] = useState(requested?.id ?? farm.session?.map ?? farm.maps[0].id);
    const [material, setMaterial] = useState(
        requested ? (params.get('material') ?? '') : (farm.session?.material ?? ''),
    );
    const [panel, open] = useState<Panel | null>(requested ? 'map' : null);
    const modal = useRef<HTMLDialogElement>(null);
    const embedded = useRef<HTMLIFrameElement>(null);
    const [history, setHistory] = useState(false);
    const [elites, setElites] = useState(farm.session?.elites ?? false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState('');
    const [delta, setDelta] = useState(0);
    const waiting = useRef(false);
    const currentId = useRef(farm.session?.id);
    const s = data.session;
    const active = !!s && s.phase !== 'stopped';
    const remaining = Math.max(0, (s?.remaining ?? 0) - delta);
    const elapsed = (s?.elapsed ?? 0) + (active ? delta : 0);
    const free = data.capacity - data.used;
    const full = free === 0 || data.pending > 0;
    const area = data.maps.find((m) => m.id === (active ? s.map : map));
    const selected = data.maps.find((m) => m.id === map) ?? data.maps[0];
    const areaIndex = data.maps.findIndex((m) => m.id === s?.map);
    const weaker =
        areaIndex > 0
            ? data.maps
                  .slice(0, areaIndex)
                  .filter((m) => m.open)
                  .at(-1)
            : undefined;
    const changed = active && (s.map !== map || s.elites !== elites || (s.material ?? '') !== material);
    const t = s?.totals;
    const enemy = s?.enemy;
    const send = useCallback(
        async (action: string, choice?: { session: number; map: number; elites: boolean; material: string }) => {
            if (waiting.current) return;
            waiting.current = true;
            setBusy(true);
            try {
                const token = document.cookie
                    .split('; ')
                    .find((v) => v.startsWith('XSRF-TOKEN='))
                    ?.slice('XSRF-TOKEN='.length);
                const res = await fetch('/api/tu-tien/treo-may', {
                    method: 'POST',
                    headers: {
                        Accept: 'application/json',
                        'Content-Type': 'application/json',
                        ...(token && { 'X-XSRF-TOKEN': decodeURIComponent(token) }),
                    },
                    body: JSON.stringify({ action, ...(choice ?? { session: 0, map: 0, elites: false }) }),
                    signal: AbortSignal.timeout(15000),
                });
                if (!res.ok) {
                    const error = await res.json().catch(() => null);
                    setMessage(
                        res.status === 422 && error?.message
                            ? error.message
                            : 'Chưa đồng bộ được. Hãy kiểm tra kết nối hoặc đăng nhập lại.',
                    );
                    return;
                }
                const next: Farm = await res.json();
                if (next.session && next.session.id !== currentId.current) {
                    currentId.current = next.session.id;
                    setMap(next.session.map);
                    setMaterial(next.session.material ?? '');
                    setElites(next.session.elites);
                }
                if (choice && action !== 'sync') open(action === 'stop' ? 'report' : null);
                setData(next);
                setDelta(0);
                setMessage('');
            } catch {
                setMessage('Đang chờ kết nối lại. Tiến độ được tính theo giờ máy chủ.');
            } finally {
                waiting.current = false;
                setBusy(false);
            }
        },
        [],
    );
    useEffect(() => {
        const sync = () => {
            if (!document.hidden) void send('sync');
        };
        window.addEventListener('online', sync);
        window.addEventListener('focus', sync);
        document.addEventListener('visibilitychange', sync);
        sync();
        return () => {
            window.removeEventListener('online', sync);
            window.removeEventListener('focus', sync);
            document.removeEventListener('visibilitychange', sync);
        };
    }, [send]);
    useEffect(() => {
        if (!active && !message) return;
        const start = Date.now();
        let retry = message ? 5000 : (s?.remaining ?? 0);
        const timer = window.setInterval(() => {
            if (document.hidden) return;
            const dt = Math.max(0, Date.now() - start);
            if (active) setDelta(Math.min(dt, s.remaining));
            if (dt >= retry && !waiting.current) {
                retry = dt + 5000;
                void send('sync');
            }
        }, 250);
        return () => window.clearInterval(timer);
    }, [active, s, message, send]);
    const control = (action: string) => void send(action, { session: s?.id ?? 0, map, elites, material });
    const phase = !s
        ? 'Sẵn sàng'
        : s.reason
          ? reasons[s.reason]
          : s.phase === 'search'
            ? 'Đang tìm quái'
            : s.phase === 'revive'
              ? 'Chờ hồi sinh'
              : 'Lượt ' +
                Math.min(Math.ceil(s.duration / data.roundMs), 1 + Math.floor((s.duration - remaining) / data.roundMs));
    const lastPhase = useRef(farm.session?.phase);
    useEffect(() => {
        if (s?.phase === 'stopped' && lastPhase.current !== 'stopped' && !panel) open('report');
        lastPhase.current = s?.phase;
    }, [s, panel]);
    useEffect(() => {
        if (panel) modal.current?.showModal();
        else modal.current?.close();
        const keys = (e: KeyboardEvent) => {
            if (
                e.ctrlKey ||
                e.altKey ||
                e.metaKey ||
                e.target instanceof HTMLSelectElement ||
                e.target instanceof HTMLInputElement
            )
                return;
            const key = e.key.toUpperCase();
            const view = (Object.keys(windows) as Frame[]).find((p) => windows[p][2] === key);
            if (view || key === 'M') {
                e.preventDefault();
                open(view ?? 'map');
            }
            if (key === 'ESCAPE') {
                open(null);
                void send('sync');
            }
        };
        window.addEventListener('keydown', keys);
        return () => window.removeEventListener('keydown', keys);
    }, [panel, send]);
    useEffect(() => {
        if (window.frameElement?.id === 'idle-window') {
            window.parent.location.assign(window.location.href);
        }
    }, []);
    const current = area ?? data.maps[0];
    const foe = enemy ?? current.monsters.normal[1];
    const monsterLevel = Math.min(current.to, data.level);
    const fightProgress = active && enemy ? Math.min(1, 1 - remaining / s.duration) : 0;
    const hp =
        s?.phase === 'revive' || s?.reason === 'defeat'
            ? 0
            : Math.max(
                  1,
                  data.fighter.health -
                      (enemy?.counter ?? 0) * Math.floor((s ? s.duration - remaining : 0) / data.roundMs),
              );
    const expPct =
        data.nextExp === null
            ? 100
            : Math.min(100, (100 * (data.exp - data.levelExp)) / (data.nextExp - data.levelExp));
    const canBoss = selected.to <= data.level && !active && !full;
    const frame = panel && panel in windows ? (panel as Frame) : null;
    const hint = full
        ? 'Túi đầy. Dọn túi để tiếp tục.'
        : free <= 8
          ? 'Chỉ còn ' + free + ' ô trống.'
          : t && t.streak >= 2
            ? 'Thử ' + (weaker ? weaker.name : elites ? 'tắt tinh anh' : 'nâng trang bị')
            : data.nextExp === null
              ? 'Đã đạt cấp tối đa'
              : expPct >= 100
                ? 'Đủ EXP. Kiểm tra đan đột phá.'
                : 'Túi đồ ' + data.used + '/' + data.capacity;
    const menu = (name: Frame) => (
        <button type="button" key={name} onClick={() => open(name)}>
            <i className={'icon ' + windows[name][1]} />
            {windows[name][0]}
            <kbd>{windows[name][2]}</kbd>
        </button>
    );
    const start = () => {
        if (!selected.open || changed || !current.open) open('map');
        else control('start');
    };
    const targetLevel = Math.min(selected.to, Math.max(data.level, selected.from));
    const close = () => {
        open(null);
        void send('sync');
    };
    return (
        <div className="idle-stage">
            <main className={enemy ? 'hunting' : ''}>
                <img src="/idle/assets/ngoa-ho-linh.webp" className="world" alt="" fetchPriority="high" />
                <header>
                    <button className="profile" onClick={() => open('hero')} aria-label="Thông tin nhân vật">
                        <span className="face">
                            <i className="icon portrait" />
                            <b>{data.level}</b>
                        </span>
                        <span className="vitals">
                            <span className="row">
                                <strong>{data.name}</strong>
                                <span title={data.realm}>{data.realm}</span>
                            </span>
                            <span
                                className="meter hp"
                                style={{ backgroundSize: (100 * hp) / data.fighter.health + '% 100%' }}
                            >
                                Sinh lực {hp}/{data.fighter.health}
                            </span>
                            <span className="meter exp" style={{ backgroundSize: expPct + '% 100%' }}>
                                EXP {format.format(data.exp)}
                                {data.nextExp ? ' / ' + format.format(data.nextExp) : ' · Tối đa'}
                            </span>
                        </span>
                    </button>
                    <div className="wealth">
                        <button onClick={() => open('hero')}>
                            Lực chiến <b>{format.format(data.power)}</b>
                        </button>
                        <span title="Linh Thạch">
                            <i className="icon stones" />
                            {format.format(data.stones / 10)}
                        </span>
                    </div>
                </header>
                <button className="location" onClick={() => open('map')}>
                    <span>{current.group}</span>
                    <strong>{current.name}</strong>
                </button>
                <button className="compass" onClick={() => open('map')} aria-label="Bản đồ">
                    <svg viewBox="0 0 120 120" aria-hidden="true">
                        <path
                            d="M0 99 Q38 90 36 67 T49 30 L70 0 M34 72 Q77 42 91 55 T124 45"
                            fill="none"
                            stroke="#ffe495"
                            strokeWidth="3"
                            strokeDasharray="5 3"
                        />
                        <g stroke="#471f11" strokeWidth="2" fill="#ff6841">
                            <circle cx="82" cy="52" r="4" />
                            <circle cx="45" cy="35" r="4" />
                            <circle cx="71" cy="78" r="4" />
                        </g>
                        <path d="M52 66 66 52 62 71 58 64Z" fill="#74fff4" stroke="#072732" strokeWidth="2" />
                    </svg>
                    <span>
                        Bản đồ <kbd>M</kbd>
                    </span>
                </button>
                <div className="actor player">
                    <b>{data.name}</b>
                    <img src="/idle/assets/kiem-khach.webp" alt="Kiếm khách" />
                </div>
                {s?.phase !== 'search' && (
                    <div className="actor tiger">
                        <b>
                            {foe.name}{' '}
                            <small>
                                · Cấp {enemy?.level ?? monsterLevel}
                                {enemy?.elite ? ' · Tinh anh' : ''}
                            </small>
                        </b>
                        <div className="life" style={{ backgroundSize: 100 * (1 - fightProgress) + '% 100%' }} />
                        <Opponent name={foe.name} boss={!!(active && s.boss)} />
                        {enemy && (
                            <span className="damage" key={phase} aria-hidden="true">
                                −{enemy.damage}
                            </span>
                        )}
                    </div>
                )}
                <aside className="tracker">
                    <h2>
                        <i className="icon scroll" />
                        <button onClick={() => open('report')}>
                            {active ? phase : s?.reason ? reasons[s.reason] : 'Bãi săn'}
                        </button>
                        <time>{active ? Math.ceil(remaining / 1000) + 's' : clock(elapsed)}</time>
                    </h2>
                    <div className="details">
                        <p>
                            {active
                                ? 'Đã hạ ' + (t?.wins ?? 0) + ' · ' + clock(elapsed)
                                : 'Quái thường cấp ' + monsterLevel}
                        </p>
                        <p className="reward">
                            <b>+{active ? t?.exp : data.nextExp ? monsterLevel : 0} EXP</b>{' '}
                            <i className="icon stones" />+{active ? t?.stones : monsterLevel * 2} Linh Thạch
                        </p>
                        <label>
                            <input
                                type="checkbox"
                                checked={elites}
                                disabled={active && s.boss}
                                onChange={(e) => {
                                    setElites(e.target.checked);
                                    if (active) open('map');
                                }}
                            />{' '}
                            Săn tinh anh <b>5%</b>
                        </label>
                    </div>
                    <button className="boss" onClick={() => open(active ? 'report' : 'boss')}>
                        {active ? 'Tổng kết' : 'Khiêu chiến Boss'}
                    </button>
                </aside>
                <section className="journal" aria-label="Nhật ký bãi săn">
                    <div>
                        <button aria-pressed={!history} onClick={() => setHistory(false)}>
                            Nhật ký
                        </button>
                        <button aria-pressed={history} onClick={() => setHistory(true)}>
                            Chiến đấu
                        </button>
                    </div>
                    <ol>
                        {history ? (
                            s?.recent.length ? (
                                s.recent.map((v, i) => <li key={i}>{v}</li>)
                            ) : (
                                <li>Chưa có kết quả trận đấu.</li>
                            )
                        ) : (
                            <>
                                <li>
                                    <span>[Cảnh giới]</span> {data.realm} {data.stage} · {data.energy} Tinh Hoạt Lực
                                </li>
                                <li>
                                    <span>[Bãi săn]</span>{' '}
                                    {s?.recent[0] ?? 'Chọn bản đồ để xem nguyên liệu và tỷ lệ rơi.'}
                                </li>
                                <li>
                                    <button onClick={() => open(full ? 'bag' : 'report')}>{hint} · Tổng kết</button>
                                </li>
                            </>
                        )}
                    </ol>
                </section>
                <nav aria-label="Thanh thao tác">
                    {menu('hero')}
                    {menu('bag')}
                    {menu('realm')}
                    <button
                        id="hunt"
                        className="jade"
                        disabled={busy || !!(active && s.boss)}
                        onClick={() => (active ? control('stop') : full ? open('bag') : start())}
                    >
                        <i className="icon swords" />
                        <span>
                            {active
                                ? s.boss
                                    ? 'Đấu Boss'
                                    : 'Dừng treo'
                                : full
                                  ? 'Dọn túi'
                                  : s
                                    ? 'Treo lại'
                                    : 'Treo săn'}
                        </span>
                    </button>
                    {menu('forge')}
                    {menu('craft')}
                    {menu('shop')}
                </nav>
                <button className="world-other" onClick={() => open('report')} aria-label="Tổng kết và tùy chọn">
                    ☰
                </button>
                {message && !panel && (
                    <button className="world-alert" role="alert" onClick={() => void send('sync')}>
                        {message}
                    </button>
                )}
                <dialog
                    ref={modal}
                    className={frame ? 'panel-frame' : 'world-panel'}
                    onCancel={close}
                    onClick={(e) => {
                        if (e.target === modal.current) close();
                    }}
                >
                    <div>
                        <button className="close" aria-label="Đóng" onClick={close}>
                            ×
                        </button>
                        {frame && (
                            <>
                                <h2>{windows[frame][0]}</h2>
                                <iframe
                                    id="idle-window"
                                    key={frame}
                                    title={windows[frame][0]}
                                    ref={embedded}
                                    src={windows[frame][3]}
                                    onLoad={() => {
                                        const page = embedded.current?.contentWindow;
                                        page?.addEventListener('keydown', (e) => {
                                            if (e.key === 'Escape') close();
                                            else if (
                                                e.key === 'F1' ||
                                                (!e.ctrlKey &&
                                                    !e.metaKey &&
                                                    !e.altKey &&
                                                    !['SELECT', 'INPUT', 'TEXTAREA'].includes(
                                                        (e.target as HTMLElement)?.tagName,
                                                    ))
                                            ) {
                                                const next = (Object.keys(windows) as Frame[]).find(
                                                    (k) => windows[k][2] === e.key.toUpperCase(),
                                                );
                                                if (next || e.key.toUpperCase() === 'M') {
                                                    e.preventDefault();
                                                    open(next ?? 'map');
                                                }
                                            }
                                        });
                                    }}
                                />
                            </>
                        )}
                        {panel === 'map' && (
                            <>
                                <h2>Chọn bãi săn</h2>
                                <label>
                                    Bản đồ
                                    <select
                                        value={map}
                                        onChange={(e) => {
                                            setMap(Number(e.target.value));
                                            setMaterial('');
                                        }}
                                    >
                                        {data.maps.map((m) => (
                                            <option key={m.id} value={m.id}>
                                                {m.open ? '' : '🔒 '}
                                                {m.name} · {m.realm}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <p>
                                    {selected.realm} · Cấp {selected.from}–{selected.to} · Huyền Tinh tối đa cấp{' '}
                                    {selected.crystal}
                                </p>
                                {(
                                    [
                                        [
                                            'Thường',
                                            selected.monsters.normal.map((m) => m.name).join(', '),
                                            selected.normal,
                                            1,
                                        ],
                                        ['Tinh anh', selected.monsters.elite.name, selected.elite, 2],
                                        ['Boss', selected.monsters.boss.name, selected.bossRates, 4],
                                    ] as const
                                ).map(([title, name, rates, mult]) => (
                                    <div className="drop-line" key={title}>
                                        <b>
                                            {title} · {name}
                                        </b>
                                        <p>
                                            +{data.nextExp ? (mult === 4 ? selected.to : targetLevel) * mult : 0} EXP ·
                                            +{(mult === 4 ? selected.to : targetLevel) * mult * 2} Linh Thạch · Trang bị{' '}
                                            {format.format(rates.equipmentBps / 100)}% · Đá{' '}
                                            {format.format(rates.crystalBps / 100)}%
                                        </p>
                                    </div>
                                ))}
                                {selected.pill && (
                                    <p>
                                        Cứ {selected.materialEvery} trận thắng nhận 1 nguyên liệu cho {selected.pill}.
                                    </p>
                                )}
                                <label>
                                    Săn thêm mỗi {data.targetInterval} trận thắng
                                    <select value={material} onChange={(e) => setMaterial(e.target.value)}>
                                        <option value="">Không chọn</option>
                                        {selected.materials.map((m) => (
                                            <option key={m.code} value={m.code}>
                                                {m.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={elites}
                                        onChange={(e) => setElites(e.target.checked)}
                                    />{' '}
                                    Săn tinh anh (5%)
                                </label>
                                {!selected.open ? (
                                    <p>Cần đạt {selected.realm} mới vào được bãi này.</p>
                                ) : active && s.boss ? (
                                    <p>Chờ trận boss kết thúc.</p>
                                ) : (
                                    <>
                                        {changed && (
                                            <p>
                                                Đổi bãi hoặc tùy chọn sẽ hủy trận dở và mở phiên mới. Thưởng đã nhận
                                                được giữ nguyên.
                                            </p>
                                        )}
                                        <button
                                            className="jade"
                                            disabled={busy || full}
                                            onClick={() =>
                                                active ? (!changed ? close() : control('switch')) : control('start')
                                            }
                                        >
                                            {active ? (changed ? 'Áp dụng' : 'Trở lại') : 'Treo săn'}
                                        </button>
                                        {!active && (
                                            <button className="text-link" onClick={() => open('boss')}>
                                                Xem boss
                                            </button>
                                        )}
                                    </>
                                )}
                            </>
                        )}
                        {panel === 'boss' && (
                            <>
                                <h2>{selected.monsters.boss.name}</h2>
                                <p>
                                    {selected.name} · Cấp {selected.to} · {selected.bossRounds} lượt
                                </p>
                                <p>
                                    {data.level < selected.to
                                        ? 'Cần đạt cấp ' + selected.to
                                        : selected.bossWin
                                          ? 'Dự kiến thắng'
                                          : 'Dự kiến thua. Hãy tăng lực chiến.'}
                                </p>
                                <p>
                                    Thắng nhận {data.nextExp ? selected.to * 4 : 0} EXP và {selected.to * 8} Linh Thạch.
                                    Trang bị {format.format(selected.bossRates.equipmentBps / 100)}% · Đá{' '}
                                    {format.format(selected.bossRates.crystalBps / 100)}%.
                                </p>
                                {selected.set && <p>50% trang bị rơi thường của boss thuộc {selected.set}.</p>}
                                <p>
                                    Lần thắng đầu ngày nhận thêm {Math.ceil(selected.to / 30)} trang bị và{' '}
                                    {Math.ceil(selected.to / 30)} Huyền Tinh. Tự nhận sau đòn cuối, tính theo giờ Việt
                                    Nam.
                                </p>
                                <button className="jade" disabled={!canBoss || busy} onClick={() => control('boss')}>
                                    Khiêu chiến
                                </button>
                            </>
                        )}
                        {panel === 'report' && (
                            <>
                                <h2>
                                    {s?.reason ? reasons[s.reason] : 'Tổng kết'} · {clock(elapsed)}
                                </h2>
                                {s && (
                                    <p>
                                        {data.maps.find((m) => m.id === s.map)?.name} · {t?.wins} thắng · {t?.losses}{' '}
                                        thua · {t?.elites} tinh anh
                                    </p>
                                )}
                                {s?.firstWin && (
                                    <p>
                                        <strong>Đã nhận thưởng boss đầu ngày.</strong>
                                    </p>
                                )}
                                {s?.boss && s.recent.map((line, i) => <p key={i}>{line}</p>)}
                                {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
                                    <div className="row" key={k}>
                                        <span>{labels[k]}</span>
                                        <b>{format.format(t?.[k] ?? 0)}</b>
                                        <span>
                                            {elapsed && !s?.boss
                                                ? format.format(((t?.[k] ?? 0) * 3600000) / elapsed) + ' / giờ'
                                                : '—'}
                                        </span>
                                    </div>
                                ))}
                                <p>
                                    {hint}{' '}
                                    {data.pending > 0 ? 'Đang giữ ' + data.pending + ' vật phẩm chờ xếp vào túi.' : ''}
                                </p>
                                <p>
                                    Thưởng tự cộng. Offline tối đa {data.offlineMs / 3600000} giờ, hưởng 100%. Săn thua
                                    hồi sinh sau 10 giây.
                                </p>
                                {active && !s.boss ? (
                                    <button className="jade" disabled={busy} onClick={() => control('stop')}>
                                        Dừng treo
                                    </button>
                                ) : (
                                    !active && (
                                        <button
                                            className="jade"
                                            disabled={busy}
                                            onClick={() => (full ? open('bag') : s?.boss ? open('boss') : start())}
                                        >
                                            {full ? 'Dọn túi' : s?.boss ? 'Đánh lại' : s ? 'Treo lại' : 'Treo săn'}
                                        </button>
                                    )
                                )}
                                <div className="row">
                                    <button onClick={() => open('map')}>Bản đồ</button>
                                    <Link href="/achievements">Thành tựu</Link>
                                    <Link href="/">Trang chủ</Link>
                                </div>
                            </>
                        )}
                        {message && <p role="alert">{message}</p>}
                    </div>
                </dialog>
            </main>
        </div>
    );
}
