import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { Suspense, useEffect, useMemo, useRef } from 'react';
import type { ReactNode, RefObject } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import type { SceneId } from './Studio';

type Props = {
    id: SceneId;
    view: RefObject<{ rotation: number; zoom: number; x: number; y: number }>;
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

function Exhibit({ id, view, onReady }: Props) {
    const cafe = id === 'cafes';
    const gltf = useLoader(GLTFLoader, cafe ? '/models/cafe.glb' : '/models/deck.glb');
    const environment = useLoader(HDRLoader, '/models/atelier.hdr');
    const labelArt = useLoader(THREE.TextureLoader, '/models/label.png');
    const studio = useMemo(() => {
        const map = environment.clone();
        map.mapping = THREE.EquirectangularReflectionMapping;
        return map;
    }, [environment]);
    const reduced = useReducedMotion();
    const pivot = useRef<THREE.Group>(null!);
    const motion = useRef({ shadowAngle: Infinity, slowFrames: 0, angle: 0, zoom: 1, pitch: 0, yaw: 0, entrance: 0 });

    // Both record players share the buffers but have independent moving parts.
    const parts = useMemo(() => {
        const model = gltf.scene.clone();
        model.traverse(child => {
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
            model, vinyl,
            disc,
            label,
        };
    }, [gltf, labelArt]);

    useEffect(() => () => {
        studio.dispose();
        parts.vinyl?.anisotropyMap?.dispose();
        parts.vinyl?.dispose();
        if (parts.label instanceof THREE.Mesh) {
            parts.label.material.map.dispose();
            parts.label.material.dispose();
        }
    }, [studio, parts]);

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
        state.yaw = follow(state.yaw, reduced ? 0 : input.x * 0.48);
        state.pitch = follow(state.pitch, reduced ? 0 : input.y * 0.32);
        state.entrance = reduced ? 1 : THREE.MathUtils.damp(state.entrance, 1, 3.2, dt);

        const intro = id === 'top';
        const trigger = ScrollTrigger.getById(intro ? 'view-top' : id);
        const t = reduced ? 0 : trigger?.animation?.progress() ?? 0;
        const close = intro ? t : Math.sin(t * Math.PI);
        const pitch = (cafe ? 0.54 : 0.68) + state.pitch + close * (cafe ? 0.79 : 0.49);
        const azimuth = (intro ? 0.54 : -0.57) + state.yaw + t * (intro ? -0.94 : 1.7);
        const fit = Math.max(1, 1.14 * size.height / size.width);
        const dolly = id === 'music' ? 0.18 : 0.12;
        const distance = (cafe ? 9.95 : 10.25) * fit * (1 - close * dolly + (1 - state.entrance) * 0.22) / state.zoom;
        const focus = cafe ? 0.68 : 0.72;
        const horizontal = distance * Math.cos(pitch);
        camera.position.set(horizontal * Math.sin(azimuth), focus + distance * Math.sin(pitch), horizontal * Math.cos(azimuth));
        camera.lookAt(0, focus, 0);
        pivot.current.rotation.y = state.angle + (1 - state.entrance) * 0.65;
        // The rotating vinyl is radially symmetric. Its silhouette stays fixed.
        gl.shadowMap.autoUpdate = false;
        if (Math.abs(pivot.current.rotation.y - state.shadowAngle) > 0.001) {
            state.shadowAngle = pivot.current.rotation.y;
            gl.shadowMap.needsUpdate = true;
        }
        if (!reduced && parts.disc && parts.label) {
            parts.disc.rotateY(-dt * Math.PI / 5);
            parts.label.rotateY(-dt * Math.PI / 5);
        }
    });

    return (
        <>
            <primitive object={studio} attach="environment" />
            <directionalLight
                position={[-3.5, 7, 3.5]} intensity={1.7} color="#fff4dc" castShadow
                shadow-mapSize={[768, 768]} shadow-camera-near={0.5} shadow-camera-far={18}
                shadow-camera-left={-3.7} shadow-camera-right={3.7} shadow-camera-top={3.7}
                shadow-camera-bottom={-3.7} shadow-bias={-0.00025} shadow-normalBias={0.006} shadow-radius={5}
            />
            <group ref={pivot} scale={cafe ? 27 : 10}>
                <primitive object={parts.model} dispose={null} />
            </group>
            <mesh rotation-x={-Math.PI / 2} receiveShadow>
                <planeGeometry args={[20, 20]} />
                <shadowMaterial transparent opacity={0.2} color="#392815" />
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
