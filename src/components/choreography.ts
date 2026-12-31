import { Group, MathUtils, Object3D } from 'three';
import type { SceneId } from './Studio';

const { smoothstep, lerp } = MathUtils;
const turn = Math.PI * 2;

// Group the individual Blender parts around their mechanical pivots.
// Distances inside the GLB are in metres.
function assembly(model: Object3D, names: RegExp, x = 0, z = 0) {
    const group = new Group();
    group.position.set(x, 0, z);
    model.add(group);
    for (const part of [...model.children]) {
        if (names.test(part.name)) group.attach(part);
    }
    return group;
}

export function rigModel(model: Object3D, id: SceneId) {
    if (id === 'music') {
        const arm = assembly(model, /^SM_(Tonearm|Coupler|Headshell|Pickup|Stylus|Lift|Screw00[45]|Rear|Weight)/, 0.153, -0.087);
        const platter = assembly(model, /^SM_(Platter|Skirt|Strobe)/);
        const mat = assembly(model, /^SM_Mat$/);
        const record = assembly(model, /^SM_(Record|Label)$/);
        return (progress: number) => {
            const swing = smoothstep(progress, 0.04, 0.21) * (1 - smoothstep(progress, 0.81, 0.97));
            const lift = smoothstep(progress, 0.21, 0.46) * (1 - smoothstep(progress, 0.6, 0.81));
            arm.position.y = 0.009 * swing;
            arm.rotation.y = swing * 0.68;
            platter.position.y = lift * 0.047;
            mat.position.y = lift * 0.112;
            record.position.y = lift * 0.184;
            return lift;
        };
    }
    if (id === 'cafes') {
        const cup = assembly(model, /^SM_(Cup|Handle|Gilt|Coffee)/);
        const spoon = assembly(model, /^SM_(Spoon|Silver|Finial)/);
        return (progress: number) => {
            const lift = Math.sin(Math.PI * smoothstep(progress, 0.06, 0.88));
            cup.position.y = 0.057 * lift;
            cup.rotation.y = -1.3 * lift;
            spoon.rotation.y = 0.78 * lift;
            return lift;
        };
    }
    return () => 0;
}

// Hold the embroidered back in view before completing the turn.
export function cameraPath(id: SceneId, progress: number, lift: number) {
    const sweep = smoothstep(progress, 0, 1);
    switch (id) {
        case 'likes': {
            const t = smoothstep(progress, 0.22, 1);
            const back = smoothstep(t, 0.05, 0.43);
            const front = smoothstep(t, 0.57, 0.98);
            const detail = back - front;
            return {
                azimuth: lerp(-0.28, Math.PI, back) + front * (Math.PI + 0.24),
                pitch: 0.13 - 0.2 * Math.sin(t * turn),
                distance: 9.6 - detail * 2.35,
                focus: 2.12 + detail * 0.22,
            };
        }
        case 'music':
            return {
                azimuth: -0.78 + sweep * (turn + 1.32),
                pitch: 0.72 - 0.36 * lift + 0.27 * Math.sin(Math.PI * progress * 2),
                distance: 10.35 - 2.3 * Math.sin(progress * turn) ** 2,
                focus: 0.73 + lift * 0.9,
            };
        case 'cafes':
            return {
                azimuth: 0.64 - sweep * (turn + 0.92),
                pitch: 0.56 - 0.36 * lift + 0.91 * Math.exp(-(((progress - 0.84) / 0.13) ** 2)),
                distance: 9.95 - 3.7 * Math.exp(-(((progress - 0.82) / 0.115) ** 2)),
                focus: 0.69 + lift * 0.99,
            };
        case 'top':
            return {
                azimuth: 0.54 - 2.65 * sweep,
                pitch: 0.68 + 0.72 * sweep,
                distance: 10.25 - 4.6 * sweep,
                focus: 0.72 + 0.34 * sweep,
            };
    }
}
