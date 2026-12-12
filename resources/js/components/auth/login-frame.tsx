const columns = [0, 200, 525, 625, 950, 1150];
const rows = [0, 200, 1167, 1367];

export default function LoginFrame() {
    return (
        <div className="login-panel-frame" aria-hidden="true">
            {rows.slice(0, -1).flatMap((y, row) =>
                columns.slice(0, -1).map((x, column) => {
                    // Keep the four corners and the two knots at a uniform scale.
                    if (row === 1 && column > 0 && column < 4) return null;
                    const stretch = row === 1 || column === 1 || column === 3;

                    return (
                        <svg
                            key={`${x}-${y}`}
                            style={{ gridColumn: column + 1, gridRow: row + 1 }}
                            viewBox={`${x} ${y} ${columns[column + 1] - x} ${rows[row + 1] - y}`}
                            preserveAspectRatio={stretch ? 'none' : 'xMidYMid meet'}
                            focusable="false"
                        >
                            <image href="/login/assets/frame.png" width="1150" height="1367" />
                        </svg>
                    );
                }),
            )}
        </div>
    );
}
