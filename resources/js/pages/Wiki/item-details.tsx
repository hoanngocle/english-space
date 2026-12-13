type Source = { file: string; line: number };
type MagicRange = { field: string; parameters: [number, number][]; source: Source };
type Definition = { facts: Record<string, number | string>; sources: Source[]; ranges?: MagicRange[] };
type LuaFact = { label: string; value: number | null; unit: string | null; condition: string; source: Source };
type Reward = {
    label: string;
    group: number | null;
    amount: number | null;
    weight: number | null;
    level: number | null;
    source: Source;
};
type Offer = {
    key: string;
    shop: string;
    amount: number | null;
    currency: string;
    conditions: string[];
    reputation: string | null;
    source: string;
};
type Variant = {
    code: string;
    kind?: string;
    summary?: string[];
    descriptions?: string[];
    shops?: Offer[];
    definitions: Definition[];
    lua: LuaFact[];
    rewards: Reward[];
};

export type WikiItem = {
    id: string;
    name: string;
    category: string;
    icon: string;
    image: string | null;
    variants: Variant[];
};

const numbers = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 8 });
const fieldNames: Record<string, string> = {
    ReqLevel: 'Cấp yêu cầu',
    Series: 'Mã hệ ngũ hành',
    Price: 'Giá',
    ItemValue: 'Điểm giá trị',
    MakeCost: 'Chi phí chế tạo',
    Stack: 'Số lượng xếp chồng',
    FightPower: 'Lực chiến',
    BindType: 'Mã kiểu khóa',
    SuiteID: 'Mã bộ trang bị',
    RefineLevel: 'Cấp tinh luyện',
    QualityPrefix: 'Mã phẩm chất',
};
const attributeNames: Record<string, string> = {
    lifemax_v: 'Sinh lực tối đa',
    lifemax_p: 'Sinh lực tối đa',
    manamax_v: 'Nội lực tối đa',
    staminamax_v: 'Thể lực tối đa',
    lifereplenish_v: 'Hồi sinh lực',
    lifereplenish_p: 'Hồi sinh lực',
    allskill_v: 'Cấp tất cả kỹ năng',
    fastwalkrun_p: 'Tốc độ di chuyển',
    attackspeed_v: 'Tốc độ đánh',
    adddefense_v: 'Né tránh',
    armordefense_v: 'Phòng thủ trang bị',
    attackratingenhance_v: 'Chính xác',
    damage_all_resist: 'Kháng tất cả',
    damage_physics_resist: 'Kháng vật lý',
    damage_fire_resist: 'Kháng hỏa',
    damage_cold_resist: 'Kháng băng',
    damage_light_resist: 'Kháng lôi',
    damage_poison_resist: 'Kháng độc',
    damage_series_resist: 'Kháng ngũ hành',
    weapondamagemin_v: 'Ngoại công vũ khí thấp nhất',
    weapondamagemax_v: 'Ngoại công vũ khí cao nhất',
    weaponmagicmin_v: 'Nội công vũ khí thấp nhất',
    weaponmagicmax_v: 'Nội công vũ khí cao nhất',
};

export function ItemIcon({ item }: { item: WikiItem }) {
    return (
        <span className="wiki-item-icon" aria-hidden="true">
            <img src={item.icon} width="36" height="36" alt="" loading="lazy" />
        </span>
    );
}

export function ItemDetails({ item, titleId }: { item: WikiItem; titleId: string }) {
    return (
        <div className="wiki-item-details">
            <header className="wiki-item-detail-heading">
                <ItemIcon item={item} />
                <div>
                    <h2 id={titleId}>{item.name}</h2>
                    <p>{item.category}</p>
                </div>
            </header>

            {item.image && (
                <figure className="wiki-item-art">
                    <img src={item.image} alt={`Hình vật phẩm ${item.name}`} decoding="async" />
                </figure>
            )}

            <div className="wiki-item-variants">
                {item.variants.length === 1 ? (
                    <VariantDetails variant={item.variants[0]} />
                ) : (
                    item.variants.map((variant, index) => (
                        <details key={variant.code} className="wiki-item-definition" open={index === 0}>
                            <summary>
                                <code>{variant.code}</code> · Cấp vật phẩm {variant.code.split(',')[3]}
                            </summary>
                            <VariantDetails variant={variant} />
                        </details>
                    ))
                )}
            </div>
        </div>
    );
}

function VariantDetails({ variant }: { variant: Variant }) {
    return (
        <section className="wiki-item-variant">
            {(variant.summary ?? variant.descriptions)?.map((text) => (
                <p key={text} className="wiki-item-description">
                    {text}
                </p>
            ))}
            {variant.summary && variant.descriptions && (
                <details className="wiki-item-definition">
                    <summary>Mô tả đầy đủ</summary>
                    {variant.descriptions.map((text) => (
                        <p key={text} className="wiki-item-description">
                            {text}
                        </p>
                    ))}
                </details>
            )}
            {variant.shops && (
                <section className="wiki-item-offers">
                    <h3>Cửa hàng</h3>
                    {variant.shops.map(({ key, shop, amount, currency, conditions, reputation, source }) => (
                        <div key={key} title={source}>
                            <strong>{shop}</strong>
                            <span>
                                {amount === null ? 'Chưa rõ giá' : numbers.format(amount)} {currency}
                            </span>
                            {reputation && <small>Danh vọng {reputation}</small>}
                            {conditions.length > 0 && <small>{conditions.join(' · ')}</small>}
                        </div>
                    ))}
                </section>
            )}
            <dl className="wiki-item-facts">
                <dt>Mã vật phẩm</dt>
                <dd>
                    <code>{variant.code}</code>
                </dd>
                <dt>Cấp vật phẩm</dt>
                <dd>{variant.code.split(',')[3]}</dd>
                {variant.kind && (
                    <div>
                        <dt>Loại</dt>
                        <dd>{variant.kind}</dd>
                    </div>
                )}
            </dl>
            {variant.definitions.map(({ facts, ranges = [], sources }) => {
                const fields = Object.entries(fieldNames).filter(([field]) => field in facts);
                const attributes = listAttributes(facts, ranges);
                const locations = new Map(
                    [...sources, ...ranges.map(({ source }) => source)].map((source) => [
                        `${source.file}:${source.line}`,
                        source,
                    ]),
                );
                const key = `${sources[0].file}:${sources[0].line}`;
                return (
                    <details className="wiki-item-definition" key={key} open={variant.definitions.length === 1}>
                        <summary>{sources.map(sourceLabel).join(' và ')}</summary>
                        {fields.length > 0 && (
                            <dl className="wiki-item-facts">
                                {fields.map(([field, label]) => (
                                    <div key={field}>
                                        <dt>{label}</dt>
                                        <dd>{format(facts[field])}</dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                        {attributes.length > 0 && (
                            <dl className="wiki-item-facts">
                                {attributes.map(({ key: attributeKey, label, value }) => (
                                    <div key={attributeKey}>
                                        <dt>{label}</dt>
                                        <dd>{value}</dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                        <details className="wiki-item-source">
                            <summary>Trường dữ liệu gốc</summary>
                            <ul>
                                {[...locations].map(([location, { file, line }]) => (
                                    <li key={location}>
                                        <code>
                                            {file}:{line}
                                        </code>
                                    </li>
                                ))}
                            </ul>
                            <dl className="wiki-item-facts">
                                {Object.entries(facts).map(([field, value]) => (
                                    <div key={field}>
                                        <dt>
                                            <code>{field}</code>
                                        </dt>
                                        <dd>{format(value)}</dd>
                                    </div>
                                ))}
                            </dl>
                        </details>
                    </details>
                );
            })}
            {variant.lua.length > 0 && (
                <section className="wiki-item-lua">
                    <h3>Hiệu ứng trong Lua</h3>
                    <dl className="wiki-item-facts">
                        {variant.lua.map(({ label, value, unit, condition, source }) => (
                            <div key={`${source.file}:${source.line}:${label}`}>
                                <dt>
                                    {label}
                                    <small>{condition}</small>
                                </dt>
                                <dd title={`${source.file}:${source.line}`}>
                                    {value === null
                                        ? 'Tính khi sử dụng'
                                        : [format(value), unit].filter(Boolean).join(' ')}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </section>
            )}
            {variant.rewards.length > 0 && (
                <details className="wiki-item-definition">
                    <summary>Nguồn nhận ({numbers.format(variant.rewards.length)})</summary>
                    <dl className="wiki-item-facts">
                        {variant.rewards.map(({ label, group, amount, weight, level, source }) => (
                            <div key={`${source.file}:${source.line}`}>
                                <dt title={`${source.file}:${source.line}`}>
                                    {label}
                                    {group === null ? '' : ` #${group}`}
                                    {level ? <small>Yêu cầu cấp {format(level)}</small> : null}
                                </dt>
                                <dd>
                                    {amount === null ? '—' : `×${format(amount)}`}
                                    {weight === null ? null : <small>Trọng số {format(weight)}</small>}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </details>
            )}
        </section>
    );
}

function listAttributes(facts: Definition['facts'], ranges: MagicRange[]) {
    return Object.entries(facts).flatMap(([key, value]) => {
        if (typeof value !== 'string') return [];
        const slot = key.match(/^(BasicProp|RideProp|ReqProp|StrMA)(\d+)(?:Type|Name)$/u);
        const magic = key.match(/^MagicName(\d+)$/u);
        const label = attributeNames[value] ?? value;

        if (slot) {
            const [, kind, index] = slot;
            const prefix = kind === 'RideProp' ? 'Khi cưỡi · ' : kind === 'ReqProp' ? 'Yêu cầu · ' : '';
            const condition =
                kind === 'StrMA' && facts[`Str${index}Times`] ? ` · Cường hóa +${facts[`Str${index}Times`]}` : '';
            const parameters = [1, 2, 3].flatMap((parameter) => {
                const min = facts[`${kind}${index}PA${parameter}Min`];
                const max = facts[`${kind}${index}PA${parameter}Max`];
                if (min === undefined && max === undefined) return [];
                if (parameter > 1 && !min && !max) return [];
                return min === max || min === undefined || max === undefined
                    ? [format(min ?? max ?? 0)]
                    : [`${format(min)}–${format(max)}`];
            });
            const requirement = facts[`${kind}${index}Value`];
            return [
                {
                    key,
                    label: `${prefix}${label}${condition}`,
                    value: requirement === undefined ? formatParameters(parameters, value) : format(requirement),
                },
            ];
        }

        if (magic) {
            const index = magic[1];
            const amount = facts[`Value${index}`];
            const level = facts[`MagicLevel${index}`];
            const parameters = ranges
                .find(({ field }) => key === field)
                ?.parameters.flatMap(([min, max], parameter) => {
                    if (parameter > 0 && min === 0 && max === 0) return [];
                    return [min === max ? format(min) : `${format(min)}–${format(max)}`];
                });
            return [
                {
                    key,
                    label,
                    value: parameters
                        ? formatParameters(parameters, value)
                        : amount === undefined
                          ? `Bậc ${level ?? 'chưa rõ'}`
                          : format(amount),
                },
            ];
        }

        return [];
    });
}

function formatParameters(values: string[], code: string) {
    if (values.length === 1 && code.endsWith('_p')) return `${values[0]}%`;
    return values.join(' / ') || 'Có';
}

function sourceLabel(source: Source) {
    return source.file.startsWith('Client/') ? 'Client' : 'GameServer';
}

function format(value: string | number) {
    return typeof value === 'number' ? numbers.format(value) : value;
}
