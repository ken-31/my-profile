import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

const Model = lazy(() => import('./Model'));

export type SceneId = 'top' | 'music' | 'likes' | 'cafes';

const unavailable = <p role="status">3Dモデルを表示できません。WebGL 2 の設定をご確認ください。</p>;

class ModelBoundary extends Component<{ children: ReactNode }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    render() {
        return this.state.failed ? unavailable : this.props.children;
    }
}

export default function Studio({ id }: { id: SceneId }) {
    const host = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLDivElement>(null);
    const [near, setNear] = useState(id === 'top');
    const [active, setActive] = useState(id === 'top');
    const [ready, setReady] = useState(false);
    const view = useRef({ rotation: 0, zoom: 1, x: 0, y: 0 });
    const drag = useRef<number | null>(null);
    const title = {
        top: 'レコードプレーヤー',
        music: 'レコードプレーヤー',
        likes: 'スタジャン',
        cafes: 'カフェラテ',
    }[id];

    useEffect(() => {
        const element = host.current!;
        const preload = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) {
                setNear(true);
                preload.disconnect();
            }
        }, { rootMargin: '300%' });
        const visibility = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting));
        // 冒頭の幕開けを邪魔しないよう、次の章の準備は少し待ってから始める
        const wait = setTimeout(() => preload.observe(element), 2500);
        visibility.observe(element);
        return () => {
            clearTimeout(wait);
            preload.disconnect();
            visibility.disconnect();
        };
    }, []);

    function zoomBy(amount: number) {
        view.current.zoom = Math.max(0.72, Math.min(1.65, view.current.zoom + amount));
    }

    return (<>
        {/* 絵は章いっぱいに描き、触れる範囲だけを下の枠に絞る */}
        <div className="studio-canvas" ref={host}>
            <ModelBoundary>
                {near && <Suspense fallback={null}>
                    <Model id={id} active={active} view={view} frame={frame} onReady={setReady} fallback={unavailable} />
                </Suspense>}
            </ModelBoundary>
        </div>
        <div className="studio">
            <div
                ref={frame}
                className="viewport"
                tabIndex={0}
                role="group"
                aria-label={title + 'の3Dモデル。左右キーで回転、上下キーでズーム、Homeでリセット'}
                onPointerDown={e => {
                    if (!e.isPrimary || e.button !== 0) return;
                    drag.current = e.clientX;
                    e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={e => {
                    if (!e.isPrimary) return;
                    const bounds = e.currentTarget.getBoundingClientRect();
                    if (drag.current !== null) {
                        view.current.rotation += (e.clientX - drag.current) * Math.PI * 2 / bounds.width;
                        drag.current = e.clientX;
                    } else if (e.pointerType === 'mouse') {
                        view.current.x = (e.clientX - bounds.left) / bounds.width - 0.5;
                        view.current.y = (e.clientY - bounds.top) / bounds.height - 0.5;
                    }
                }}
                onLostPointerCapture={() => { drag.current = null; }}
                onPointerLeave={() => { view.current.x = view.current.y = 0; }}
                onKeyDown={e => {
                    switch (e.key) {
                        case 'ArrowLeft': view.current.rotation -= Math.PI / 8; break;
                        case 'ArrowRight': view.current.rotation += Math.PI / 8; break;
                        case 'ArrowUp': zoomBy(0.15); break;
                        case 'ArrowDown': zoomBy(-0.15); break;
                        case 'Home': view.current.rotation = 0; view.current.zoom = 1; break;
                        default: return;
                    }
                    e.preventDefault();
                }}
            >
                {near && !ready && <p role="status">3Dモデルを読み込み中…</p>}
            </div>
            {ready && <div className="viewer-tools">
                <span>↔ Drag to rotate</span>
                <button aria-label="縮小" onClick={() => zoomBy(-0.15)}>−</button>
                <button aria-label="拡大" onClick={() => zoomBy(0.15)}>+</button>
                <button aria-label="視点をリセット" onClick={() => {
                    view.current.rotation = 0;
                    view.current.zoom = 1;
                }}>↺</button>
            </div>}
        </div>
    </>);
}
