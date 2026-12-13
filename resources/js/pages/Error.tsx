interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    return (
        <>
            <div className="flex min-h-screen items-center justify-center bg-white px-6 text-[#1b1b18]">
                <main className="flex items-center gap-4 text-[#706f6c] min-[901px]:gap-2.5">
                    <span className="border-r border-[#1b1b18]/10 pr-4 text-(length:--type-card) font-medium text-[#1b1b18] min-[901px]:pr-2.5">
                        {error.status}
                    </span>
                    <p className="text-(length:--type-control)">{error.message}</p>
                </main>
            </div>
        </>
    );
}
