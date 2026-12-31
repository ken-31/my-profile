import Studio from './Studio';

// 音楽・カフェの見せ場。ここでは「動き終わった姿」を描き、動きは useClassicMotion が付ける

// 1文字ずつ下からせり上がる見出し（読み上げは aria-label で1文として扱う）
export const Chars: React.FC<{ text: string }> = ({ text }) => (
    <span aria-hidden="true">
        {text.split(' ').map((word, w) => (
            <span key={w} className="char-word">
                {[...word].map((c, i) => <span key={i} className="char-mask"><span className="char">{c}</span></span>)}
            </span>
        ))}
    </span>
);

// 途切れずに流れる帯。同じ中身を並べて繰り返す（読み上げるのは1組目だけ）
export const Marquee: React.FC<{ className?: string; reverse?: boolean; children: React.ReactNode }> = ({ className = '', reverse, children }) => (
    <div className={`marquee ${className}`} data-reverse={reverse}>
        {[0, 1, 2, 3].map(i => <ul key={i} className="marquee-row" aria-hidden={i > 0}>{children}</ul>)}
    </div>
);

export const MusicStage = () => (
    <section id="music" className="stage studio-stage">
        <div className="stage-copy">
            <h2 className="display" aria-label="My Favorite Music."><Chars text="My Favorite Music." /></h2>
        </div>
        <Studio id="music" />
    </section>
);

// 「LIKES」の形に穴が開いたミントの板。穴を拡大して通り抜ける
export const LikesCover: React.FC = () => (
    <svg className="likes-cover" aria-hidden="true">
        <mask id="likes-mask">
            <rect width="100%" height="100%" fill="#fff" />
            <text className="likes-hole" x="50%" y="50%" textAnchor="middle" dominantBaseline="central" fill="#000">LIKES</text>
        </mask>
        <rect className="likes-fill" width="100%" height="100%" fill="var(--color-mint)" />
        <rect width="100%" height="100%" fill="var(--color-mint)" mask="url(#likes-mask)" />
    </svg>
);

export const CafeStage = () => (
    <section id="cafes" className="stage studio-stage">
        <div className="stage-copy">
            <h2 className="display" aria-label="My Favorite Cafes."><Chars text="My Favorite Cafes." /></h2>
        </div>
        <Studio id="cafes" />
    </section>
);
