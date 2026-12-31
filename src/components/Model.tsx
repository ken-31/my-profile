import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import type { ReactNode, RefObject } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { cameraPath, closeUp, openNextSection, rigModel } from './choreography';
import type { SceneId } from './Studio';

type Props = {
    id: SceneId;
    view: RefObject<{ rotation: number; zoom: number; x: number; y: number }>;
    /** 操作できる枠。モデルはこの中央に置き、キャンバスは章いっぱいに広げる */
    frame: RefObject<HTMLDivElement | null>;
    onReady: (ready: boolean) => void;
};

// Blender 側の材質名 → サイトの配色
const tints: Record<string, string> = { Vermilion: '#1f7a63', 'Petrol glaze': '#6cc7a6' };

// Brushed grooves scatter studio highlights radially around the spindle.
function grooveDirections() {
    const size = 128;
    const pixels = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const angle = Math.atan2(y - size / 2, x - size / 2);
            pixels.set([128 + 127 * Math.cos(angle), 128 + 127 * Math.sin(angle), 255, 255], (y * size + x) * 4);
        }
    }
    const map = new THREE.DataTexture(pixels, size, size);
    map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
}

// Soften the edge of the floor shadow when a close-up fills the canvas.
function fadeShadowEdges(shader: THREE.WebGLProgramParametersWithUniforms) {
    const varying = 'varying vec4 vClip;\n';
    shader.vertexShader = varying + shader.vertexShader.replace(
        '#include <project_vertex>', '#include <project_vertex>\nvClip = gl_Position;'
    );
    shader.fragmentShader = varying + shader.fragmentShader.replace(
        '#include <premultiplied_alpha_fragment>',
        `vec2 edge = abs(vClip.xy / vClip.w);
        gl_FragColor.a *= 1.0 - smoothstep(0.85, 1.0, max(edge.x, edge.y));
        #include <premultiplied_alpha_fragment>`
    );
}

function Exhibit({ id, view, frame, onReady }: Props) {
    const garment = id === 'likes';
    const asset = {
        top: { files: ['/models/deck.glb'], scale: 10 },
        music: { files: ['/models/deck.glb', '/models/motor.glb'], scale: 10 },
        likes: { files: ['/models/varsity.glb'], scale: 5.2 },
        cafes: { files: ['/models/cafe.glb', '/models/pitcher.glb'], scale: 27 },
    }[id];
    const [gltf, prop] = useLoader(GLTFLoader, asset.files);
    const environment = useLoader(HDRLoader, '/models/atelier.hdr');
    const labelArt = useLoader(THREE.TextureLoader, '/models/label.png');
    const studio = useMemo(() => {
        const map = environment.clone();
        map.mapping = THREE.EquirectangularReflectionMapping;
        return map;
    }, [environment]);
    const reduced = useReducedMotion();
    const { gl, scene, camera } = useThree();
    const pivot = useRef<THREE.Group>(null!);
    const key = useRef<THREE.DirectionalLight>(null);
    const aim = useRef(new THREE.Vector3());
    const motion = useRef({ shadowAngle: Infinity, shadowProgress: -1, elapsed: 0, slowFrames: 0, angle: 0, zoom: 1, pitch: 0, yaw: 0, entrance: 0 });

    // Both record players share the buffers but have independent moving parts.
    const parts = useMemo(() => {
        const model = gltf.scene.clone();
        const extra = prop?.scene.clone();
        for (const root of extra ? [model, extra] : [model]) root.traverse(child => {
            if (!(child instanceof THREE.Mesh)) return;
            child.castShadow = child.receiveShadow = true;
            // 差し色だけサイトの配色に合わせる（木・金属・陶器はそのまま）
            const materials: THREE.MeshStandardMaterial[] = [child.material].flat();
            materials.forEach(m => { if (tints[m.name]) m.color.set(tints[m.name]); });
        });
        const label = model.getObjectByName('SM_Label');
        if (label instanceof THREE.Mesh) {
            const map = labelArt.clone();
            map.flipY = false;
            map.colorSpace = THREE.SRGBColorSpace;
            map.anisotropy = 8;
            label.material = label.material.clone();
            label.material.map = map;
        }
        const disc = model.getObjectByName('SM_Record');
        let vinyl: THREE.MeshPhysicalMaterial | undefined;
        if (disc instanceof THREE.Mesh) {
            const { map, normalMap, metalness, roughness } = disc.material;
            vinyl = new THREE.MeshPhysicalMaterial({
                map, normalMap, metalness, roughness,
                anisotropy: 0.84, anisotropyMap: grooveDirections(),
            });
            disc.material = vinyl;
        }
        return {
            model, vinyl, rig: rigModel(model, id, extra),
            disc,
            label,
        };
    }, [gltf, prop, id, labelArt]);

    useEffect(() => () => {
        studio.dispose();
        parts.vinyl?.anisotropyMap?.dispose();
        parts.vinyl?.dispose();
        if (parts.label instanceof THREE.Mesh) {
            parts.label.material.map.dispose();
            parts.label.material.dispose();
        }
    }, [studio, parts]);

    // 画面に入る前に一度描いて画像とシェーダーをGPUへ送り、場面の切り替わりで止まらないようにする
    useEffect(() => {
        gl.render(scene, camera);
    }, [gl, scene, camera, parts]);

    useEffect(() => {
        onReady(true);
        return () => onReady(false);
    }, [onReady]);

    useFrame(({ camera, size, gl, setDpr, viewport }, delta) => {
        const input = view.current;
        const state = motion.current;
        // Downsample after sustained slow frames, ignoring the initial shader compilation.
        if (viewport.dpr > 0.75 && state.entrance > 0.9) {
            state.slowFrames = delta > 0.05 ? state.slowFrames + 1 : 0;
            if (state.slowFrames >= 12) {
                setDpr(Math.max(0.75, viewport.dpr * 0.75));
                state.slowFrames = 0;
            }
        }
        const dt = Math.min(0.12, delta);
        const follow = (from: number, to: number) => reduced ? to : THREE.MathUtils.damp(from, to, 9, dt);
        state.angle = follow(state.angle, input.rotation);
        state.zoom = follow(state.zoom, input.zoom);
        state.yaw = follow(state.yaw, reduced ? 0 : input.x * 0.82);
        state.pitch = follow(state.pitch, reduced ? 0 : input.y * 0.44);
        state.entrance = reduced ? 1 : Math.min(1, state.entrance + dt / 1.65);

        const intro = id === 'top';
        const trigger = ScrollTrigger.getById(intro ? 'view-top' : id);
        const t = reduced ? 0 : trigger?.animation?.progress() ?? 0;
        // 動かさない設定では、注ぎ終わったラテを見せる
        const lift = parts.rig.pose(reduced && id === 'cafes' ? 0.82 : t);
        const path = cameraPath(id, t, lift);
        const shot = closeUp[id];
        const near = shot ? THREE.MathUtils.smoothstep(t, shot.from, shot.to) : 0;
        const settle = 1 - near;
        const arrival = (1 - state.entrance) ** 3;
        state.elapsed += reduced ? 0 : dt;
        const sway = garment && !reduced ? Math.sin(state.elapsed * 1.34) * settle : 0;

        // 枠の中央にモデルを置き、寄るにつれて画面の中央へ移す
        const layer = gl.domElement.getBoundingClientRect();
        const box = frame.current!.getBoundingClientRect();
        const x = THREE.MathUtils.lerp(box.left - layer.left + box.width / 2, size.width / 2, near);
        const y = THREE.MathUtils.lerp(box.top - layer.top + box.height / 2, size.height - innerHeight / 2, near);
        const lens = camera as THREE.PerspectiveCamera;
        const tan = Math.tan(Math.PI * 16 / 180) * size.height / box.height;
        lens.fov = THREE.MathUtils.radToDeg(Math.atan(tan) * 2);
        lens.setViewOffset(size.width, size.height, size.width / 2 - x, size.height / 2 - y, size.width, size.height);

        const fit = Math.max(1, (garment ? 1.2 : 1.14) * box.height / box.width);
        let distance = path.distance * fit * (1 + arrival * 0.78) / state.zoom;
        const target = aim.current.set(0, path.focus, 0);
        if (shot) {
            // 対象が画面の角まで埋まる距離へ、一定の割合で近づく
            const reach = garment ? Math.max(size.width, innerHeight) / 2 : Math.hypot(size.width, innerHeight) / 2;
            distance *= (shot.radius * size.height / (2 * tan * reach) / distance) ** near;
            target.lerp(shot.target, near);
        }
        const pitch = THREE.MathUtils.clamp(
            THREE.MathUtils.lerp(path.pitch, shot?.pitch ?? 0, near) + state.pitch * settle, -0.2, 1.52);
        const azimuth = path.azimuth + state.yaw * settle;
        const horizontal = distance * Math.cos(pitch);
        camera.position.set(
            target.x + horizontal * Math.sin(azimuth), target.y + distance * Math.sin(pitch), target.z + horizontal * Math.cos(azimuth));
        camera.lookAt(target);
        camera.updateMatrixWorld();
        // ドラッグで回した分は、寄るときに近い方の正面へ戻す
        const nearestTurn = Math.round(state.angle / (Math.PI * 2)) * Math.PI * 2;
        pivot.current.rotation.y = THREE.MathUtils.lerp(state.angle, nearestTurn, near) + arrival * 3.8 + sway * 0.19;
        pivot.current.rotation.z = garment ? sway * 0.055 - arrival * 0.38 : 0;
        pivot.current.position.y = garment ? 0.34 + sway * 0.13 : 0;
        pivot.current.updateMatrixWorld();
        if (key.current && garment) key.current.shadow.intensity = settle;
        if (!reduced) openNextSection(id, parts.rig, {
            section: gl.domElement.closest('section')!, camera: lens, pivot: pivot.current, progress: t,
            width: size.width, height: size.height, x, y, viewHeight: innerHeight,
        });
        // The spinning disc has a constant silhouette. Redraw shadows when the rig moves.
        gl.shadowMap.autoUpdate = false;
        if (Math.abs(pivot.current.rotation.y - state.shadowAngle) > 0.005 ||
            Math.abs(t - state.shadowProgress) > 0.001) {
            state.shadowAngle = pivot.current.rotation.y;
            state.shadowProgress = t;
            gl.shadowMap.needsUpdate = true;
        }
        if (!reduced && parts.disc && parts.label) {
            parts.disc.rotateY(-dt * Math.PI / 2.4);
            parts.label.rotateY(-dt * Math.PI / 2.4);
        }
    });

    return (
        <>
            <primitive object={studio} attach="environment" />
            <directionalLight ref={key}
                position={[-3, 8.5, 2.8]} intensity={1.7} color="#fff4dc" castShadow
                shadow-mapSize={[768, 768]} shadow-camera-near={0.5} shadow-camera-far={18}
                shadow-camera-left={-3.7} shadow-camera-right={3.7} shadow-camera-top={3.7}
                shadow-camera-bottom={-3.7} shadow-bias={-0.00025} shadow-normalBias={0.006} shadow-radius={5}
            />
            <group ref={pivot} scale={asset.scale}>
                <primitive object={parts.model} dispose={null} />
            </group>
            <mesh rotation-x={-Math.PI / 2} receiveShadow>
                <planeGeometry args={[20, 20]} />
                <shadowMaterial onBeforeCompile={fadeShadowEdges} transparent opacity={0.2} color="#392815" />
            </mesh>
        </>
    );
}

export default function Model({ active, fallback, ...props }: Props & { active: boolean; fallback: ReactNode }) {
    return (
        <Canvas
            shadows="percentage"
            scene={{ environmentIntensity: 0.66 }}
            camera={{ fov: 32, near: 0.1, far: 60 }}
            dpr={[0.75, 1.25]}
            frameloop={active ? 'always' : 'never'}
            gl={{ alpha: true, antialias: true }}
            fallback={fallback}
        >
            <Suspense fallback={null}>
                <Exhibit {...props} />
            </Suspense>
        </Canvas>
    );
}
