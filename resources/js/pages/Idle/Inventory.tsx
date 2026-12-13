import { Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { LockClosedIcon, ArchiveBoxIcon } from '@heroicons/react/24/outline';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import './inventory.css';

const tabs = {
    all: 'Tất cả',
    equipment: 'Trang bị',
    material: 'Nguyên liệu',
    consumable: 'Tiêu hao',
    chest: 'Rương',
    other: 'Khác',
};
const number = new Intl.NumberFormat('vi-VN');
const money = (tenths: number) => number.format(tenths / 10) + ' Linh Thạch';

type Item = {
    id: number;
    name: string;
    icon: string | null;
    kind: Exclude<keyof typeof tabs, 'all'>;
    count: number;
    locked: boolean;
    equipped: boolean;
    tier: number | null;
    quality: number | null;
    enhancement: number;
    price: number | null;
    saleTenths: number | null;
    effect: number;
};
type Character = {
    revision: number;
    name: string;
    avatar: string;
    level: number;
    realm: string;
    stage: string | null;
    exp: number;
    fighter: { health: number; attack: number; defense: number };
    power: number;
    stoneTenths: number;
    energy: number;
    used: number;
    capacity: number;
    stopFarming: boolean;
    pending: Record<string, number>;
    bossId: number | null;
    items: Item[];
};

function Artwork({ item }: { item: Item }) {
    return item.icon ? <img width="44" height="44" alt="" src={item.icon} /> : <ArchiveBoxIcon aria-hidden="true" />;
}

export default function Inventory({ character }: { character: Character }) {
    const [c, setCharacter] = useState(character);
    const [selected, select] = useState<number>();
    const [tab, setTab] = useState('all');
    const [sort, setSort] = useState('recent');
    const [quality, setQuality] = useState(1);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const bag = c.items.filter((i) => !i.equipped);
    const equipped = c.items.filter((i) => i.equipped);
    const pending = Object.values(c.pending).reduce((sum, n) => sum + n, 0);
    const visible = bag
        .filter((i) => tab === 'all' || i.kind === tab)
        .sort((a, b) => {
            if (sort === 'name') return a.name.localeCompare(b.name, 'vi');
            if (sort === 'quality') return (b.quality ?? 0) - (a.quality ?? 0) || b.id - a.id;
            return b.id - a.id;
        });
    const current = c.items.find((i) => i.id === selected);
    const detail = useRef<HTMLElement>(null);
    useEffect(() => {
        if (selected && window.matchMedia('(max-width: 900px)').matches) {
            detail.current?.scrollIntoView({ block: 'center' });
        }
    }, [selected]);
    const bulk = bag.filter((i) => !i.locked && !i.enhancement && i.saleTenths && i.quality === quality);
    const total = bulk.reduce((sum, i) => sum + (i.saleTenths ?? 0), 0);
    async function submit(action: string, target: number, confirmText?: string) {
        if (busy || (confirmText && !window.confirm(confirmText))) return;
        setBusy(true);
        setNotice('');
        try {
            const csrf = document.cookie
                .split('; ')
                .find((x) => x.startsWith('XSRF-TOKEN='))
                ?.slice('XSRF-TOKEN='.length);
            const response = await fetch('/api/tu-tien/tui-do', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    ...(csrf && { 'X-XSRF-TOKEN': decodeURIComponent(csrf) }),
                },
                body: JSON.stringify({ revision: c.revision, action, target }),
            });
            if (!response.ok) {
                if (response.status === 409) {
                    setNotice('Đang cập nhật túi…');
                    router.reload({
                        only: ['character'],
                        onSuccess: (page) => {
                            const fresh = page.props.character as Character;
                            setCharacter(fresh);
                            if (!fresh.items.some((item) => item.id === selected)) select(undefined);
                            setNotice(
                                action === 'sellQuality'
                                    ? 'Túi vừa thay đổi. Hãy kiểm tra lại danh sách và giá trước khi bán.'
                                    : 'Đã cập nhật túi. Hãy kiểm tra rồi thao tác lại.',
                            );
                        },
                        onError: () => setNotice('Chưa tải được túi mới. Hãy tải lại trang.'),
                    });
                    return;
                }
                const error = (await response.json().catch(() => null)) as { message?: string } | null;
                setNotice(
                    response.status === 422 && error?.message ? error.message : 'Chưa thực hiện được. Hãy tải lại túi.',
                );
                return;
            }
            const updated = (await response.json()) as Character;
            setCharacter(updated);
            if (!updated.items.some((i) => i.id === selected)) select(undefined);
            const gained = updated.stoneTenths - c.stoneTenths;
            setNotice(
                gained > 0
                    ? 'Đã nhận ' + money(gained)
                    : action === 'claimBoss'
                      ? 'Đã nhận thưởng boss.'
                      : 'Đã cập nhật túi đồ.',
            );
        } catch {
            setNotice('Chưa xác nhận được kết quả. Hãy tải lại túi.');
        } finally {
            setBusy(false);
        }
    }

    function itemButton(i: Item) {
        return (
            <button
                type="button"
                key={i.id}
                className="bag-tile"
                title={i.name}
                aria-pressed={selected === i.id}
                onClick={() => select(i.id)}
            >
                <Artwork item={i} />
                <span>
                    {i.name}
                    {i.enhancement > 0 && ' +' + i.enhancement}
                </span>
                {i.count > 1 && <b>×{number.format(i.count)}</b>}
                {i.locked && <LockClosedIcon aria-label="Đã khóa" className="bag-lock" />}
            </button>
        );
    }
    return (
        <AppLayout
            className="idle-inventory"
            activePage="idle"
            breadcrumb={<LearningBreadcrumb section="Tu tiên" href="/tu-tien" current="Túi đồ" />}
        >
            <article className="inventory-sheet">
                <header className="inventory-profile ornate-frame">
                    <img src={c.avatar} alt="" />
                    <div>
                        <p>
                            {c.realm} {c.stage} · Cấp {c.level}
                        </p>
                        <h1>{c.name}</h1>
                        <p>
                            {number.format(c.exp)} EXP · Lực chiến {number.format(c.power)}
                        </p>
                    </div>
                    <div className="inventory-balance">
                        <strong>{money(c.stoneTenths)}</strong>
                        <span>{number.format(c.energy)} Tinh Hoạt Lực</span>
                    </div>
                </header>
                <div className="inventory-line">
                    <div className="inventory-stats">
                        <span>
                            Sinh lực <b>{number.format(c.fighter.health)}</b>
                        </span>
                        <span>
                            Tấn công <b>{number.format(c.fighter.attack)}</b>
                        </span>
                        <span>
                            Phòng thủ <b>{number.format(c.fighter.defense)}</b>
                        </span>
                    </div>
                    <nav>
                        <Link href="/tu-tien/treo-may">Treo máy</Link>
                        <Link href="/tu-tien/tu-luyen">Tu luyện</Link>
                        <Link href="/tu-tien/trang-bi">Trang bị</Link>
                        <Link href="/tu-tien/che-tao">Chế tạo</Link>
                        <Link href="/tu-tien/cua-hang">Kỳ Trân Các</Link>
                    </nav>
                </div>
                {c.stopFarming && (
                    <p role="alert" className="bag-warning">
                        Túi đầy, đã dừng treo.{' '}
                        {pending > 0
                            ? `${number.format(pending)} vật phẩm sẽ tự vào túi khi có chỗ.`
                            : 'Dọn túi để tiếp tục săn.'}
                    </p>
                )}
                {c.bossId !== null && (
                    <button className="bag-primary" disabled={busy} onClick={() => void submit('claimBoss', 0)}>
                        Nhận thưởng boss đầu ngày
                    </button>
                )}
                <div className="bag-feedback" role="status">
                    {notice}
                    {notice && <button onClick={() => window.location.reload()}>Tải lại</button>}
                </div>
                <div className="inventory-layout">
                    <section className="inventory-pack">
                        <div className="inventory-line">
                            <h2>
                                Túi đồ{' '}
                                <small>
                                    {c.used}/{c.capacity} ô
                                </small>
                            </h2>
                            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sắp xếp">
                                <option value="recent">Mới nhận</option>
                                <option value="name">Theo tên</option>
                                <option value="quality">Phẩm chất cao</option>
                            </select>
                        </div>
                        <progress aria-label="Số ô đã dùng" max={c.capacity} value={c.used} />
                        <div className="bag-tabs" role="group" aria-label="Phân loại">
                            {Object.entries(tabs).map(([key, label]) => (
                                <button
                                    key={key}
                                    aria-pressed={tab === key}
                                    onClick={() => {
                                        setTab(key);
                                        select(undefined);
                                    }}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        {visible.length ? (
                            <div className="bag-grid">{visible.map(itemButton)}</div>
                        ) : (
                            <div className="bag-empty">
                                <ArchiveBoxIcon aria-hidden="true" />
                                <h3>{bag.length ? 'Chưa có vật phẩm loại này' : 'Túi đồ đang trống'}</h3>
                                <p>Trang bị và nguyên liệu nhận được khi săn sẽ hiện ở đây.</p>
                            </div>
                        )}
                    </section>
                    <aside className="inventory-tools">
                        {current && (
                            <section ref={detail} className="bag-detail">
                                <Artwork item={current} />
                                <h2>{current.name}</h2>
                                <p>
                                    {tabs[current.kind]} · Số lượng {number.format(current.count)}
                                </p>
                                {current.quality !== null && (
                                    <>
                                        <p>
                                            Bậc {current.tier} · Phẩm chất {current.quality} · +{current.enhancement}
                                        </p>
                                        <p>
                                            {current.price
                                                ? 'Giá gốc ' + money(current.price * 10)
                                                : 'Không có giá bán'}
                                        </p>
                                        <button
                                            disabled={busy || (current.equipped && c.stopFarming)}
                                            onClick={() =>
                                                void submit(current.equipped ? 'unequip' : 'equip', current.id)
                                            }
                                        >
                                            {current.equipped ? 'Tháo' : 'Mặc'}
                                        </button>
                                    </>
                                )}
                                <button disabled={busy} onClick={() => void submit('lock', current.id)}>
                                    {current.locked ? 'Mở khóa' : 'Khóa món'}
                                </button>
                                {current.effect > 0 && (
                                    <button
                                        disabled={busy || current.locked}
                                        onClick={() => void submit('use', current.id)}
                                    >
                                        {current.kind === 'chest'
                                            ? `Mở lấy 10 Huyền Tinh cấp ${current.effect}`
                                            : `Dùng để hồi ${current.effect} Tinh Hoạt Lực`}
                                    </button>
                                )}
                                {current.kind === 'material' && (
                                    <button
                                        disabled={busy || current.locked}
                                        onClick={() =>
                                            void submit(
                                                'discard',
                                                current.id,
                                                'Bỏ toàn bộ ' +
                                                    current.count +
                                                    ' ' +
                                                    current.name +
                                                    '? Không thể hoàn tác.',
                                            )
                                        }
                                    >
                                        Bỏ chồng nguyên liệu
                                    </button>
                                )}
                                {!!current.saleTenths && !current.equipped && (
                                    <button
                                        disabled={busy || current.locked}
                                        onClick={() =>
                                            void submit(
                                                'sell',
                                                current.id,
                                                `Bán ${current.name} +${current.enhancement} với giá ${money(current.saleTenths!)}?`,
                                            )
                                        }
                                    >
                                        Bán · {money(current.saleTenths)}
                                    </button>
                                )}
                            </section>
                        )}
                        <section>
                            <h2>Đang mặc</h2>
                            {equipped.length ? (
                                <div className="bag-grid">{equipped.map(itemButton)}</div>
                            ) : (
                                <p>Chưa mặc trang bị.</p>
                            )}
                        </section>
                        <section>
                            <h2>Bán nhanh</h2>
                            <p>Nhận 70% giá gốc. Giữ lại đồ đã khóa, đang mặc, đã cường hóa hoặc thiếu giá.</p>
                            <select
                                value={quality}
                                onChange={(e) => setQuality(Number(e.target.value))}
                                aria-label="Chọn phẩm chất"
                            >
                                {Array.from({ length: 8 }, (_, i) => (
                                    <option key={i} value={i + 1}>
                                        Phẩm chất {i + 1}
                                    </option>
                                ))}
                            </select>
                            <button
                                className="bag-primary"
                                disabled={!bulk.length || busy}
                                onClick={() =>
                                    void submit(
                                        'sellQuality',
                                        quality,
                                        `Bán ${bulk.length} món phẩm chất ${quality} để nhận ${money(total)}?`,
                                    )
                                }
                            >
                                Bán {bulk.length} món · {money(total)}
                            </button>
                        </section>
                    </aside>
                </div>
            </article>
        </AppLayout>
    );
}
