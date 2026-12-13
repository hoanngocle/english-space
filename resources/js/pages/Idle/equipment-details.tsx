import { ImageButton } from '../../components/ui/image-button';

export const slots = {
    weapon: 'Vũ khí',
    helm: 'Nón',
    armor: 'Áo',
    belt: 'Yêu đái',
    boots: 'Giày',
    cuff: 'Hộ uyển',
    amulet: 'Hộ thân phù',
    ring: 'Nhẫn',
    necklace: 'Dây chuyền',
    pendant: 'Ngọc bội',
};
export type Slot = keyof typeof slots;
export type Stats = { health: number; attack: number; defense: number; power: number };
type Bonus = { pieces: number; stats: number[] };
type GearSet = { name: string; bonuses: Bonus[] };
export type Piece = {
    id: number;
    slot: Slot;
    name: string;
    icon: string;
    tier: number;
    quality: number;
    requiredLevel: number;
    equipped: boolean;
    enhancement: number;
    cap: number;
    set: number | null;
    after: Stats | null;
    upgrade: { spiritStones: number; crystalGrade: number; crystals: number; after: Stats | null } | null;
};
export type Equipment = {
    revision: number;
    level: number;
    realm: string;
    stoneTenths: number;
    avatar: string;
    full: boolean;
    stats: Stats;
    pieces: Piece[];
    crystals: { icon: string; count: number; locked: boolean }[];
    sets: Record<number, GearSet>;
    slotIcons: Record<Slot, string>;
};
export type Action = 'equip' | 'unequip' | 'upgrade' | 'merge';
export const format = (value: number) => value.toLocaleString('vi-VN');
const attributes = { health: 'Sinh lực', attack: 'Tấn công', defense: 'Phòng thủ', power: 'Lực chiến' };
const keys = Object.keys(attributes) as (keyof Stats)[];

export function Comparison({ before, after }: { before: Stats; after: Stats }) {
    return (
        <dl className="gear-compare">
            {keys.map((key) => {
                const delta = after[key] - before[key];
                return (
                    <div key={key}>
                        <dt>{attributes[key]}</dt>
                        <dd>
                            {format(before[key])} → {format(after[key])}
                        </dd>
                        <dd className={delta > 0 ? 'gain' : delta < 0 ? 'loss' : ''}>
                            {delta > 0 && '+'}
                            {format(delta)}
                        </dd>
                    </div>
                );
            })}
        </dl>
    );
}

export function SetProgress({ group, count, next = count }: { group: GearSet; count: number; next?: number }) {
    return (
        <section className="gear-set">
            <h3>
                {group.name} · {count}
                {count !== next && ' → ' + next} / {group.bonuses.at(-1)?.pieces}
            </h3>
            {group.bonuses.map(({ pieces, stats }) => {
                const active = count >= pieces;
                const enabled = next >= pieces;
                return (
                    <p key={pieces} className={active && !enabled ? 'loss' : enabled ? 'gain' : ''}>
                        <strong>{pieces} món</strong> ·{' '}
                        {stats
                            .map((value, i) => (value ? '+' + value + '% ' + attributes[keys[i]].toLowerCase() : ''))
                            .filter(Boolean)
                            .join(', ')}
                        {active === enabled ? active && ' ✓' : enabled ? ' · Kích hoạt' : ' · Mất thưởng'}
                    </p>
                );
            })}
        </section>
    );
}

export function PieceDetails({
    data,
    item,
    busy,
    submit,
}: {
    data: Equipment;
    item: Piece;
    busy: boolean;
    submit: (action: Action, id: number) => void;
}) {
    const worn = data.pieces.filter((piece) => piece.equipped);
    const current = worn.find((piece) => piece.slot === item.slot);
    const { upgrade, equipped, after } = item;
    const sets = new Set([item.set, current?.set]);
    const stack = upgrade && data.crystals[upgrade.crystalGrade - 1];
    const crystals = stack?.count ?? 0;
    const price = upgrade?.spiritStones ?? 0;
    const missing = (price * 10 - data.stoneTenths) / 10;
    const affordable = upgrade && missing <= 0 && crystals >= upgrade.crystals && !stack?.locked;
    const baseline = equipped ? data.stats : after;

    return (
        <div className="gear-details">
            <header>
                <img src={item.icon} alt="" width="48" height="48" />
                <div>
                    <h2>
                        {item.name} +{item.enhancement}
                    </h2>
                    <p>
                        {slots[item.slot]} · Bậc {item.tier} · Phẩm chất {item.quality} · Cấp {item.requiredLevel}
                    </p>
                </div>
            </header>
            {!equipped && current && (
                <p>
                    Thay cho{' '}
                    <strong>
                        {current.name} +{current.enhancement}
                    </strong>
                </p>
            )}
            {after ? (
                <>
                    <h3>{equipped ? 'Khi tháo' : 'Khi mặc'}</h3>
                    <Comparison before={data.stats} after={after} />
                </>
            ) : (
                <p className="loss">Đạt cấp {item.requiredLevel} để mặc món này.</p>
            )}
            {Array.from(sets).map((id) => {
                if (!id) return null;
                const count = worn.filter((piece) => piece.set === id).length;
                const next = count - Number(current?.set === id) + Number(item.set === id && !equipped);
                return <SetProgress key={id} group={data.sets[id]} count={count} next={after ? next : count} />;
            })}
            {equipped && data.full && <p className="loss">Cần một ô trống để tháo trang bị.</p>}
            <ImageButton
                disabled={busy || !after || (equipped && data.full)}
                onClick={() => submit(equipped ? 'unequip' : 'equip', item.id)}
            >
                {equipped ? 'Tháo xuống' : current ? 'Thay trang bị' : 'Mặc trang bị'}
            </ImageButton>
            <section className="gear-forge" tabIndex={-1}>
                <h3>
                    Cường hóa{' '}
                    {upgrade && (
                        <>
                            +{item.enhancement} → +{item.enhancement + 1} · Tối đa +{item.cap}
                        </>
                    )}
                </h3>
                {upgrade ? (
                    <>
                        {!equipped && baseline && <p>Chỉ số nếu mặc món này trước và sau khi nâng.</p>}
                        {upgrade.after && baseline && <Comparison before={baseline} after={upgrade.after} />}
                        {upgrade.after && baseline && keys.every((key) => baseline[key] === upgrade.after?.[key]) && (
                            <p>Mức tăng nhỏ nên chỉ số sau khi làm tròn vẫn giữ nguyên.</p>
                        )}
                        <p className={missing > 0 ? 'loss' : ''}>
                            {format(price)} Linh Thạch {missing > 0 && '(thiếu ' + format(missing) + ')'}
                        </p>
                        <p className={crystals < upgrade.crystals || stack?.locked ? 'loss' : ''}>
                            <img width="24" height="24" src={data.crystals[upgrade.crystalGrade - 1].icon} alt="" />
                            Huyền Tinh cấp {upgrade.crystalGrade} · {format(crystals)}/{upgrade.crystals} viên
                            {stack?.locked && ' (đã khóa)'}
                        </p>
                        <ImageButton disabled={busy || !affordable} onClick={() => submit('upgrade', item.id)}>
                            Cường hóa +{item.enhancement + 1}
                        </ImageButton>
                    </>
                ) : (
                    <p>{item.cap ? 'Đã đạt mức tối đa.' : 'Phẩm chất 1 không thể cường hóa.'}</p>
                )}
            </section>
        </div>
    );
}
