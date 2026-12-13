import Dropdown from '../../ui/dropdown';

const speeds = ['0.7', '0.85', '1', '1.15'].map((value) => ({ value, label: `${value}×` }));

export default function AudioSpeed({
    value,
    onChange,
    disabled,
}: {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}) {
    return (
        <label className="essential-audioSpeed">
            Tốc độ <Dropdown value={value} options={speeds} onChange={onChange} disabled={disabled} />
        </label>
    );
}
