export default function AnimatedBackground() {
    return (
        <div
            className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-primary size-full"
            style={{ contain: 'strict' }}
            aria-hidden="true"
        >
            <div
                className="absolute w-130 h-130 rounded-full top-[-8%] left-[2%] animate-float will-change-transform"
                style={{
                    background:
                        'radial-gradient(circle, rgba(33,150,243,0.16) 0%, rgba(33,150,243,0.04) 45%, transparent 70%)',
                }}
            />
            <div
                className="absolute w-110 h-110 rounded-full top-[12%] right-[6%] animate-float will-change-transform"
                style={{
                    background:
                        'radial-gradient(circle, rgba(103,58,183,0.16) 0%, rgba(103,58,183,0.04) 45%, transparent 70%)',
                    animationDelay: '-2s',
                }}
            />
            <div
                className="absolute w-120 h-120 rounded-full bottom-[8%] left-[12%] animate-float will-change-transform"
                style={{
                    background:
                        'radial-gradient(circle, rgba(233,30,99,0.12) 0%, rgba(233,30,99,0.03) 45%, transparent 70%)',
                    animationDelay: '-4s',
                }}
            />
            <div
                className="absolute w-95 h-95 rounded-full bottom-[-4%] right-[4%] animate-float will-change-transform"
                style={{
                    background:
                        'radial-gradient(circle, rgba(33,150,243,0.14) 0%, rgba(33,150,243,0.03) 45%, transparent 70%)',
                    animationDelay: '-1s',
                }}
            />
        </div>
    );
}
