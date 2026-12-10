import type { Ref } from 'react';

export function JourneyDetails({
    ref,
    open,
    onClose,
}: {
    ref: Ref<HTMLDivElement>;
    open: boolean;
    onClose: () => void;
}) {
    return (
        <div ref={ref} className="journey-detail" id="journey-detail" hidden={!open} tabIndex={-1}>
            <div>
                <h2>Hành trình tu luyện</h2>
                <p>
                    Đây là trạng thái minh họa theo ảnh mẫu. Level, cảnh giới và EXP chưa được kết nối với tài khoản
                    hoặc lưu kết quả học.
                </p>
            </div>
            <button type="button" className="close-button" onClick={onClose} aria-label="Đóng thông tin hành trình">
                Đóng
            </button>
        </div>
    );
}
