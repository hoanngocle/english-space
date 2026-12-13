import {
    BookOpenIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    MagnifyingGlassIcon,
    XMarkIcon,
} from '@heroicons/react/24/outline';
import { useEffect, useRef, useState } from 'react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import { WikiSectionLinks } from './section-links';
import { counters, currencies, filterProducts, guides, price, products, shops, type Product } from './shop-catalog';
import '../../../css/learning.css';
import './wiki.css';
import './shops.css';

const pageSize = 40;
const shopNames = new Map(shops.map((s) => [s.id, s.name]));

export default function WikiShops() {
    const [shop, setShop] = useState('');
    const [query, setQuery] = useState('');
    const [currency, setCurrency] = useState('');
    const [page, setPage] = useState(1);
    const [detail, setDetail] = useState<Product | 'guide' | null>(null);
    const list = useRef<HTMLElement>(null);
    const filtered = filterProducts(query, shop, currency);
    const pages = Math.ceil(filtered.length / pageSize);
    const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

    function selectShop(id: string) {
        setShop(id);
        setCurrency('');
        setQuery('');
        setPage(1);
    }

    function changePage(value: number) {
        setPage(value);
        list.current?.focus({ preventScroll: true });
        list.current?.scrollIntoView({ block: 'start' });
    }

    return (
        <AppLayout
            className="learning-page wiki-page wiki-shops"
            activePage="wiki"
            breadcrumb={<LearningBreadcrumb section="Wiki" href="/wiki" current="Cửa hàng" />}
        >
            <article className="wiki-content">
                <WikiSectionLinks current="shops" />
                <header className="wiki-heading ornate-frame">
                    <div>
                        <h1>Wiki Cửa Hàng</h1>
                        <p>
                            {shops.length} quầy hàng · {products.length} sản phẩm
                        </p>
                    </div>
                    <button className="shop-guide" onClick={() => setDetail('guide')}>
                        <BookOpenIcon aria-hidden="true" /> Hướng dẫn mua sắm
                    </button>
                </header>
                <div className="shop-layout">
                    <nav className="shop-counters" aria-label="Quầy hàng">
                        <button aria-pressed={!shop} onClick={() => selectShop('')}>
                            Tất cả quầy <span>{products.length}</span>
                        </button>
                        {counters.map(({ id, name, count, icon }) => (
                            <button key={id} aria-pressed={shop === id} onClick={() => selectShop(id)}>
                                <img src={icon} alt="" width="28" height="28" />
                                {name.replace('Trang Bị · ', '')} <span>{count}</span>
                            </button>
                        ))}
                    </nav>
                    <section className="shop-list" tabIndex={-1} ref={list} aria-labelledby="shop-name">
                        <div className="shop-filters">
                            <select
                                className="shop-select"
                                aria-label="Chọn quầy hàng"
                                value={shop}
                                onChange={(e) => selectShop(e.target.value)}
                            >
                                <option value="">Tất cả quầy</option>
                                {counters.map((s) => (
                                    <option key={s.id} value={s.id}>
                                        {s.name} ({s.count})
                                    </option>
                                ))}
                            </select>
                            <label>
                                <MagnifyingGlassIcon aria-hidden="true" />
                                <input
                                    type="search"
                                    value={query}
                                    placeholder="Tên, mã, công dụng…"
                                    aria-label="Tìm sản phẩm"
                                    onChange={(e) => {
                                        setQuery(e.target.value);
                                        setPage(1);
                                    }}
                                />
                            </label>
                            <select
                                aria-label="Tiền đổi"
                                value={currency}
                                onChange={(e) => {
                                    setCurrency(e.target.value);
                                    setPage(1);
                                }}
                            >
                                <option value="">Tất cả loại tiền</option>
                                {[...currencies].map(([id, name]) => (
                                    <option key={id} value={id}>
                                        {name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="shop-result">
                            <h2 id="shop-name">{shopNames.get(shop) ?? 'Tất cả sản phẩm'}</h2>
                            <button onClick={() => selectShop('')}>Xóa bộ lọc</button>
                        </div>
                        <p role="status">
                            {filtered.length
                                ? `${filtered.length} sản phẩm · Trang ${page}/${pages}`
                                : 'Không tìm thấy sản phẩm phù hợp.'}
                        </p>
                        <ul className="shop-grid">
                            {visible.map((p) => (
                                <li key={p.key}>
                                    <button
                                        className="shop-product"
                                        onClick={() => setDetail(p)}
                                        aria-haspopup="dialog"
                                    >
                                        <img width="48" height="48" src={p.icon} alt="" loading="lazy" />
                                        <span>
                                            <strong>{p.name}</strong>
                                            {!shop && <small>{shopNames.get(p.shopId)}</small>}
                                            <b>
                                                {price(p)} {p.currency}
                                            </b>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                        {pages > 1 && (
                            <nav className="shop-pages" aria-label="Phân trang sản phẩm">
                                <button disabled={page === 1} onClick={() => changePage(page - 1)}>
                                    <ChevronLeftIcon aria-hidden="true" /> Trước
                                </button>
                                <span>
                                    {page} / {pages}
                                </span>
                                <button disabled={page === pages} onClick={() => changePage(page + 1)}>
                                    Tiếp <ChevronRightIcon aria-hidden="true" />
                                </button>
                            </nav>
                        )}
                    </section>
                </div>
                {detail && <ShopDialog detail={detail} close={() => setDetail(null)} />}
            </article>
        </AppLayout>
    );
}

function ShopDialog({ detail, close }: { detail: Product | 'guide'; close: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        dialog.current?.showModal();
    }, []);
    return (
        <dialog ref={dialog} className="shop-dialog" aria-labelledby="shop-title" onClose={close}>
            <header>
                <h2 id="shop-title">{detail === 'guide' ? 'Hướng dẫn mua sắm' : detail.name}</h2>
                <form method="dialog">
                    <button aria-label="Đóng">
                        <XMarkIcon aria-hidden="true" />
                    </button>
                </form>
            </header>
            {detail === 'guide' ? (
                <>
                    <p>Các loại tiền và cách nhận dưới đây thuộc Kiếm Thế.</p>
                    {guides.map((guide) => (
                        <section key={guide.id}>
                            <h3>{guide.name}</h3>
                            <p>{guide.summary}</p>
                        </section>
                    ))}
                </>
            ) : (
                <ProductInfo product={detail} />
            )}
        </dialog>
    );
}

function ProductInfo({ product: p }: { product: Product }) {
    return (
        <>
            <div className="shop-summary">
                <img src={p.icon} width="48" height="48" alt="" />
                <div>
                    <p>{shopNames.get(p.shopId)}</p>
                    <b>
                        {price(p)} {p.currency} / món
                    </b>
                </div>
            </div>
            <p>{p.description}</p>
            {p.reputation && (
                <p>
                    <strong>Danh vọng</strong> · {p.reputation}
                </p>
            )}
            {p.conditions.length > 0 && (
                <ul>
                    {p.conditions.map((c) => (
                        <li key={c}>{c}</li>
                    ))}
                </ul>
            )}
            <section>
                <h3>Mã vật phẩm</h3>
                {p.variants.map((v) => (
                    <p key={v.key}>
                        {v.itemId} · Mã hàng {v.goodsId}
                    </p>
                ))}
            </section>
        </>
    );
}
