import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { AppLayout } from '../../components/layout/app-layout';
import { LearningBreadcrumb } from '../../components/layout/learning-breadcrumb';
import { ImageButton } from '../../components/ui/image-button';
import { PieceDetails, SetProgress, format, slots, type Action, type Equipment, type Slot } from './equipment-details';
import './equipment.css';

const tabs = { bag: 'Trang bị', sets: 'Bộ đồ', merge: 'Ghép đá' } as const;
const slotKeys = Object.keys(slots) as Slot[];
const result = {
    equip: 'Đã mặc trang bị.',
    unequip: 'Đã tháo trang bị.',
    upgrade: 'Cường hóa thành công!',
    merge: 'Ghép thành công!',
};

export default function EquipmentPage({ equipment: data }: { equipment: Equipment }) {
    const [tab, setTab] = useState<keyof typeof tabs>('bag');
    const [slot, filter] = useState<Slot | ''>('');
    const forge = new URLSearchParams(usePage().url.split('?')[1]).has('forge');
    const [selected, select] = useState<number | undefined>(() =>
        forge
            ? (data.pieces.find((p) => p.equipped && p.upgrade) ?? data.pieces.find((p) => p.upgrade))?.id
            : undefined,
    );
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const [grade, pickGrade] = useState(1);
    const panel = useRef<HTMLElement>(null);
    const worn = data.pieces.filter((p) => p.equipped);
    const bag = data.pieces.filter((p) => !p.equipped && (!slot || slot === p.slot));
    const item = data.pieces.find((p) => p.id === selected) ?? bag[0] ?? worn.find((p) => !slot || slot === p.slot);
    const crystal = data.crystals[grade - 1];
    const needsSpace = data.full && crystal.count > 3 && !data.crystals[grade]?.count;

    useEffect(() => {
        if (!forge) return;
        const section = panel.current?.querySelector<HTMLElement>('.gear-forge') ?? panel.current;
        section?.focus({ preventScroll: true });
        section?.scrollIntoView({ block: 'center' });
    }, [forge]);

    function chooseSlot(key: Slot | '') {
        filter(key);
        setTab('bag');
        select(worn.find((p) => p.slot === key)?.id);
        setNotice('');
        if (window.matchMedia('(max-width: 860px)').matches) {
            panel.current?.focus({ preventScroll: true });
            panel.current?.scrollIntoView({ block: 'start' });
        }
    }

    function submit(action: Action, target: number) {
        if (busy) return;
        setBusy(true);
        setNotice('');
        router.post(
            '/tu-tien/trang-bi',
            { revision: data.revision, action, target },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    if (action !== 'merge') select(target);
                    setNotice(
                        result[action] + (action === 'merge' ? ' Nhận 1 Huyền Tinh cấp ' + (target + 1) + '.' : ''),
                    );
                },
                onError: (errors) => setNotice(errors.action || 'Chưa thực hiện được. Kiểm tra lại túi đồ.'),
                onFinish: () => setBusy(false),
            },
        );
    }

    return (
        <AppLayout
            className="idle-equipment"
            activePage="idle"
            breadcrumb={<LearningBreadcrumb section="Tu tiên" href="/tu-tien" current="Trang bị" />}
        >
            <article className="gear-sheet">
                <header className="gear-title">
                    <h1>{forge ? 'Cường hóa' : 'Trang bị'}</h1>
                    <nav>
                        <Link href="/tu-tien/tui-do">Túi đồ</Link>
                        <Link href="/tu-tien/tu-luyen">Tu luyện</Link>
                    </nav>
                    <strong>{format(data.stoneTenths / 10)} Linh Thạch</strong>
                </header>
                <div className="gear-layout">
                    <section className="gear-hero ornate-frame" aria-label="Trang bị đang mặc">
                        <h2>
                            {data.realm} · Cấp {data.level}
                        </h2>
                        <p>
                            Lực chiến <b>{format(data.stats.power)}</b>
                        </p>
                        <div className="gear-doll">
                            <img className="gear-avatar" src={data.avatar} alt="" />
                            {slotKeys.map((key) => {
                                const piece = worn.find((p) => p.slot === key);
                                return (
                                    <button
                                        key={key}
                                        type="button"
                                        aria-pressed={slot === key && tab === 'bag'}
                                        className="gear-slot"
                                        aria-label={
                                            slots[key] +
                                            ' · ' +
                                            (piece ? piece.name + ' +' + piece.enhancement : 'Trống')
                                        }
                                        title={piece?.name || 'Ô trống'}
                                        onClick={() => chooseSlot(key)}
                                    >
                                        <span className="gear-icon" data-quality={piece?.quality}>
                                            <img src={piece?.icon ?? data.slotIcons[key]} alt="" />
                                            {piece && <b>+{piece.enhancement}</b>}
                                        </span>
                                        {slots[key]}
                                    </button>
                                );
                            })}
                        </div>
                        <dl>
                            {(
                                [
                                    ['Sinh lực', data.stats.health],
                                    ['Tấn công', data.stats.attack],
                                    ['Phòng thủ', data.stats.defense],
                                ] as const
                            ).map(([label, n]) => (
                                <div key={label}>
                                    <dt>{label}</dt>
                                    <dd>{format(n)}</dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                    <section
                        className="gear-panel ornate-frame"
                        ref={panel}
                        tabIndex={-1}
                        aria-label="Quản lý trang bị"
                    >
                        <div className="gear-tabs" role="group" aria-label="Chức năng">
                            {(Object.keys(tabs) as (keyof typeof tabs)[]).map((key) => (
                                <button
                                    key={key}
                                    aria-pressed={tab === key}
                                    onClick={() => {
                                        setTab(key);
                                        setNotice('');
                                    }}
                                >
                                    {tabs[key]}
                                </button>
                            ))}
                        </div>
                        <div className="gear-notice" role="status">
                            {busy ? 'Đang lưu…' : notice && <span key={data.revision}>{notice}</span>}
                        </div>
                        {tab === 'bag' && (
                            <>
                                <div className="gear-filter">
                                    <label htmlFor="gear-filter">Trong túi ({bag.length})</label>
                                    <select
                                        id="gear-filter"
                                        value={slot}
                                        onChange={(e) => chooseSlot(e.currentTarget.value as Slot | '')}
                                    >
                                        <option value="">Tất cả ô</option>
                                        {slotKeys.map((key) => (
                                            <option key={key} value={key}>
                                                {slots[key]}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {bag.length ? (
                                    <div className="gear-bag">
                                        {bag.map((p) => (
                                            <button
                                                key={p.id}
                                                title={p.name}
                                                aria-label={p.name + ' +' + p.enhancement + ' · Phẩm chất ' + p.quality}
                                                className="gear-icon"
                                                data-quality={p.quality}
                                                aria-pressed={item?.id === p.id}
                                                onClick={() => {
                                                    select(p.id);
                                                    setNotice('');
                                                }}
                                            >
                                                <img alt="" src={p.icon} />
                                                <b>+{p.enhancement}</b>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="gear-empty">
                                        {slot
                                            ? 'Trong túi chưa có ' + slots[slot].toLowerCase() + '.'
                                            : 'Chưa có trang bị trong túi.'}
                                    </p>
                                )}
                                {item ? (
                                    <PieceDetails data={data} item={item} busy={busy} submit={submit} />
                                ) : (
                                    <div className="gear-guide">
                                        <h2>{slot ? slots[slot] : 'Mặc trang bị'}</h2>
                                        <p>
                                            Chọn một món trong túi để so sánh chỉ số trước khi mặc. Chọn ô trên nhân vật
                                            để xem đồ đang mặc.
                                        </p>
                                        <p>
                                            Nhận trang bị và Huyền Tinh khi săn quái hoặc nhận thưởng boss đầu ngày
                                            trong túi đồ.
                                        </p>
                                        <ImageButton href="/tu-tien/tui-do">Mở túi đồ</ImageButton>
                                    </div>
                                )}
                            </>
                        )}
                        {tab === 'sets' && (
                            <>
                                <p>Thưởng cộng dồn theo số món đang mặc cùng bộ. Mỗi mốc tính theo chỉ số gốc.</p>
                                <div className="gear-sets">
                                    {Object.entries(data.sets)
                                        .map(([id, group]) => ({
                                            id,
                                            group,
                                            count: worn.filter((p) => p.set === Number(id)).length,
                                        }))
                                        .sort((a, b) => b.count - a.count)
                                        .map(({ id, group, count }) => (
                                            <SetProgress key={id} group={group} count={count} />
                                        ))}
                                </div>
                            </>
                        )}
                        {tab === 'merge' && (
                            <>
                                <h2>Ghép Huyền Tinh</h2>
                                <p>Ghép miễn phí 3 viên cùng cấp thành 1 viên cấp kế. Thành công 100%.</p>
                                <div className="gear-crystals">
                                    {data.crystals.map((stone, i) => (
                                        <button
                                            key={i}
                                            aria-pressed={grade === i + 1}
                                            onClick={() => {
                                                pickGrade(i + 1);
                                                setNotice('');
                                            }}
                                        >
                                            <img src={stone.icon} alt="" width="36" height="36" />
                                            Cấp {i + 1}
                                            <strong>×{format(stone.count)}</strong>
                                        </button>
                                    ))}
                                </div>
                                {grade === 12 ? (
                                    <p>Huyền Tinh cấp 12 đã đạt cấp tối đa.</p>
                                ) : (
                                    <>
                                        <h3>
                                            3 viên cấp {grade} → 1 viên cấp {grade + 1}
                                        </h3>
                                        {crystal.locked ? (
                                            <p className="loss">Hãy mở khóa Huyền Tinh trong túi đồ.</p>
                                        ) : crystal.count < 3 ? (
                                            <p className="loss">
                                                Còn thiếu {3 - crystal.count} viên cấp {grade}.
                                            </p>
                                        ) : (
                                            needsSpace && <p className="loss">Cần một ô trống cho đá cấp mới.</p>
                                        )}
                                        <ImageButton
                                            disabled={busy || crystal.locked || crystal.count < 3 || needsSpace}
                                            onClick={() => submit('merge', grade)}
                                        >
                                            Ghép lên cấp {grade + 1}
                                        </ImageButton>
                                    </>
                                )}
                            </>
                        )}
                    </section>
                </div>
            </article>
        </AppLayout>
    );
}
