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
            gsap.to('#scroll-progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });

            // ---- 冒頭：青い幕が上がり、名前がせり上がる
            gsap.timeline({ defaults: { ease: 'expo.out' } })
                .fromTo('.curtain', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.9, ease: 'expo.inOut' })
                .from($('#top .char'), {
                    yPercent: 115, rotationX: -75, transformPerspective: 750,
                    transformOrigin: '50% 100%', duration: 1.15, stagger: 0.1,
                }, 0.4)
                .from('.vinyl', { scale: 0.28, rotation: -140, duration: 1.3 }, 0.38)
                .from('.facts dt, .facts dd', { y: 14, autoAlpha: 0, stagger: 0.045, duration: 0.55 }, 0.76)
                .from($$('.hero-in'), { y: 36, autoAlpha: 0, duration: 0.8, stagger: 0.07 }, 0.65)
                .from('.facts', { clipPath: 'inset(0% 0% 100% 0% round 1.75rem)', duration: 1, clearProps: 'clipPath' }, 0.6)
                .from($$('.fact-line'), { scaleX: 0, duration: 0.8, stagger: 0.06 }, 0.85);

            // ---- 背景：メッシュグラデーションの色だまりがゆっくり漂う
            $$('.mesh i').forEach((blob, i) => gsap.to(blob, {
                xPercent: [38, -30, 26, -42][i], yPercent: [24, -34, -28, 30][i], scale: [1.25, 0.85, 1.3, 1.1][i],
                duration: 15 + i * 4, ease: 'sine.inOut', repeat: -1, yoyo: true,
            }));

            // ---- パララックス：手前ほど速く、奥ほど遅く
            const leave = { trigger: '#top', start: 0, end: 'bottom top', scrub: true };
            const disc = $('.hero-disc');
            const music = $('#music');
            const record = $('.record');
            const top = $('#top');

            // カードから飛び出した盤を、次のステージの開始位置と直径に合わせる。
            gsap.set(record, { visibility: 'hidden' });
            const flight = gsap.timeline({
                defaults: { ease: 'sine.inOut' },
                scrollTrigger: {
                    trigger: music, start: 'top bottom', end: 'top top',
                    scrub: true, invalidateOnRefresh: true,
                },
            });
            flight
                .to(disc, {
                    x: () => top.clientWidth / 2 - disc.offsetLeft - disc.offsetWidth / 2,
                    y: () => top.offsetHeight - disc.offsetTop - disc.offsetHeight / 2 + music.offsetHeight / 2,
                    duration: 1, ease: 'power1.inOut',
                }, 0)
                .to(disc, { rotationX: 54, rotationY: -23, duration: 0.43 }, 0)
                .to(disc, { rotationX: 0, rotationY: 0, duration: 0.42 }, 0.43)
                .to('.vinyl-label', { rotation: 420, duration: 1, ease: 'none' }, 0)
                .to('.grooves .record-sheen', { rotation: -130, duration: 1 }, 0)
                .to('.vinyl i', {
                    opacity: 0.75, scale: i => 1.04 + i * 0.08,
                    z: i => 22 + i * 24, stagger: 0.045, duration: 0.32,
                }, 0.1)
                .to('.vinyl i', { opacity: 0, scale: 1.5, z: 0, duration: 0.29, stagger: 0.04 }, 0.49)
                .to('.grooves', { opacity: 0, duration: 0.21 }, 0.72)
                .to(disc, { scale: () => record.offsetWidth * 0.12 / disc.offsetWidth, duration: 0.45 }, 0.55)
                .set(disc, { visibility: 'hidden' }, 1)
                .set(record, { visibility: 'visible' }, 1);

            gsap.to('.hero-copy', { y: () => innerWidth >= 1024 ? innerHeight * 0.14 : 0, ease: 'none', scrollTrigger: { ...leave, invalidateOnRefresh: true } });
            gsap.to('.hero-vertical', { y: () => innerHeight * -0.22, ease: 'none', scrollTrigger: { ...leave } });
            const drift = (scope: string) => $$(`${scope} [data-parallax]`).forEach(d => {
                const amount = Number(d.dataset.parallax);
                gsap.fromTo(d, { y: () => innerHeight * amount }, { y: () => innerHeight * -amount, ease: 'none', scrollTrigger: { trigger: d.parentElement, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } });
            });

            // ---- 音楽：青い点 → 全画面 → レコード → 分解図
            const toCenter = (o: HTMLElement) => ({
                x: () => innerWidth / 2 - (o.offsetLeft + o.offsetWidth / 2),
                y: () => music.offsetHeight / 2 - (o.offsetTop + o.offsetHeight / 2),
            });
            const cover = () => (Math.hypot(innerWidth, innerHeight) / record.offsetWidth) * 1.05;
            gsap.timeline({
                scrollTrigger: {
                    id: 'music', trigger: music, start: 'top top', end: '+=280%', pin: true, scrub: 0.6, invalidateOnRefresh: true,
                    onToggle: s => record.classList.toggle('is-playing', s.isActive || s.progress === 1),
                },
            })
                .fromTo(record, { ...toCenter(record), scale: 0.12 }, { ...toCenter(record), scale: cover, duration: 0.35, ease: 'power2.in' })
                .from($$('#music .char'), { yPercent: 110, duration: 0.2, stagger: 0.008, ease: 'power3.out' }, 0.28)
                .to(record, { x: 0, y: 0, scale: 1, duration: 0.5, ease: 'power3.inOut' }, 0.55)
                .fromTo(record, { rotation: -300 }, { rotation: 0, duration: 0.55, ease: 'power2.out' }, 0.55)
                .from($$('.record-detail'), { autoAlpha: 0, duration: 0.2 }, 0.78)
                .from('#music .stage-sub', { autoAlpha: 0, y: 20, duration: 0.12 }, 0.9)
                .fromTo('.layer-extra', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.06 }, 1.14)
                .to('.rig', { rotationX: 62, scale: 0.6, xPercent: innerWidth < 768 ? -24 : -14, duration: 0.4, ease: 'power2.inOut' }, 1.1)
                .to('.layer', { z: (_, l: HTMLElement) => record.offsetWidth * Number(l.dataset.z), rotation: -38, duration: 0.5, ease: 'power3.inOut' }, 1.2)
                .from('.callouts li', { autoAlpha: 0, x: -24, duration: 0.14, stagger: 0.04, ease: 'power2.out' }, 1.55)
                .to({}, { duration: 0.2 });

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
            drift('#music-body');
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
                scrollTrigger: { id: 'likes', trigger: '#likes', start: 'top top', end: '+=140%', pin: true, scrub: 0.6, invalidateOnRefresh: true },
            })
                .to('.likes-fill', { autoAlpha: 0, duration: 0.25 }, 0.05)
                .to(zoom, { t: 1, duration: 0.8, ease: 'power1.in', onUpdate: drawHole }, 0.1)
                .to('.likes-cover', { autoAlpha: 0, duration: 0.02 }, 0.9)
                .to({}, { duration: 0.15 });
            // 円筒をゆっくり回す
            driveByScroll($('#likes'), gsap.fromTo('.brand-ring', { rotationY: 0 }, { rotationY: -360, duration: 48, ease: 'none', repeat: -1, paused: true }));

            // ---- カフェ：コーヒーが満ちて、カップに収まる
            gsap.timeline({
                scrollTrigger: { id: 'cafes', trigger: '#cafes', start: 'top top', end: '+=170%', pin: true, scrub: 0.6, invalidateOnRefresh: true },
            })
                .fromTo('.coffee', { y: 0, yPercent: 92 }, { y: 0, yPercent: 0, duration: 0.4, ease: 'power1.inOut' })
                .fromTo('.coffee svg', { xPercent: 0 }, { xPercent: -45, duration: 1.05, ease: 'none' }, 0)
                .from($$('#cafes .char'), { yPercent: 110, duration: 0.2, stagger: 0.008, ease: 'power3.out' }, 0.28)
                .fromTo('.cup-line', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.25, stagger: 0.05, ease: 'power1.inOut' }, 0.32)
                // 丸い線端が点として残らないよう、描き始めるまで隠す
                .fromTo('.cup-line', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, stagger: 0.05 }, 0.32)
                .fromTo('.cup-steam', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, stagger: 0.04 }, 0.95)
                .to('.coffee', { yPercent: 100, duration: 0.42, ease: 'power2.inOut' }, 0.6)
                .fromTo('.cup-fill', { scaleY: 0 }, { scaleY: 1, duration: 0.36, ease: 'power1.out' }, 0.66)
                .from('#cafes .stage-sub', { autoAlpha: 0, y: 20, duration: 0.12 }, 0.9)
                .fromTo('.cup-steam', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.2, stagger: 0.04 }, 0.95)
                .to({}, { duration: 0.08 });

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

            // 湯気の揺れはカップが見える間だけ再生する。
            const steam = gsap.to('.cup-steam', {
                paused: true, x: 3, y: -9, strokeOpacity: 0.45, duration: 1.6,
                ease: 'sine.inOut', stagger: { each: 0.42, repeat: -1, yoyo: true },
            });
            const cupObserver = new IntersectionObserver(([entry]) => {
                steam.paused(!entry.isIntersecting);
            });
            cupObserver.observe($('.cup'));

            reveal('#cafe-body .tile');
            drift('#cafe-body');
            return () => {
                cupObserver.disconnect();
                split.classList.remove('is-live');
            };
        }, el);

        // Webフォントで行の高さが変わったら位置を測り直す
        let alive = true;
        document.fonts.ready.then(() => { if (alive) ScrollTrigger.refresh(); });
        return () => { alive = false; mm.revert(); };
    }, [root]);
}
