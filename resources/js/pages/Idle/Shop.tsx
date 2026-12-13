import {
    ChevronLeftIcon,
    ChevronRightIcon,
    LockClosedIcon,
    MagnifyingGlassIcon,
    ShoppingBagIcon,
    XMarkIcon,
} from '@heroicons/react/24/outline';
import { Form, Link, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import { ImageButton } from '../../components/ui/image-button';
import { slots, format, type Slot } from './equipment-details';
import './shop.css';

type Offer = {
    code: string;
    name: string;
    icon: string;
    price: number;
    level: number;
    slot: Slot | null;
    tier: number | null;
    quality: number | null;
    setName: string | null;
    effect: number | null;
};

type Shop = {
    level: number;
    used: number;
    capacity: number;
    pending: boolean;
    stacks: string[];
    stoneTenths: number;
    offers: Offer[];
    history: { id: number; at: string; order: { name: string; quantity: number; total: number } }[];
};

const counters = ['Tất cả', 'Cơ bản', 'Cao cấp', 'Dược phẩm', 'Lịch sử mua'] as const;
const perPage = 15;
const dates = new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
});

function normalize(value: string) {
    return value.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/gu, 'd').toLowerCase();
}

function category(offer: Offer) {
    return offer.slot ? (offer.quality === 8 ? 'Cao cấp' : 'Cơ bản') : 'Dược phẩm';
}

function description(offer: Offer) {
    return offer.slot ? slots[offer.slot] + ' · Bậc ' + offer.tier : 'Hồi ' + format(offer.effect!) + ' Tinh Hoạt Lực';
}

export default function ShopPage({ shop }: { shop: Shop }) {
    const [counter, setCounter] = useState<(typeof counters)[number]>('Tất cả');
    const [query, setQuery] = useState('');
    const [unlocked, setUnlocked] = useState(false);
    const [page, setPage] = useState(1);
    const [selection, setSelection] = useState<{ offer: Offer; operation: string } | null>(null);
    const list = useRef<HTMLElement>(null);
    const purchased = usePage().flash.purchased;
    const search = normalize(query.trim());
    const results = shop.offers.filter((offer) => {
        if (counter !== 'Tất cả' && category(offer) !== counter) return false;
        if (unlocked && offer.level > shop.level) return false;
        return (
            !search || normalize([offer.name, offer.code, description(offer), offer.setName].join(' ')).includes(search)
        );
    });
    const pages = Math.ceil(results.length / perPage);
    const current = Math.min(page, pages || 1);

    function changePage(next: number) {
        setPage(next);
        list.current?.focus({ preventScroll: true });
        list.current?.scrollIntoView({ block: 'start' });
    }

    return (
        <AppLayout
            className="idle-shop"
            activePage="idle"
            breadcrumb={<LearningBreadcrumb section="Tu tiên" href="/tu-tien" current="Kỳ Trân Các" />}
        >
            <article className="market">
                <header className="market-banner">
                    <div className="hero-landscape" />
                    <div className="hero-frame" />
                    <div>
                        <h1>Kỳ Trân Các</h1>
                        <p>Nhân vật cấp {shop.level}</p>
                    </div>
                    <div className="market-wallet">
                        <strong>
                            <span className="market-gem" />
                            {format(shop.stoneTenths / 10)} Linh Thạch
                        </strong>
                        <Link href="/tu-tien/tui-do">
                            <ShoppingBagIcon width={19} aria-hidden="true" />
                            Túi đồ · {shop.used}/{shop.capacity}
                        </Link>
                    </div>
                </header>
                <section className="market-body ornate-frame" ref={list} tabIndex={-1} aria-label="Cửa hàng">
                    <nav aria-label="Quầy hàng">
                        {counters.map((name) => (
                            <button
                                key={name}
                                aria-pressed={name === counter}
                                onClick={() => {
                                    setCounter(name);
                                    setQuery('');
                                    setUnlocked(false);
                                    setPage(1);
                                }}
                            >
                                {name}
                            </button>
                        ))}
                    </nav>
                    {typeof purchased === 'number' && (
                        <p className="market-success" role="status">
                            Đã mua {purchased} món. <Link href="/tu-tien/tui-do">Xem túi đồ</Link>
                        </p>
                    )}
                    {counter === 'Lịch sử mua' ? (
                        <History history={shop.history} />
                    ) : (
                        <>
                            <div className="market-tools">
                                <label className="market-search">
                                    <MagnifyingGlassIcon width={20} aria-hidden="true" />
                                    <input
                                        type="search"
                                        placeholder="Tên, bộ, loại hoặc mã"
                                        aria-label="Tìm món"
                                        value={query}
                                        onChange={(e) => {
                                            setQuery(e.target.value);
                                            setPage(1);
                                        }}
                                    />
                                </label>
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={unlocked}
                                        onChange={(e) => {
                                            setUnlocked(e.target.checked);
                                            setPage(1);
                                        }}
                                    />
                                    Đã đủ cấp
                                </label>
                                <span role="status">
                                    {results.length ? results.length + ' món' : 'Không tìm thấy món phù hợp.'}
                                </span>
                            </div>
                            <ul className="market-grid">
                                {results.slice((current - 1) * perPage, current * perPage).map((offer) => {
                                    const locked = offer.level > shop.level;
                                    return (
                                        <li key={offer.code}>
                                            <button
                                                data-grade={category(offer)}
                                                onClick={() =>
                                                    setSelection({
                                                        offer,
                                                        operation: crypto.getRandomValues(new Uint32Array(4)).join('-'),
                                                    })
                                                }
                                            >
                                                <span className="market-icon">
                                                    <img src={offer.icon} width={48} height={48} alt="" />
                                                </span>
                                                <span className="market-type">{description(offer)}</span>
                                                <strong>{offer.name}</strong>
                                                <span className="market-price">
                                                    <span className="market-gem" />
                                                    {format(offer.price)}
                                                    <span className="sr-only"> Linh Thạch</span>
                                                </span>
                                                <span className="market-level" data-locked={locked}>
                                                    {locked && <LockClosedIcon width={14} aria-label="Khóa" />}Cấp{' '}
                                                    {offer.level}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                            {pages > 1 && (
                                <div className="market-pages">
                                    <button
                                        disabled={current === 1}
                                        aria-label="Trang trước"
                                        onClick={() => changePage(current - 1)}
                                    >
                                        <ChevronLeftIcon width={18} />
                                    </button>
                                    <span aria-live="polite">
                                        Trang {current} / {pages}
                                    </span>
                                    <button
                                        disabled={current === pages}
                                        aria-label="Trang sau"
                                        onClick={() => changePage(current + 1)}
                                    >
                                        <ChevronRightIcon width={18} />
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </section>
            </article>
            {selection && <Checkout shop={shop} {...selection} close={() => setSelection(null)} />}
        </AppLayout>
    );
}

function History({ history }: Pick<Shop, 'history'>) {
    if (!history.length) return <p className="market-empty">Bạn chưa mua món nào.</p>;
    return (
        <section className="market-history">
            <h2>20 giao dịch gần nhất</h2>
            {history.map(({ id, at, order }) => (
                <div key={id}>
                    <time dateTime={at}>{dates.format(new Date(at))}</time>
                    <strong>
                        {order.name} × {order.quantity}
                    </strong>
                    <span>{format(order.total)} Linh Thạch</span>
                </div>
            ))}
        </section>
    );
}

function Checkout({
    shop,
    offer,
    operation,
    close,
}: {
    shop: Shop;
    offer: Offer;
    operation: string;
    close: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [quantity, setQuantity] = useState('1');
    const count = Number(quantity);
    const valid = Number.isInteger(count) && count >= 1 && count <= 99;
    const total = valid ? offer.price * count : 0;
    const slotsNeeded = offer.slot ? count : Number(!shop.stacks.includes(offer.code));
    const remaining = shop.stoneTenths - total * 10;
    let warning = '';
    if (shop.level < offer.level) warning = 'Đạt cấp ' + offer.level + ' để mua món này.';
    else if (!valid) warning = 'Chọn từ 1 đến 99 món.';
    else if (shop.pending) warning = 'Hãy nhận hết đồ đang chờ trước khi mua.';
    else if (slotsNeeded > shop.capacity - shop.used)
        warning = 'Túi cần thêm ' + (slotsNeeded - shop.capacity + shop.used) + ' ô trống.';
    else if (remaining < 0) warning = 'Còn thiếu ' + format(-remaining / 10) + ' Linh Thạch.';
    useEffect(() => {
        dialog.current?.showModal();
    }, []);
    return (
        <dialog
            ref={dialog}
            className="market-checkout"
            aria-labelledby="offer-title"
            onClose={close}
            onCancel={(event) => {
                if (dialog.current?.querySelector('[aria-busy="true"]')) event.preventDefault();
            }}
        >
            <Form
                action="/tu-tien/cua-hang"
                method="post"
                options={{ preserveScroll: true }}
                onSuccess={() => dialog.current?.close()}
            >
                {({ processing, errors }) => (
                    <>
                        <button
                            className="market-close"
                            type="button"
                            disabled={processing}
                            aria-label="Đóng"
                            onClick={() => dialog.current?.close()}
                        >
                            <XMarkIcon width={24} />
                        </button>
                        <img src={offer.icon} width={58} height={58} alt="" />
                        <h2 id="offer-title">{offer.name}</h2>
                        <p>
                            {description(offer)}
                            {offer.quality && ' · Phẩm chất ' + offer.quality}
                        </p>
                        {offer.setName && <p>Bộ {offer.setName}</p>}
                        <input type="hidden" name="code" value={offer.code} />
                        <input type="hidden" name="operation" value={operation} />
                        <input type="hidden" name="total" value={total} />
                        <div className="market-row">
                            Đơn giá <strong>{format(offer.price)} Linh Thạch</strong>
                        </div>
                        <div className="market-row">
                            <label htmlFor="order-count">Số lượng</label>
                            <div className="market-stepper">
                                <button
                                    type="button"
                                    aria-label="Giảm số lượng"
                                    disabled={processing || !valid || count <= 1}
                                    onClick={() => setQuantity(String(count - 1))}
                                >
                                    −
                                </button>
                                <input
                                    type="number"
                                    id="order-count"
                                    name="quantity"
                                    required
                                    min={1}
                                    max={99}
                                    readOnly={processing}
                                    value={quantity}
                                    onChange={(e) => setQuantity(e.target.value)}
                                />
                                <button
                                    type="button"
                                    aria-label="Tăng số lượng"
                                    disabled={processing || !valid || count >= 99}
                                    onClick={() => setQuantity(String(count + 1))}
                                >
                                    +
                                </button>
                            </div>
                        </div>
                        <div className="market-row" aria-live="polite">
                            Tổng cộng <strong>{valid ? format(total) + ' Linh Thạch' : '—'}</strong>
                        </div>
                        <p role="alert">{Object.values(errors)[0] || warning}</p>
                        <ImageButton type="submit" disabled={!!warning} busy={processing} icon={<ShoppingBagIcon />}>
                            Xác nhận mua
                        </ImageButton>
                    </>
                )}
            </Form>
        </dialog>
    );
}
