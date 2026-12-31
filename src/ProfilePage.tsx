import { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CafeStage, Chars, LikesCover, Marquee, MusicStage } from './components/Stages';
import TiltCard from './components/TiltCard';
import { useClassicMotion } from './useClassicMotion';

const musicData = [
    { id: '01', title: 'かみつきたい', artist: 'カネコアヤノ', format: '4th Album 燦々', date: '2019.09.05', imgUrl: '/images/kaneko.jpg', linkUrl: 'https://music.apple.com/jp/album/%E3%81%8B%E3%81%BF%E3%81%A4%E3%81%8D%E3%81%9F%E3%81%84/1476048308?i=1476048310' },
    { id: '02', title: 'strawberry fields forever', artist: 'The Beatles', format: 'single', date: '1967.02.17', imgUrl: '/images/beatles.jpg', linkUrl: 'https://music.apple.com/jp/album/%E3%82%B9%E3%83%88%E3%83%AD%E3%83%99%E3%83%AA%E3%83%BC-%E3%83%95%E3%82%A3%E3%83%BC%E3%83%AB%E3%82%BA-%E3%83%95%E3%82%A9%E3%83%BC%E3%82%A8%E3%83%90%E3%83%BC-2009-digital-remaster/1441163490?i=1441163771' },
    { id: '03', title: 'Laugh away', artist: 'YUI', format: '3rd Album I LOVED YESTERDAY', date: '2008.04.09', imgUrl: '/images/yui.jpg', linkUrl: 'https://music.apple.com/jp/album/laugh-away/1537445609?i=1537445614' },
    { id: '04', title: 'incident (feat. JAGGLA)', artist: 'KID FRESINO', format: 'Album 20,Stop it.', date: '2021.01.06', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/ce/f9/54/cef954c8-bad0-c19d-edee-fd676c0f2c25/4538182932285.png/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/incident-feat-jaggla/1545272168?i=1545272466' },
    { id: '05', title: 'Expressions', artist: 'STUTS', format: 'Album Orbit', date: '2022.10.12', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/29/82/d5/2982d5f5-dc5d-fb1c-3f73-665af9652151/4580789497216.png/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/expressions-feat-daichi-yamamoto-campanella-ryugo-ishida/1644645711?i=1644645725' },
    { id: '06', title: '26', artist: 'カネヨリマサル', format: 'single', date: '2023.01.04', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/d8/51/08/d8510834-2594-3a2a-9d02-0392450d8681/VEATP-40734.jpg/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/26/1660206896?i=1660206897' },
    { id: '07', title: '温度', artist: 'さらさ', format: 'ネイルの島', date: '2022.04.13', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/b2/3c/81/b23c8176-ed8a-006f-c243-e99e086e8482/salasa_EPnail_H1_4000px350dpi.jpg/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/%E6%B8%A9%E5%BA%A6/1616637338?i=1616637340' },
    { id: '08', title: 'Material Lover', artist: 'SIENNA SPIRO', format: 'プラダを着た悪魔2 サウンドトラック', date: '2025.07.25', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/a6/74/14/a674143b-9f3c-a148-b29b-b55457849ad1/26UMGIM46877.rgb.jpg/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/material-lover/1895776688?i=6764429256' },
    { id: '09', title: 'Hey my friend', artist: 'Tommy heavenly6', format: 'single', date: '2004.05.26', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/4c/6d/0d/4c6d0d9b-e28b-ca46-69db-dd31f3db77f6/jacket_DFCL01259B00Z_550.jpg/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/hey-my-friend/1536102889?i=1536102893' },
    { id: '10', title: 'Merry Christmas Mr. Lawrence', artist: '坂本龍一', format: 'Album 1996', date: '1996.06.04', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music3/v4/71/bf/3c/71bf3c52-cab3-ce6d-4f24-516c080ecd69/FLCG-3130_RBG.jpg/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/merry-christmas-mr-lawrence/926730741?i=926730802' },
    { id: '11', title: '2am In Central', artist: 'ENNY', format: 'EP We Go Again', date: '2023.04.13', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/06/b1/4a/06b14aa5-89d7-6de0-96eb-75ff17f8ac2c/197188185442.jpg/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/2am-in-central/1677423457?i=1677423720' },
    { id: '12', title: 'Magnetic Love', artist: 'BuzzEar', format: 'Melt Into You', date: '2026.02.06', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/3b/c7/08/3bc7083d-ce21-7b61-42c3-a3013b3475fa/artwork.jpg/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/magnetic-love/1875526423?i=1875526431' },
    { id: '13', title: 'CANDY', artist: 'Mr.Children', format: 'Album I ♥ U', date: '2005.09.21', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/e3/c0/73/e3c0732d-a0ea-bb1f-e08c-ba4c392970df/dj.vwvtxzla.jpg/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/candy/1374928841?i=1374928851' },
    { id: '14', title: 'As It Was', artist: 'Prep', format: 'single', date: '2022.08.26', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/5f/70/d2/5f70d2b8-b0ee-db3e-1b48-45f707db230a/850041979113.jpg/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/as-it-was/1637453666?i=1637453672' },
    { id: '15', title: 'Low Rider', artist: 'War', format: "Album Why Can't We Be Friends?", date: '1975', imgUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a4/e7/a6/a4e7a6d8-dd73-5d78-48ed-ab4d2ceeedae/602527594880.jpg/600x600bb.jpg', linkUrl: 'https://music.apple.com/jp/album/low-rider/1202370682?i=1202371162' },
];

const playlistData = [
    {
        no: '01', t: '洋楽ロック',
        songs: [
            { title: 'All You Need Is Love', artist: 'The Beatles', album: 'The Beatles 1967-1970', time: '3:49' },
            { title: "Don't be cruel", artist: 'Elvis Presley', album: 'The essential Elvis Presley', time: '2:05' },
            { title: '21st Century Schizoid Man', artist: 'King Crimson', album: 'In the Court of the Crimson King', time: '7:23' },
            { title: 'Nemesis', artist: 'Arch Enemy', album: 'Doomsday Machine', time: '3:58' },
            { title: 'ZOMBIFIED', artist: 'Falling In Reverse', album: 'ZOMBIFIED - Single', time: '3:39' },
            { title: 'Crazy Train', artist: 'Ozzy Osbourne', album: 'Blizzard of Ozz', time: '4:53' },
            { title: 'CARRY ON', artist: 'ANGRA', album: 'ANGLES CRY', time: '5:04' },
        ]
    },
    {
        no: '02', t: '散歩してるときに聴いている曲',
        songs: [
            { title: '光の方へ', artist: 'カネコアヤノ', album: '燦々', time: '3:50' },
            { title: '明るい未来', artist: 'never young beach', album: 'fam fam', time: '3:54' },
            { title: '目の下', artist: '柴田聡子', album: 'Your Favorite Things', time: '3:14' },
            { title: 'Baby Powder', artist: 'Janevieve', album: 'Division', time: '2:57' },
            { title: '君が泣くなら', artist: 'Lamp', album: '東京ユウトピア通信', time: '4:57' },
            { title: 'Viva Nao Mais', artist: 'Freddie Dredd', album: 'Viva Nao Mais - Single', time: '2:04' },
        ]
    },
    {
        no: '03', t: '街の中でゆっくり聴く曲',
        songs: [
            { title: '丸の内サディスティック', artist: '椎名林檎', album: '無罪モラトリアム', time: '3:55' },
            { title: 'NIGHT TOWN', artist: 'フレンズ', album: 'コンコロール', time: '4:10' },
            { title: 'Plastic Love', artist: '竹内まりや', album: 'VARIETY', time: '4:51' },
            { title: '琥珀色の街、上海蟹の朝', artist: 'くるり', album: '琥珀色の街、上海蟹の朝', time: '5:05' },
        ]
    },
    {
        no: '04', t: '心が疲れたときに寄り添う曲',
        songs: [
            { title: '笑えれば', artist: 'ウルフルズ', album: 'ええねん', time: '4:45' },
            { title: 'やさしさで溢れるように', artist: 'JUJU', album: 'What\'s Love?', time: '4:52' },
            { title: '手紙 〜拝啓 十五の君へ〜', artist: 'アンジェラ・アキ', album: 'ANSWER', time: '5:12' },
        ]
    },
];

const cafeData = [
    {
        no: '01', n: 'アール座 読書館', a: '杉並区高円寺南3丁目', tag: ['#読書', '#静寂'],
        mapSrc: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3239.9024492375092!2d139.64589309113296!3d35.70401809712562!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6018f27d22cf60d5%3A0xb4bfa1e3b414cdd!2z44Ki44O844Or5bqnIOiqreabuOmkqA!5e0!3m2!1sja!2sjp!4v1779380309643!5m2!1sja!2sjp'
    },
    {
        no: '02', n: 'しのカフェ', a: '中野区野方1丁目', tag: ['#古民家', '#猫'],
        mapSrc: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3239.593466793662!2d139.65653207578896!3d35.71162047257746!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6018f28498ae62db%3A0x8bb3f92ecff3432d!2z44GX44Gu44Kr44OV44Kn!5e0!3m2!1sja!2sjp!4v1779379754408!5m2!1sja!2sjp'
    },
    {
        no: '03', n: '名曲・珈琲 新宿ランブル', a: '新宿区新宿3丁目', tag: ['#名曲', '#シャンデリア'],
        mapSrc: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3240.448119252419!2d139.70395969999998!3d35.69058869999999!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x60188cdb01e97e91%3A0x1faa7dea16f28f27!2z5ZCN5puy4oCi54-I55CyIOaWsOWuv-OCieOCk-OBtuOCiw!5e0!3m2!1sja!2sjp!4v1779379424485!5m2!1sja!2sjp'
    }
];

const uniqueAreasCount = new Set(cafeData.map(c => c.a.split('区')[0] + '区')).size;

const facts = [
    { label: '年齢', value: '19歳' },
    { label: '血液型', value: 'B型' },
    { label: '趣味', value: '散歩、ギター、喫茶店/カフェ巡り、御朱印集め/神社巡り、自然界隈' },
    { label: 'MBTI', value: 'ENTP-A' },
    { label: 'ラブタイプ', value: 'FARE' },
];

const artists = ['Radiohead', 'Bon Iver', 'The 1975', 'Cigarettes After Sex', 'YOASOBI', 'People In The Box'];

const brands = [
    { file: 'ralph-lauren', name: 'Ralph Lauren' },
    { file: 'arcteryx', name: "Arc'teryx" },
    { file: 'levis', name: "Levi's" },
    { file: 'carhartt', name: 'Carhartt' },
    { file: 'vivienne-westwood-nana', name: 'Vivienne Westwood × NANA' },
];

const menuItems = [
    { id: 'top', label: 'PROFILE' },
    { id: 'music', label: 'FAVORITE MUSIC' },
    { id: 'likes', label: 'LIKES' },
    { id: 'cafes', label: 'RECOMMEND CAFE' },
];

const instagramUrl = 'https://www.instagram.com/galoisvertex44/';
const easeOut = [0.16, 1, 0.3, 1] as const;

const AlbumCard: React.FC<{ album: (typeof musicData)[number] }> = ({ album }) => (
    <a href={album.linkUrl} target="_blank" rel="noopener noreferrer" className="album tile card block overflow-hidden">
        <div className="aspect-square overflow-hidden relative">
            <img src={album.imgUrl} alt="" loading="lazy" className="cover" />
            <span className="album-play"><Icon d="M8 5v14l11-7z" className="w-7 h-7" />Play Song</span>
        </div>
        <div className="p-4 md:p-6">
            <h4 className="font-bold text-lg leading-snug [overflow-wrap:anywhere]">{album.title}</h4>
            <p className="mt-1">{album.artist}</p>
            <p className="mt-2 text-sm">{album.format}</p>
            <p className="text-sm tabular-nums">{album.date}</p>
        </div>
    </a>
);

const Icon: React.FC<{ d: string; className?: string }> = ({ d, className = 'w-6 h-6' }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

const ProfilePage: React.FC = () => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    // 開いているプレイリスト（null は閉じた状態）と、切り替えた向き
    const [playlist, setPlaylist] = useState<number | null>(null);
    const [direction, setDirection] = useState(1);

    const pageRef = useRef<HTMLDivElement>(null);
    const dialogRef = useRef<HTMLDivElement>(null);
    const openerRef = useRef<HTMLElement | null>(null);
    useClassicMotion(pageRef);

    const isOverlayOpen = isMenuOpen || playlist !== null;
    useEffect(() => {
        if (!isOverlayOpen) return;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            setIsMenuOpen(false);
            setPlaylist(null);
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKey);
        };
    }, [isOverlayOpen]);

    // ダイアログを開いたら中へ、閉じたら元のボタンへフォーカスを移す
    const isDialogOpen = playlist !== null;
    useEffect(() => {
        if (isDialogOpen) dialogRef.current?.focus();
        else openerRef.current?.focus({ preventScroll: true });
    }, [isDialogOpen]);

    const movePlaylist = (to: number) => {
        setDirection(to > (playlist ?? 0) ? 1 : -1);
        setPlaylist(to);
    };

    const goTo = (id: string) => {
        setIsMenuOpen(false);
        // 見せ場のある章は、動き終わった位置まで進める
        const top = ScrollTrigger.getById(id)?.end
            ?? document.getElementById(id)!.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    };

    const current = playlist === null ? null : playlistData[playlist];

    return (
        <MotionConfig reducedMotion="user">
            <div ref={pageRef} className="classic-page">
                <div className="mesh" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
                <div className="curtain" aria-hidden="true"></div>
                <div id="scroll-progress" aria-hidden="true"></div>

                <div inert={isDialogOpen}>
                    <header>
                        <span className="absolute top-6 left-4 md:top-10 md:left-8 z-10 rounded-full bg-blue px-5 py-3 text-sm font-bold leading-none">System Online</span>
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            aria-label={isMenuOpen ? 'メニューを閉じる' : 'メニューを開く'}
                            aria-expanded={isMenuOpen}
                            className={`menu-button fixed z-50 top-4 right-4 md:top-8 md:right-8 ${isMenuOpen ? 'is-open' : ''}`}
                        >
                            <span></span><span></span>
                        </button>
                    </header>

                    <AnimatePresence>
                        {isMenuOpen && (
                            <motion.nav
                                key="menu"
                                aria-label="メニュー"
                                className="fixed inset-0 z-40 bg-blue flex flex-col justify-center gap-2 md:gap-4 px-6 md:px-20"
                                initial={{ clipPath: 'circle(0% at calc(100% - 60px) 60px)' }}
                                animate={{ clipPath: 'circle(150% at calc(100% - 60px) 60px)' }}
                                exit={{ clipPath: 'circle(0% at calc(100% - 60px) 60px)', transition: { duration: 0.45, ease: [0.7, 0, 0.84, 0] } }}
                                transition={{ duration: 0.8, ease: easeOut }}
                            >
                                {[...menuItems, { id: 'instagram', label: 'INSTAGRAM' }].map((item, i) => (
                                    <span key={item.id} className="block overflow-hidden">
                                        <motion.span
                                            className="block"
                                            initial={{ y: '105%' }}
                                            animate={{ y: 0 }}
                                            transition={{ duration: 0.7, ease: easeOut, delay: 0.12 + i * 0.05 }}
                                        >
                                            {item.id === 'instagram'
                                                ? <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="menu-link">{item.label}</a>
                                                : <button onClick={() => goTo(item.id)} className="menu-link">{item.label}</button>}
                                        </motion.span>
                                    </span>
                                ))}
                            </motion.nav>
                        )}
                    </AnimatePresence>

                    <main className="relative isolate">
                        {/* ---------- プロフィール ---------- */}
                        <section id="top" className="wrap min-h-svh grid lg:grid-cols-[1.15fr_1fr] gap-12 lg:gap-20 items-center pt-32 pb-20 relative">
                            <div className="hero-disc" aria-hidden="true">
                                <div className="vinyl">
                                    <div className="grooves">
                                        <span className="record-sheen" />
                                        <span className="vinyl-label" />
                                    </div>
                                    <i /><i /><i />
                                </div>
                            </div>
                            <div className="hero-copy relative">
                                <h1 className="hero-name" aria-label="望月"><Chars text="望月" /></h1>
                                <p className="hero-in on-pink mt-4">Name / MCName</p>
                                <p className="hero-in on-pink mt-10 max-w-[32em] leading-[1.95]">
                                    趣味は散歩、御朱印集め、喫茶店/カフェ巡り、ギターを弾くことです。好きな食べ物はアイスクリームで、とにかく甘いものが好きです!! 現在はITの学校に通っています。将来はAIエンジニアになりたいと思っており、そのために国家資格の勉強をしています。よろしくお願いします！
                                </p>
                                <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="hero-in button mt-10">
                                    <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" /></svg>
                                    @galoisvertex44
                                </a>
                            </div>

                            <div className="relative flex gap-6 md:gap-10 items-start">
                                <TiltCard max={9} className="facts card flex-1 p-7 md:p-10">
                                    <p className="font-bold text-lg mb-6">IT系の専門学生してます！</p>
                                    <dl>
                                        {facts.map(f => (
                                            <div key={f.label} className="relative py-4 grid grid-cols-[6.5rem_1fr] gap-3">
                                                <span className="fact-line" aria-hidden="true"></span>
                                                <dt>{f.label}</dt>
                                                <dd className="font-bold">{f.value}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                    <p className="font-bold mt-6 mb-4">土日の過ごし方！</p>
                                    <ul className="flex flex-wrap gap-2">
                                        {['# 喫茶店巡り', '# 古着屋巡り', '# 都内探索/遠出'].map(t => <li key={t} className="tag">{t}</li>)}
                                    </ul>
                                </TiltCard>
                                <div className="hero-vertical hidden sm:block"><p className="hero-in display-jp [writing-mode:vertical-rl] text-4xl md:text-5xl">散歩大好きまん</p></div>
                            </div>
                        </section>

                        {/* ---------- 音楽 ---------- */}
                        <MusicStage />
                        <div id="music-body">
                        <div className="wrap section relative">
                            <div className="decor decor-ring" data-parallax="0.35" aria-hidden="true"></div>
                            <div className="decor decor-disc" data-parallax="-0.25" aria-hidden="true"></div>
                            <div className="section-head"><h3>Top {musicData.length} Albums</h3></div>
                            {/* メイソンリー：広い画面は3列（列ごとに速度が違う）、狭い画面は2段組み */}
                            <div className="masonry">
                                <div className="masonry-col">
                                    {[0, 3, 6, 9, 12].map(i => <AlbumCard key={i} album={musicData[i]} />)}
                                </div>
                                <div className="masonry-col">
                                    <AlbumCard album={musicData[1]} />
                                    <div className="tile card p-5 md:p-8">
                                        <p className="text-sm">My Music Philosophy</p>
                                        <p className="display-jp text-xl md:text-4xl leading-[1.45] md:leading-[1.45] my-5 [word-break:auto-phrase]">「描写一つごとにあった音楽を聞きたい」</p>
                                        <p>情景にあった音楽を聞くのが好きです。</p>
                                    </div>
                                    <AlbumCard album={musicData[4]} />
                                    <AlbumCard album={musicData[7]} />
                                    <AlbumCard album={musicData[10]} />
                                    <AlbumCard album={musicData[14]} />
                                </div>
                                <div className="masonry-col">
                                    {[2, 5, 8, 11, 13].map(i => <AlbumCard key={i} album={musicData[i]} />)}
                                    <div className="tile card p-5 md:p-8">
                                        <div className="flex justify-between items-start">
                                            <img src="/images/kaneko.jpg" alt="" className="w-16 h-16 rounded-xl object-cover" />
                                            <div className="equalizer" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
                                        </div>
                                        <p className="text-sm mt-5">Now Playing</p>
                                        <p className="font-bold text-lg">かみつきたい</p>
                                        <p>カネコアヤノ</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <section className="overflow-x-clip pb-10">
                            <div className="wrap section-head"><h3>Favorite Artists</h3></div>
                            <Marquee className="artist">{artists.slice(0, 3).map(a => <li key={a}>{a}</li>)}</Marquee>
                            <Marquee className="artist" reverse>{artists.slice(3).map(a => <li key={a}>{a}</li>)}</Marquee>
                        </section>

                        <div className="wrap section relative">
                            <div className="decor decor-disc decor-left" data-parallax="0.3" aria-hidden="true"></div>
                            <div className="tile card p-7 md:p-12 relative">
                                <h3 className="font-bold text-2xl mb-4">My Playlist</h3>
                                {playlistData.map((pl, i) => (
                                    <button
                                        key={pl.no}
                                        className="playlist-row"
                                        onClick={e => { openerRef.current = e.currentTarget; setDirection(1); setPlaylist(i); }}
                                    >
                                        <span className="flex-1">
                                            <span className="block font-bold text-lg">{pl.t}</span>
                                            <span className="block text-sm">{pl.songs.length} songs</span>
                                        </span>
                                        <Icon d="M9 5l7 7-7 7" className="w-5 h-5" />
                                    </button>
                                ))}
                            </div>
                        </div>

                        </div>

                        {/* ---------- 好きなブランド：文字の穴を通り抜けて現れる ---------- */}
                        <section id="likes" className="stage flex flex-col justify-center gap-12">
                            <div className="wrap">
                                <h2 className="display">LIKES</h2>
                                <p className="on-pink mt-4">好きなブランド</p>
                            </div>
                            {/* 5ブランドを2周ぶん並べた、回転する円筒 */}
                            <div className="ring-view">
                                <ul className="brand-ring">
                                    {[...brands, ...brands].map((b, i) => (
                                        <li key={i} className="brand" style={{ '--i': i } as React.CSSProperties} aria-hidden={i >= brands.length}>
                                            <img src={`/images/brands/${b.file}.png`} alt={b.name} />
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <LikesCover />
                        </section>

                        {/* ---------- カフェ ---------- */}
                        <CafeStage />
                        <div id="cafe-body">
                        <div className="wrap section relative !pb-10">
                            <div className="decor decor-ring decor-left" data-parallax="0.4" aria-hidden="true"></div>
                            <dl className="flex flex-wrap gap-x-14 gap-y-6 mb-20">
                                {[
                                    { label: 'Visit Count', val: cafeData.length, unit: 'places' },
                                    { label: 'Areas', val: uniqueAreasCount, unit: 'cities' },
                                    { label: 'Saved', val: cafeData.length, unit: 'favorites' },
                                ].map(s => (
                                    <div key={s.label} className="on-pink flex items-baseline gap-3">
                                        <dt>{s.label}</dt>
                                        <dd>{s.val} {s.unit}</dd>
                                    </div>
                                ))}
                            </dl>

                            <div>
                                <div className="card p-7 max-w-3xl">
                                    <h3 className="font-bold text-xl mb-5">Search & Filter</h3>
                                    <input type="text" aria-label="Search cafes" placeholder="Search cafes..." className="search" />
                                    <p className="mt-7 mb-3 text-sm">Area</p>
                                    <ul className="flex flex-wrap gap-2">{['渋谷', '中野', '高円寺', '銀座', '新宿'].map(t => <li key={t} className="tag">{t}</li>)}</ul>
                                    <p className="mt-7 mb-3 text-sm">Category</p>
                                    <ul className="flex flex-wrap gap-2">{['古民家', '純喫茶', 'モダン', '読書', '静か', '猫'].map(t => <li key={t} className="tag">#{t}</li>)}</ul>
                                </div>
                            </div>
                            <div className="section-head mt-24 !mb-0"><h3>Featured Cafes</h3></div>
                        </div>

                        {/* スプリットスクリーン：地図と店の情報が逆方向に入れ替わる */}
                        <section className="split">
                            {cafeData.map(cf => (
                                <article key={cf.no} className="split-panel">
                                    <div className="split-half">
                                        <iframe
                                            src={cf.mapSrc}
                                            title={`${cf.n}の地図`}
                                            loading="lazy"
                                            referrerPolicy="no-referrer-when-downgrade"
                                            className="block w-full h-full border-0"
                                        ></iframe>
                                    </div>
                                    <div className="split-half split-info">
                                        <h4 className="display-jp">{cf.n}</h4>
                                        <p className="text-lg mt-6">{cf.a}</p>
                                        <ul className="flex gap-2 mt-6">{cf.tag.map(t => <li key={t} className="tag">{t}</li>)}</ul>
                                    </div>
                                </article>
                            ))}
                        </section>

                        <div className="wrap section relative">
                            <div className="decor decor-disc" data-parallax="-0.3" aria-hidden="true"></div>

                            {/* ブロークングリッド：大きさと位置をずらして重ね、1枚ずつ違う速さで動かす */}
                            <div className="section-head"><h3>Latest Articles</h3></div>
                            <div className="broken broken-articles">
                                {[0.05, -0.05, 0.09].map((speed, i) => (
                                    <article key={i} data-parallax={speed} className="article tile card p-7 flex flex-col justify-between gap-8">
                                        <h4 className="font-bold text-xl md:text-2xl leading-relaxed md:leading-relaxed [word-break:auto-phrase]">都会の喧騒を離れて見つけた、静かすぎる喫茶店 3選</h4>
                                        <p className="text-sm tabular-nums">2024.05.24 / Diary</p>
                                    </article>
                                ))}
                            </div>

                            <div className="section-head mt-36"><h3>My Favorite List</h3></div>
                            <ul className="broken broken-favorites">
                                {['茶亭 羽當', 'カフェ・ド・ランブル', 'ライオン', '琥珀', '珈琲 タイム'].map((n, i) => (
                                    <li key={n} data-parallax={[0.06, -0.04, 0.09, -0.06, 0.05][i]} className="favorite tile card display-jp p-6 text-2xl [writing-mode:vertical-rl]">{n}</li>
                                ))}
                            </ul>
                        </div>
                        </div>
                    </main>

                    <footer className="wrap pb-16 on-pink relative">Mochi Profile / Holographic Interface</footer>
                </div>

                {/* ---------- プレイリスト詳細 ---------- */}
                <AnimatePresence>
                    {current && playlist !== null && (
                        <motion.div
                            key="dialog"
                            ref={dialogRef}
                            role="dialog"
                            aria-modal="true"
                            aria-label={current.t}
                            tabIndex={-1}
                            className="fixed inset-0 z-[70] flex items-end md:items-center justify-center md:p-8 outline-none"
                            initial={{ backgroundColor: 'rgba(252, 59, 127, 0)' }}
                            animate={{ backgroundColor: 'rgba(252, 59, 127, 0.92)' }}
                            exit={{ backgroundColor: 'rgba(252, 59, 127, 0)' }}
                            transition={{ duration: 0.3 }}
                            onClick={() => setPlaylist(null)}
                        >
                            <motion.div
                                className="card card-solid w-full max-w-4xl h-[88svh] md:h-[78svh] flex flex-col overflow-hidden max-md:rounded-b-none"
                                initial={{ y: '100vh' }}
                                animate={{ y: 0 }}
                                exit={{ y: '100vh', transition: { duration: 0.35, ease: [0.7, 0, 0.84, 0] } }}
                                transition={{ duration: 0.7, ease: easeOut }}
                                onClick={e => e.stopPropagation()}
                            >
                                <div className="flex justify-end gap-2 p-5">
                                    <button className="icon-button" aria-label="前のプレイリスト" disabled={playlist === 0} onClick={() => movePlaylist(playlist - 1)}><Icon d="M15 19l-7-7 7-7" /></button>
                                    <button className="icon-button" aria-label="次のプレイリスト" disabled={playlist === playlistData.length - 1} onClick={() => movePlaylist(playlist + 1)}><Icon d="M9 5l7 7-7 7" /></button>
                                    <button className="icon-button" aria-label="閉じる" onClick={() => setPlaylist(null)}><Icon d="M6 18L18 6M6 6l12 12" /></button>
                                </div>
                                <AnimatePresence mode="wait" initial={false} custom={direction}>
                                    <motion.div
                                        key={current.no}
                                        className="flex-1 overflow-y-auto px-6 md:px-12 pb-12"
                                        custom={direction}
                                        variants={{
                                            enter: (d: number) => ({ x: d * 80, opacity: 0 }),
                                            center: { x: 0, opacity: 1, transition: { duration: 0.45, ease: easeOut } },
                                            exit: (d: number) => ({ x: d * -80, opacity: 0, transition: { duration: 0.18 } }),
                                        }}
                                        initial="enter"
                                        animate="center"
                                        exit="exit"
                                    >
                                        <h2 className="display-jp text-3xl md:text-5xl leading-tight [word-break:auto-phrase]">{current.t}</h2>
                                        <p className="mt-3">{current.songs.length} songs</p>
                                        <ol className="mt-8">
                                            {current.songs.map(song => (
                                                <li key={song.title} className="song">
                                                    <span className="font-bold text-lg">{song.title}</span>
                                                    <span className="song-meta">{song.artist}</span>
                                                    <span className="song-meta max-md:hidden">{song.album}</span>
                                                    <span className="song-time">{song.time}</span>
                                                </li>
                                            ))}
                                        </ol>
                                    </motion.div>
                                </AnimatePresence>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <Analytics />
            </div>
        </MotionConfig>
    );
};

export default ProfilePage;
