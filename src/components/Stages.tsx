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

// 分解図の部品。上から順に。z は盤の直径に対する浮かせる高さ
const callouts = ['レーベル', 'レコード盤', 'スリップマット', 'プラッター', 'キャビネット'];

export const MusicStage: React.FC = () => (
    <section id="music" className="stage">
        <div className="stage-object record" aria-hidden="true">
            <div className="rig">
                <div className="layer layer-extra layer-cabinet" data-z="-0.52"><b></b></div>
                <div className="layer layer-extra layer-platter" data-z="-0.26"></div>
                <div className="layer layer-extra layer-mat" data-z="0"></div>
                <div className="layer" data-z="0.26">
                    <svg viewBox="0 0 200 200" className="record-spin">
                        <circle cx="100" cy="100" r="100" fill="var(--color-blue)" />
                        <g className="record-detail" fill="none" stroke="var(--color-beige)" strokeWidth="0.6">
                            {[42, 48, 54, 60, 66, 72, 78, 84, 90, 95].map(r => <circle key={r} cx="100" cy="100" r={r} strokeOpacity={r % 4 ? 0.2 : 0.4} />)}
                            <circle cx="100" cy="100" r="99.4" strokeOpacity="0.7" />
                        </g>
                    </svg>
                    <div className="record-sheen record-detail"></div>
                </div>
                <div className="layer" data-z="0.52">
                    <svg viewBox="0 0 200 200" className="record-spin record-detail">
                        <defs><clipPath id="record-label"><circle cx="100" cy="100" r="33" /></clipPath></defs>
                        <image href="/images/kaneko.jpg" x="67" y="67" width="66" height="66" preserveAspectRatio="xMidYMid slice" clipPath="url(#record-label)" />
                        <circle cx="100" cy="100" r="33" fill="none" stroke="var(--color-beige)" strokeWidth="1.2" />
                        <circle cx="100" cy="100" r="3" fill="var(--color-pink)" />
                    </svg>
                </div>
            </div>
            <ul className="callouts">{callouts.map(c => <li key={c}>{c}</li>)}</ul>
        </div>
        <div className="stage-copy">
            <h2 className="display" aria-label="My Favorite Music."><Chars text="My Favorite Music." /></h2>
            <p className="stage-sub on-pink">About Me</p>
        </div>
    </section>
);

// 「LIKES」の形に穴が開いた青い板。穴を拡大して通り抜ける
export const LikesCover: React.FC = () => (
    <svg className="likes-cover" aria-hidden="true">
        <mask id="likes-mask">
            <rect width="100%" height="100%" fill="#fff" />
            <text className="likes-hole" x="50%" y="50%" textAnchor="middle" dominantBaseline="central" fill="#000">LIKES</text>
        </mask>
        <rect className="likes-fill" width="100%" height="100%" fill="var(--color-beige)" />
        <rect width="100%" height="100%" fill="var(--color-blue)" mask="url(#likes-mask)" />
    </svg>
);

export const CafeStage: React.FC = () => (
    <section id="cafes" className="stage">
        <div className="coffee" aria-hidden="true">
            <svg viewBox="0 0 2400 120" preserveAspectRatio="none">
                <path fill="var(--color-blue)" d="M0 60 Q150 0 300 60 T600 60 T900 60 T1200 60 T1500 60 T1800 60 T2100 60 T2400 60 V121 H0Z" />
            </svg>
            <div></div>
        </div>
        <svg className="stage-object cup" viewBox="0 0 240 240" fill="none" stroke="var(--color-beige)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <defs><clipPath id="cup-inside"><path d="M40 100H176V146A48 48 0 0 1 128 194H88A48 48 0 0 1 40 146Z" /></clipPath></defs>
            <g clipPath="url(#cup-inside)"><rect className="cup-fill" x="36" y="116" width="144" height="82" fill="var(--color-blue)" stroke="none" /></g>
            <path className="cup-line" pathLength="1" d="M40 100H176V146A48 48 0 0 1 128 194H88A48 48 0 0 1 40 146Z" />
            <path className="cup-line" pathLength="1" d="M176 112H188A25 25 0 0 1 188 162H173" />
            <path className="cup-line" pathLength="1" d="M20 216H196" />
            {[78, 108, 138].map(x => (
                <path key={x} className="cup-steam" pathLength="1" d={`M${x} 78C${x - 14} 62 ${x + 14} 48 ${x} 30`} />
            ))}
        </svg>
        <div className="stage-copy">
            <h2 className="display" aria-label="My Favorite Cafes."><Chars text="My Favorite Cafes." /></h2>
            <p className="stage-sub on-pink">Cafe Guide</p>
        </div>
    </section>
);
