import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// クラシック表示の動きをすべてここで管理する。
// ScrollTrigger はピン留めの高さを順に足すので、ページの上から順に作ること。
export function useClassicMotion(root: RefObject<HTMLDivElement | null>) {
    useLayoutEffect(() => {
        const el = root.current;
        if (!el) return;
        const $ = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!;
        const $$ = (s: string) => gsap.utils.toArray<HTMLElement>(el.querySelectorAll(s));

        const mm = gsap.matchMedia();
        // 「視差効果を減らす」設定の人には動かさず、完成した姿をそのまま見せる
        mm.add('(prefers-reduced-motion: no-preference)', () => {
            el.classList.add('is-linked');
            gsap.to('#scroll-progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

            // ---- 冒頭：幕が上がり、名前がせり上がる
            gsap.timeline({ defaults: { ease: 'expo.out' } })
                .fromTo('.curtain', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'expo.inOut' })
                .from($$('#top .char'), {
                    yPercent: 115, rotationX: -75, transformPerspective: 750,
                    transformOrigin: '50% 100%', duration: 1.15, stagger: 0.1,
                }, 0.4)
                .from('.facts dt, .facts dd', { y: 14, autoAlpha: 0, stagger: 0.045, duration: 0.55 }, 0.76)
                .from($$('.hero-in'), { y: 36, autoAlpha: 0, duration: 0.8, stagger: 0.07 }, 0.65)
                .from('.facts', { clipPath: 'inset(0% 0% 100% 0% round 1.75rem)', duration: 1, clearProps: 'clipPath' }, 0.6)
                .from($$('.fact-line'), { scaleX: 0, duration: 0.8, stagger: 0.06 }, 0.85);

            // 3Dのカメラ（Model.tsx）が、この進行度を読んで動く
            const hero = $('#top');
            const tall = () => hero.offsetHeight > innerHeight + 1;
            gsap.timeline({
                defaults: { ease: 'power2.in' },
                scrollTrigger: {
                    id: 'view-top', trigger: hero, start: () => tall() ? 'bottom bottom' : 'top top', end: '+=170%',
                    pin: true, scrub: 0.5, invalidateOnRefresh: true,
                },
            })
                .to('#top .hero-copy > *', { x: () => -innerWidth, stagger: 0.012, duration: 0.24 }, 0.26)
                .to(hero, { '--tools': 0, duration: 0.06 }, 0.26)
                .to({}, { duration: 0.01 }, 0.98)
                .set(hero, { autoAlpha: 0 }, 0.99)
                .to({}, { duration: 0.01 }, 0.99);
            const studio = (id: string) => {
                const section = $('#' + id);
                gsap.timeline({
                    scrollTrigger: {
                        id, trigger: section, start: 'top top', end: '+=340%', pin: true, scrub: 0.55,
                    },
                })
                    .fromTo(section.querySelector('.stage-copy h2'), { yPercent: 7 }, { yPercent: -7, ease: 'none', duration: 1 }, 0)
                    .from($$('#' + id + ' .char'), { yPercent: 120, stagger: 0.005, duration: 0.09, ease: 'power3.out' }, 0)
                    .to($$('#' + id + ' .char'), { yPercent: -120, stagger: 0.003, duration: 0.07, ease: 'power2.in' }, id === 'cafes' ? 0.76 : 0.68)
                    .to(section, { '--tools': 0, duration: 0.04 }, 0.7)
                    .set(section, { autoAlpha: 0 }, 0.995);
            };
            const drift = (scope: string) => $$(`${scope} [data-parallax]`).forEach(d => {
                const amount = Number(d.dataset.parallax);
                gsap.fromTo(d, { y: () => innerHeight * amount }, { y: () => innerHeight * -amount, ease: 'none', scrollTrigger: { trigger: d.parentElement, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
            });

            studio('music');

            // カードは画面に入った順に、下端からマスクが開いて現れる
            const reveal = (selector: string) => {
                gsap.set(selector, { clipPath: 'inset(100% 0% 0% 0% round 1.75rem)' });
                ScrollTrigger.batch(selector, {
                    start: 'top 88%', once: true,
                    onEnter: cards => {
                        gsap.to(cards, { clipPath: 'inset(0% 0% 0% 0% round 1.75rem)', duration: 1.1, ease: 'expo.out', stagger: 0.09, clearProps: 'clipPath' });
                        const covers = cards.flatMap(c => [...c.querySelectorAll('.cover')]);
                        if (covers.length) gsap.from(covers, { scale: 1.3, duration: 1.5, ease: 'expo.out', stagger: 0.09 });
                    },
                });
            };
            reveal('#music-body .tile');
            // 列ごとに速度を変える（段組みになる狭い画面では動かさない）
            if (innerWidth >= 1024) {
                $$('.masonry-col').forEach((col, i) => gsap.fromTo(col, { y: [0, 130, 50][i] }, {
                    y: [0, -90, -20][i], ease: 'none', scrollTrigger: { trigger: '.masonry', start: 'top bottom', end: 'bottom top', scrub: 0.4 },
                }));
            }

            // ---- マーキー：スクロールの勢いで加速し、止まると元の速さに戻る
            const driveByScroll = (trigger: Element, loop: gsap.core.Tween) => {
                const settle = gsap.to(loop, { timeScale: 1, duration: 1.2, ease: 'power2.out', paused: true });
                ScrollTrigger.create({
                    trigger, start: 'top bottom', end: () => `bottom+=${innerHeight * 2} top`,
                    onToggle: s => { loop.paused(!s.isActive); },
                    onUpdate: s => { loop.timeScale(1 + Math.min(Math.abs(s.getVelocity()) / 500, 5)); settle.invalidate().restart(); },
                });
            };
            const marquee = (m: HTMLElement) => {
                const back = m.dataset.reverse === 'true';
                driveByScroll(m, gsap.fromTo(m.querySelectorAll('.marquee-row'), { xPercent: back ? -100 : 0 }, { xPercent: back ? 0 : -100, duration: 26, ease: 'none', repeat: -1, paused: true }));
            };
            $$('.artist').forEach(marquee);

            // ---- ブランド：LIKES の「I」の穴を拡大して通り抜ける
            const hole = $<SVGTextElement>('.likes-hole');
            const zoom = { t: 0 };
            const drawHole = () => {
                const box = hole.getExtentOfChar(1);
                const x = box.x + box.width / 2, y = innerHeight / 2;
                // 縦棒の幅は文字幅の約1/3。画面全体を覆うまで拡大する
                const s = Math.pow((innerWidth / (box.width * 0.3)) * 1.3, zoom.t);
                hole.setAttribute('transform', `translate(${gsap.utils.interpolate(x, innerWidth / 2, zoom.t)} ${y}) scale(${s}) translate(${-x} ${-y})`);
            };
            gsap.set('.likes-cover', { autoAlpha: 1 });
            gsap.timeline({
                scrollTrigger: { id: 'likes', trigger: '#likes', start: 'top top', end: '+=360%', pin: true, scrub: 0.6, invalidateOnRefresh: true },
            })
                .to('.likes-fill', { autoAlpha: 0, duration: 0.16 }, 0.02)
                .to(zoom, { t: 1, duration: 0.24, ease: 'power1.in', onUpdate: drawHole }, 0)
                .to('.likes-cover', { autoAlpha: 0, duration: 0.02 }, 0.24)
                .fromTo('#likes .stage-copy', { xPercent: -55 }, { xPercent: 0, duration: 0.15, ease: 'power3.out' }, 0.17)
                .from('.brand-rail', { yPercent: 105, duration: 0.16, ease: 'power3.out' }, 0.18)
                .to('#likes .stage-copy', { xPercent: -115, duration: 0.1, ease: 'power2.in' }, 0.74)
                .to('.brand-rail', { yPercent: 105, duration: 0.08, ease: 'power2.in' }, 0.75)
                .to('#likes', { '--tools': 0, duration: 0.04 }, 0.74)
                .set('#likes', { autoAlpha: 0 }, 0.995)
                .to({}, { duration: 0.005 }, 0.995);
            // ロゴを横に流す
            driveByScroll($('#likes'), gsap.fromTo('.brand-strip', { xPercent: 0 }, { xPercent: -50, duration: 17, ease: 'none', repeat: -1, paused: true }));

            studio('cafes');

            // ---- スプリットスクリーン：PCは左右の半分が上下逆に、スマホは上下の半分が左右逆に動く
            const split = $('.split');
            split.classList.add('is-live');
            const axis = innerWidth < 768 ? 'xPercent' : 'yPercent';
            const halves = $$('.split-panel').map(p => gsap.utils.toArray<HTMLElement>(p.children));
            // 画面外の地図は遅延読み込みが間に合わないので、近づいたら全部読み込む
            ScrollTrigger.create({ trigger: split, start: 'top bottom+=1200', once: true, onEnter: () => split.querySelectorAll('iframe').forEach(f => { f.loading = 'eager'; }) });
            const swap = gsap.timeline({
                defaults: { duration: 1, ease: 'power2.inOut' },
                scrollTrigger: { id: 'split', trigger: split, start: 'top top', end: `+=${(halves.length - 1) * 110}%`, pin: true, scrub: 0.6 },
            });
            halves.slice(1).forEach((next, i) => {
                const at = 0.25 + i * 1.35;
                next.forEach((half, side) => {
                    const from = side ? -100 : 100;
                    swap.to(halves[i][side], { [axis]: -from }, at).fromTo(half, { [axis]: from }, { [axis]: 0 }, at);
                });
            });
            swap.to({}, { duration: 0.3 });

            reveal('#cafe-body .tile');
            drift('#cafe-body');
            return () => {
                split.classList.remove('is-live');
                el.classList.remove('is-linked');
                // 3Dが付けた切り抜きも外す
                $$('.stage, #top').forEach(s => { s.style.clipPath = ''; });
            };
        }, el);

        // Webフォントで行の高さが変わったら位置を測り直す
        let alive = true;
        document.fonts.ready.then(() => { if (alive) ScrollTrigger.refresh(); });
        return () => { alive = false; mm.revert(); };
    }, [root]);
}
