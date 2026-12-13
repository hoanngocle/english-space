import { ArchiveBoxIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { Form, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import { ImageButton } from '../../components/ui/image-button';
import './crafting.css';

const groups = {
    pill: 'Đan đột phá',
    material: 'Gia công',
    weapon: 'Vũ khí',
    armor: 'Phòng cụ',
    jewelry: 'Trang sức',
    medicine: 'Thuốc',
    utility: 'Khác',
};
type Item = { name: string; icon: string | null };
type Recipe = Item & { id: number; level: number; group: keyof typeof groups; event: boolean; ground: string | null };
type Product = Item & { code: string; count: number; quality: number | null };
type Bill = {
    cost: number;
    base: number;
    fits: boolean;
    locked: number | null;
    outputs: (Product & { chance: number })[];
    materials: (Product & { have: number; locked: boolean; map?: { id: number; name: string } })[];
};
type Workshop = {
    revision: number;
    level: number;
    energy: number;
    recipes: Recipe[];
    initial: Bill;
    bottles: (Item & { id: number; count: number; locked: boolean; effect: number })[];
};

const num = (n: number) => n.toLocaleString('vi-VN');
const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim();
const page = '/tu-tien/che-tao';

function Icon({ item }: { item: Item }) {
    return (
        <span className="craft-icon">
            {item.icon ? (
                <img src={item.icon} alt="" width={44} height={44} loading="lazy" />
            ) : (
                <ArchiveBoxIcon aria-hidden="true" />
            )}
        </span>
    );
}

function productName(item: Product) {
    return item.quality ? item.name + ' · Phẩm ' + item.quality : item.name;
}

export default function Crafting({ workshop: w }: { workshop: Workshop }) {
    const requested = Number(new URLSearchParams(usePage().url.split('?')[1]).get('recipe'));
    const linked = w.recipes.find((r) => r.id === requested);
    const [group, setGroup] = useState<string>(linked?.group ?? '');
    const [search, setSearch] = useState('');
    const [opened, setOpened] = useState(false);
    const [selected, select] = useState(linked?.id ?? w.recipes[0].id);
    const [quantity, setQuantity] = useState('1');
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const result = usePage().flash.crafted as { products: Product[]; cost: number } | undefined;
    const query = normalize(search);
    const visible = w.recipes.filter(
        (r) => (!group || r.group === group) && (!opened || r.level <= w.level) && normalize(r.name).includes(query),
    );
    const recipe = visible.find((r) => r.id === selected) ?? visible[0];
    const count = Number(quantity);
    const valid = Number.isInteger(count) && count > 0 && count <= 65535;
    const original = recipe?.id === w.recipes[0].id && count === 1;
    const url =
        recipe && valid && !original
            ? '/api' + page + '?recipe=' + recipe.id + '&quantity=' + count + '&revision=' + w.revision
            : '';
    const [response, setResponse] = useState<{ url: string; bill?: Bill; error?: string }>();
    const bill = original ? w.initial : response?.url === url ? response.bill : undefined;
    const error = url && response?.url === url && response.error;

    useEffect(() => {
        if (!url) return;
        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            try {
                const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
                if (res.status === 409) {
                    if (!controller.signal.aborted) {
                        setResponse({ url, error: 'Túi đã thay đổi. Đang cập nhật số lượng…' });
                        router.reload({ only: ['workshop'] });
                    }
                    return;
                }
                if (!res.ok) throw new Error();
                const bill: Bill = await res.json();
                if (!controller.signal.aborted) setResponse({ url, bill });
            } catch {
                if (!controller.signal.aborted) setResponse({ url, error: 'Chưa tải được chi phí chế tạo.' });
            }
        }, 160);
        return () => {
            controller.abort();
            window.clearTimeout(timer);
        };
    }, [url, w.revision, w.initial]);

    const formProps = {
        options: { preserveScroll: true },
        onStart: () => {
            setBusy(true);
            setNotice('');
        },
        onFinish: () => setBusy(false),
        onError: (errors: Record<string, string>) => setNotice(Object.values(errors)[0]),
    };
    const ready =
        valid &&
        bill &&
        !bill.locked &&
        bill.fits &&
        bill.cost <= w.energy &&
        bill.materials.every((m) => m.have >= m.count);

    return (
        <AppLayout
            activePage="idle"
            className="idle-crafting"
            breadcrumb={<LearningBreadcrumb section="Tu tiên" href="/tu-tien" current="Chế tạo" />}
        >
            <article className="craft-sheet">
                <header className="craft-top ornate-frame">
                    <div className="craft-title">
                        <img src="/cultivation-home/assets/icon-flask.webp" alt="" width={62} height={62} />
                        <div>
                            <h1>Chế tạo</h1>
                            <p>Nhân vật cấp {w.level}</p>
                        </div>
                    </div>
                    <div className="craft-energy">
                        <b>{num(w.energy)}</b> Tinh Hoạt Lực<p>Chỉ tăng khi dùng bình</p>
                    </div>
                    <div className="craft-bottles">
                        {w.bottles.map((b) => (
                            <Form key={b.id} action={page + '/dung-binh'} method="post" {...formProps}>
                                <input type="hidden" name="revision" value={w.revision} />
                                <input type="hidden" name="target" value={b.id} />
                                <input type="hidden" name="action" value="drink" />
                                <button
                                    type="submit"
                                    disabled={busy || b.locked}
                                    title={b.name}
                                    aria-label={b.name + ' · Còn ' + num(b.count) + ' bình'}
                                >
                                    <Icon item={b} />
                                    <span>
                                        {b.locked ? 'Đã khóa' : 'Dùng +' + num(b.effect)}
                                        <small>Còn {num(b.count)} bình</small>
                                    </span>
                                </button>
                            </Form>
                        ))}
                        <Link href="/tu-tien/cua-hang">Mua bình</Link>
                    </div>
                </header>
                {notice && (
                    <p role="alert" className="craft-alert">
                        {notice}
                    </p>
                )}
                <div className="craft-columns">
                    <section className="craft-catalog ornate-frame" aria-label="Danh sách công thức">
                        <div className="craft-filters">
                            <input
                                type="search"
                                placeholder="Tìm công thức…"
                                aria-label="Tìm công thức"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                            <select
                                aria-label="Nhóm công thức"
                                value={group}
                                onChange={(e) => {
                                    setGroup(e.target.value);
                                    if (e.target.value === 'pill') {
                                        const current = w.recipes
                                            .filter((r) => r.group === 'pill' && r.level <= w.level)
                                            .at(-1);
                                        if (current) select(current.id);
                                        setQuantity('1');
                                    }
                                }}
                            >
                                <option value="">Tất cả</option>
                                {Object.entries(groups).map(([id, title]) => (
                                    <option key={id} value={id}>
                                        {title}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="craft-line">
                            <b>{visible.length} công thức</b>
                            <label>
                                <input type="checkbox" checked={opened} onChange={(e) => setOpened(e.target.checked)} />{' '}
                                Đã mở
                            </label>
                        </div>
                        <div className="craft-list" key={group + query + opened}>
                            {visible.map((r) => (
                                <button
                                    type="button"
                                    key={r.id}
                                    disabled={busy}
                                    aria-pressed={r.id === recipe?.id}
                                    onClick={() => {
                                        select(r.id);
                                        setQuantity('1');
                                        setNotice('');
                                    }}
                                >
                                    <Icon item={r} />
                                    <span>
                                        {r.name}
                                        <small>
                                            {groups[r.group]}
                                            {r.event ? ' · Sự kiện' : ''}
                                        </small>
                                    </span>
                                    <small className={r.level > w.level ? 'craft-locked' : ''}>Cấp {r.level}</small>
                                </button>
                            ))}
                            {!visible.length && <p>Không tìm thấy công thức phù hợp.</p>}
                        </div>
                    </section>
                    {recipe && (
                        <section className="craft-detail ornate-frame" aria-label="Chi tiết công thức">
                            <div className="craft-title">
                                <Icon item={recipe} />
                                <div>
                                    <p>
                                        {groups[recipe.group]} · Cấp {recipe.level}
                                        {recipe.event ? ' · Sự kiện' : ''}
                                    </p>
                                    <h2>{recipe.name}</h2>
                                    {recipe.ground && (
                                        <p>
                                            Kiếm nguyên liệu tại{' '}
                                            <Link className="underline" href="/tu-tien/treo-may">
                                                {recipe.ground}
                                            </Link>
                                            . Tự gia công phần còn thiếu.
                                        </p>
                                    )}
                                </div>
                            </div>
                            <Form action={page} method="post" {...formProps}>
                                <input type="hidden" name="revision" value={w.revision} />
                                <input type="hidden" name="recipe" value={recipe.id} />
                                <div className="craft-line">
                                    <label htmlFor="craft-qty">Số lượng</label>
                                    <div className="craft-step">
                                        <button
                                            type="button"
                                            aria-label="Giảm số lượng"
                                            disabled={busy || !valid || count <= 1}
                                            onClick={() => setQuantity(String(count - 1))}
                                        >
                                            −
                                        </button>
                                        <input
                                            id="craft-qty"
                                            name="quantity"
                                            type="number"
                                            required
                                            min={1}
                                            max={65535}
                                            value={quantity}
                                            readOnly={busy}
                                            onChange={(e) => setQuantity(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            aria-label="Tăng số lượng"
                                            disabled={busy || !valid || count >= 65535}
                                            onClick={() => setQuantity(String(count + 1))}
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                                {!valid ? (
                                    <p role="alert">Nhập số nguyên từ 1 đến 65.535.</p>
                                ) : error ? (
                                    <p role="alert">
                                        {error}{' '}
                                        <button type="button" onClick={() => router.reload()}>
                                            Tải lại
                                        </button>
                                    </p>
                                ) : !bill ? (
                                    <p role="status">Đang tính chi phí…</p>
                                ) : (
                                    <>
                                        <h3>Nguyên liệu sẽ dùng</h3>
                                        {bill.materials.map((m) => (
                                            <div key={m.code} className="craft-line">
                                                <Icon item={m} />
                                                <span>
                                                    {m.name}
                                                    <small>
                                                        {m.locked ? 'Đang khóa' : 'Có ' + num(m.have)} · Cần{' '}
                                                        {num(m.count)}
                                                    </small>
                                                    {m.map && m.have < m.count && (
                                                        <small>
                                                            <Link
                                                                className="underline"
                                                                href={
                                                                    '/tu-tien/treo-may?map=' +
                                                                    m.map.id +
                                                                    '&material=' +
                                                                    encodeURIComponent(m.code)
                                                                }
                                                            >
                                                                Săn tại {m.map.name}
                                                            </Link>
                                                        </small>
                                                    )}
                                                </span>
                                                {m.have < m.count ? (
                                                    <strong>Thiếu {num(m.count - m.have)}</strong>
                                                ) : (
                                                    <b>Đủ</b>
                                                )}
                                            </div>
                                        ))}
                                        <h3>Tỷ lệ thành phẩm</h3>
                                        {bill.outputs.map((o) => (
                                            <div key={o.code} className="craft-line">
                                                <Icon item={o} />
                                                <span>{productName(o)}</span>
                                                <b>{o.chance}%</b>
                                            </div>
                                        ))}
                                        <div className="craft-bill" aria-live="polite">
                                            {bill.cost > bill.base && (
                                                <p>
                                                    Tự gia công {num(bill.cost - bill.base)} + chế tạo {num(bill.base)}
                                                </p>
                                            )}
                                            <div className="craft-line">
                                                <b>Tổng Tinh Hoạt Lực</b>
                                                <b>{num(bill.cost)}</b>
                                            </div>
                                            {bill.locked ? (
                                                <strong>
                                                    Cần cấp {bill.locked} để{' '}
                                                    {bill.locked > recipe.level ? 'tự gia công nguyên liệu' : 'chế tạo'}
                                                    .
                                                </strong>
                                            ) : (
                                                <>
                                                    {bill.cost > w.energy && (
                                                        <strong>
                                                            Thiếu {num(bill.cost - w.energy)} điểm. Hãy dùng bình.
                                                        </strong>
                                                    )}
                                                    {!bill.fits && <strong>Hãy dọn thêm chỗ trong túi.</strong>}
                                                </>
                                            )}
                                        </div>
                                    </>
                                )}
                                <ImageButton type="submit" disabled={!ready} busy={busy} icon={<SparklesIcon />}>
                                    {recipe.group === 'material' ? 'Gia công' : 'Chế tạo'}
                                </ImageButton>
                            </Form>
                            <div role="status">
                                {result && (
                                    <div className="craft-result">
                                        <b>Đã nhận vào túi · Tốn {num(result.cost)} điểm</b>
                                        {result.products.some((p) => p.code.startsWith('idle:breakthrough-pill')) && (
                                            <Link className="underline" href="/tu-tien/tu-luyen">
                                                Đến Tu luyện để đột phá
                                            </Link>
                                        )}
                                        {result.products.map((p) => (
                                            <div key={p.code} className="craft-line">
                                                <Icon item={p} />
                                                <span>{productName(p)}</span>
                                                <b>×{num(p.count)}</b>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <Link href="/tu-tien/tui-do">Xem túi đồ</Link>
                        </section>
                    )}
                </div>
            </article>
        </AppLayout>
    );
}
