import { Link } from '@inertiajs/react';
import { type CSSProperties, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import { ItemDetails, ItemIcon, type WikiItem } from './item-details';
import { WikiSectionLinks } from './section-links';
import '../../../css/learning.css';
import './wiki.css';
import './items.css';

type Preview = { item: WikiItem; anchor: HTMLButtonElement };
type Pagination = { page: number; pageCount: number };

const itemsUrl = '/wiki/vat-pham';
const numbers = new Intl.NumberFormat('vi-VN');

export default function WikiItems({
    items,
    page,
    pageCount,
    total,
}: Pagination & { items: WikiItem[]; total: number }) {
    return (
        <AppLayout
            className="learning-page wiki-page wiki-items-page"
            activePage="wiki"
            breadcrumb={<LearningBreadcrumb section="Wiki" href="/wiki" current="Vật phẩm" />}
        >
            <article className="wiki-content">
                <WikiSectionLinks current="items" />
                <header className="wiki-heading ornate-frame">
                    <div>
                        <h1>Wiki Vật Phẩm</h1>
                        <p>{numbers.format(total)} vật phẩm</p>
                    </div>
                </header>

                {items.length > 0 ? (
                    <>
                        <PageLinks page={page} pageCount={pageCount} label="Phân trang đầu danh sách" />
                        <ItemGrid key={page} items={items} />
                        <PageLinks page={page} pageCount={pageCount} label="Phân trang cuối danh sách" />
                    </>
                ) : (
                    <p className="wiki-item-empty">Chưa có vật phẩm trong Wiki.</p>
                )}
            </article>
        </AppLayout>
    );
}

function ItemGrid({ items }: { items: WikiItem[] }) {
    const [preview, setPreview] = useState<Preview | null>(null);
    const [selected, setSelected] = useState<WikiItem | null>(null);
    const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const previewId = useId();

    useEffect(() => () => clearTimeout(hideTimer.current), []);
    useEffect(() => {
        if (!preview) return;
        const dismiss = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setPreview(null);
        };
        window.addEventListener('keydown', dismiss);
        return () => window.removeEventListener('keydown', dismiss);
    }, [preview]);

    function cancelHide() {
        clearTimeout(hideTimer.current);
    }

    function scheduleHide() {
        cancelHide();
        hideTimer.current = setTimeout(() => setPreview(null), 200);
    }

    function show(item: WikiItem, anchor: HTMLButtonElement) {
        if (selected) return;
        cancelHide();
        setPreview({ item, anchor });
    }

    return (
        <>
            <ul className="wiki-item-grid" aria-label="Danh sách vật phẩm">
                {items.map((item) => (
                    <li key={item.id}>
                        <button
                            type="button"
                            className="wiki-item-card"
                            aria-expanded={preview?.item.id === item.id || selected?.id === item.id}
                            aria-controls={preview?.item.id === item.id ? previewId : undefined}
                            onPointerEnter={(event) => {
                                if (event.pointerType === 'mouse') show(item, event.currentTarget);
                            }}
                            onPointerLeave={(event) => {
                                if (event.pointerType === 'mouse') scheduleHide();
                            }}
                            onFocus={(event) => {
                                if (event.currentTarget.matches(':focus-visible')) show(item, event.currentTarget);
                            }}
                            onBlur={scheduleHide}
                            onClick={() => {
                                cancelHide();
                                setPreview(null);
                                setSelected(item);
                            }}
                        >
                            <ItemIcon item={item} />
                            <span className="wiki-item-card-text">
                                <strong>{item.name}</strong>
                                <span>
                                    {item.category} · <code>{item.variants[0].code}</code>
                                    {item.variants.length > 1 && ` +${item.variants.length - 1}`}
                                </span>
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
            {preview && (
                <HoverPreview
                    key={preview.item.id}
                    preview={preview}
                    id={previewId}
                    onEnter={cancelHide}
                    onLeave={scheduleHide}
                    onDismiss={() => setPreview(null)}
                />
            )}
            {selected && <ItemDialog item={selected} onClose={() => setSelected(null)} />}
        </>
    );
}

function HoverPreview({
    preview,
    id,
    onEnter,
    onLeave,
    onDismiss,
}: {
    preview: Preview;
    id: string;
    onEnter: () => void;
    onLeave: () => void;
    onDismiss: () => void;
}) {
    const panel = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState<CSSProperties>({ visibility: 'hidden' });
    const titleId = useId();
    const dismiss = useRef(onDismiss);

    useEffect(() => {
        dismiss.current = onDismiss;
    }, [onDismiss]);

    useEffect(() => {
        const element = panel.current;
        if (!element) return;

        function place() {
            if (!element) return;
            const anchor = preview.anchor.getBoundingClientRect();
            const padding = 8;
            const { clientWidth: width, clientHeight: height } = document.documentElement;
            const panelWidth = element.offsetWidth;
            const panelHeight = element.offsetHeight;
            if (anchor.bottom < 0 || anchor.top > height) {
                dismiss.current();
                return;
            }
            let left = anchor.right + padding;
            let top = anchor.top;
            if (left + panelWidth + padding > width) {
                left = anchor.left - padding - panelWidth;
                if (left < padding) {
                    left = anchor.left;
                    top =
                        anchor.bottom + panelHeight + padding <= height
                            ? anchor.bottom + padding
                            : anchor.top - panelHeight - padding;
                }
            }
            setPosition({
                left: Math.min(Math.max(padding, left), width - panelWidth - padding),
                top: Math.min(Math.max(padding, top), height - panelHeight - padding),
            });
        }

        place();
        const observer = new ResizeObserver(place);
        observer.observe(element);
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, { capture: true, passive: true });
        return () => {
            observer.disconnect();
            window.removeEventListener('resize', place);
            window.removeEventListener('scroll', place, true);
        };
    }, [preview]);

    return createPortal(
        <div
            id={id}
            ref={panel}
            role="region"
            aria-labelledby={titleId}
            className="wiki-item-popover"
            style={position}
            onPointerEnter={onEnter}
            onPointerLeave={onLeave}
        >
            <ItemDetails item={preview.item} titleId={titleId} />
        </div>,
        document.body,
    );
}

function ItemDialog({ item, onClose }: { item: WikiItem; onClose: () => void }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        dialog.current?.showModal();
    }, []);

    return (
        <dialog ref={dialog} className="wiki-item-dialog" aria-labelledby={titleId} onClose={onClose}>
            <form method="dialog" className="wiki-item-dialog-close">
                <button type="submit">Đóng</button>
            </form>
            <ItemDetails item={item} titleId={titleId} />
        </dialog>
    );
}

function PageLinks({ page, pageCount, label }: Pagination & { label: string }) {
    if (pageCount <= 1) return null;

    return (
        <nav className="wiki-item-pagination" aria-label={label}>
            <div>
                {page > 1 && <Link href={itemsUrl}>Đầu</Link>}
                {page > 1 && (
                    <Link href={pageUrl(page - 1)} aria-label="Trang trước">
                        ‹
                    </Link>
                )}
            </div>
            <span aria-current="page">
                Trang {numbers.format(page)} / {numbers.format(pageCount)}
            </span>
            <div>
                {page < pageCount && (
                    <Link href={pageUrl(page + 1)} aria-label="Trang sau">
                        ›
                    </Link>
                )}
                {page < pageCount && <Link href={pageUrl(pageCount)}>Cuối</Link>}
            </div>
        </nav>
    );
}

function pageUrl(page: number) {
    return page === 1 ? itemsUrl : `${itemsUrl}?page=${page}`;
}
