import { Color, CylinderGeometry, Group, MathUtils, Matrix4, Mesh, MeshStandardMaterial, Object3D, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import type { SceneId } from './Studio';

const { smoothstep, lerp } = MathUtils;
const turn = Math.PI * 2;
const between = (p: number, inA: number, inB: number, outA: number, outB: number) =>
    smoothstep(p, inA, inB) * (1 - smoothstep(p, outA, outB));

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

export type Rig = {
    /** Moves the parts and returns how far the model is taken apart (0–1). */
    pose: (progress: number) => number;
    /** Things the hand-over to the next section needs. */
    record?: Group;
    zip?: { value: number };
};

const spindle = { x: -0.046, z: -0.003, y: 0.11 };

function rigDeck(model: Object3D, id: SceneId, motor?: Object3D): Rig {
    const arm = assembly(model, /^SM_(Tonearm|Coupler|Headshell|Pickup|Stylus|Lift|Screw00[45]|Rear|Weight)/, 0.153, -0.087);
    if (id === 'top') {
        // The needle drops as the visitor starts scrolling.
        return {
            pose: progress => {
                const parked = 1 - smoothstep(progress, 0.02, 0.24);
                arm.position.y = 0.009 * smoothstep(parked, 0, 0.3);
                arm.rotation.y = parked * 0.5;
                return 0;
            },
        };
    }
    const platter = assembly(model, /^SM_(Platter|Skirt|Strobe)/);
    const mat = assembly(model, /^SM_Mat$/);
    const record = assembly(model, /^SM_(Record|Label)$/, spindle.x, spindle.z);
    const drive = new Group();
    drive.position.set(spindle.x, 0.0862, spindle.z);
    if (motor) drive.add(motor);
    model.add(drive);
    const stator = drive.getObjectByName('SM_Stator');
    const rotor = drive.getObjectByName('SM_Rotor');
    return {
        record,
        pose: progress => {
            const swing = smoothstep(progress, 0.02, 0.13);
            const lift = between(progress, 0.12, 0.34, 0.48, 0.66);
            arm.position.y = 0.009 * swing;
            arm.rotation.y = swing * 0.68;
            platter.position.y = lift * 0.118;
            mat.position.y = lift * 0.168;
            record.position.set(spindle.x, lift * 0.222, spindle.z);
            record.quaternion.identity();
            // The direct-drive motor only exists for the eye once the platter has cleared it.
            drive.visible = lift > 0.13;
            const spread = smoothstep(lift, 0.13, 1);
            if (stator) stator.position.y = 0.003 + spread * 0.026;
            if (rotor) {
                rotor.position.y = 0.004 + spread * 0.073;
                rotor.rotation.y = progress * -14;
            }
            return lift;
        },
    };
}

// Inner radius of the cup at a given height, measured from the GLB.
const cupRadius = (y: number) => 0.0425 * Math.min(1, 0.55 + 0.45 * Math.sqrt(Math.max(0, (y - 0.018) / 0.036)));

function rigCafe(model: Object3D, pitcher?: Object3D): Rig {
    const cup = assembly(model, /^SM_(Cup|Handle|Gilt|Coffee)/);
    const spoon = assembly(model, /^SM_(Spoon|Silver|Finial)/);
    const coffee = model.getObjectByName('SM_Coffee');
    const pour = { value: 0 };
    const swirl = { value: 0 };
    if (coffee instanceof Mesh) {
        const material: MeshStandardMaterial = coffee.material.clone();
        // Milk pushes the crema outwards from the centre until the latte art is drawn.
        material.onBeforeCompile = shader => {
            shader.uniforms.uPour = pour;
            shader.uniforms.uSwirl = swirl;
            shader.uniforms.uEspresso = { value: new Color('#5a2f14') };
            shader.fragmentShader = 'uniform float uPour;\nuniform float uSwirl;\nuniform vec3 uEspresso;\n' + shader.fragmentShader.replace(
                '#include <map_fragment>',
                `vec2 fromCentre = vMapUv - 0.5;
                float reach = length(fromCentre) * 2.0;
                float twist = uSwirl * (1.0 - min(reach, 1.0));
                vec2 stirred = mat2(cos(twist), sin(twist), -sin(twist), cos(twist)) * fromCentre + 0.5;
                vec4 latte = texture2D(map, stirred);
                float edge = uPour * 1.35 + 0.05 * sin(atan(fromCentre.y, fromCentre.x) * 5.0 + uPour * 9.0) * uPour;
                diffuseColor.rgb *= mix(uEspresso, latte.rgb, 1.0 - smoothstep(edge - 0.3, edge, reach));`,
            );
        };
        coffee.material = material;
    }

    const jug = new Group();
    jug.rotation.order = 'YXZ';
    if (pitcher) jug.add(pitcher);
    const lip = new Vector3(0.004, 0.122, 0);
    const milk = new Mesh(
        new CylinderGeometry(0.0034, 0.0021, 1, 20),
        new MeshStandardMaterial({ color: '#fff8ea', roughness: 0.25 }),
    );
    milk.castShadow = true;
    model.add(jug, milk);

    return {
        pose: progress => {
            const level = lerp(0.03, 0.0655, smoothstep(progress, 0.22, 0.5));
            if (coffee) {
                coffee.position.y = level - 0.0655;
                const spread = cupRadius(level) / 0.0425;
                coffee.scale.set(spread, 1, spread);
            }
            pour.value = smoothstep(progress, 0.3, 0.56);
            swirl.value = 5 * smoothstep(progress, 0.82, 1);

            const here = between(progress, 0.05, 0.19, 0.53, 0.66);
            const tilt = between(progress, 0.14, 0.26, 0.46, 0.55);
            jug.visible = here > 0;
            jug.position.set(lip.x + (1 - here) * 0.2, lip.y + (1 - here) * 0.13, lip.z - (1 - here) * 0.1);
            jug.rotation.set(0, 0.55, lerp(-0.1, 0.92, tilt));

            // The stream falls first and is cut off from the top.
            const top = lerp(lip.y, level, smoothstep(progress, 0.495, 0.525));
            const bottom = lerp(lip.y, level, smoothstep(progress, 0.215, 0.24));
            milk.visible = top - bottom > 0.0005;
            milk.scale.set(1, Math.max(0.0005, top - bottom), 1);
            milk.position.set(lip.x, (top + bottom) / 2, lip.z);

            const lift = between(progress, 0.57, 0.67, 0.7, 0.81);
            cup.position.y = 0.045 * lift;
            cup.rotation.y = -turn * smoothstep(progress, 0.57, 0.81);
            spoon.rotation.y = 0.5 * lift;
            return lift;
        },
    };
}

// Everything right of this line belongs to the snap side of the jacket front.
const placketEdge = -0.0215;
const flare = (y: number) => 0.8 + 0.5 * y;

function rigJacket(model: Object3D): Rig {
    const zip = { value: 0 };
    const seen = new Map<MeshStandardMaterial, MeshStandardMaterial>();
    const snaps: { part: Object3D; x: number; z: number; order: number }[] = [];
    model.traverse(part => {
        if (/^SM_(Snap|Enamel)/.test(part.name)) {
            snaps.push({ part, x: part.position.x, z: part.position.z, order: part.position.y / 0.6 });
            return;
        }
        if (!(part instanceof Mesh)) return;
        // Triangles that bridge the placket get stretched, but only inside the gap the page cuts out.
        const split = (source: MeshStandardMaterial) => {
            const known = seen.get(source);
            if (known) return known;
            const material = source.clone();
            material.onBeforeCompile = shader => {
                shader.uniforms.uZip = zip;
                shader.vertexShader = 'uniform float uZip;\n' + shader.vertexShader.replace(
                    '#include <begin_vertex>',
                    `#include <begin_vertex>
                    transformed.x += (transformed.x > ${placketEdge} ? 1.0 : -1.0) * uZip * (0.8 + 0.5 * transformed.y);`,
                );
            };
            seen.set(source, material);
            return material;
        };
        part.material = Array.isArray(part.material) ? part.material.map(split) : split(part.material);
    });
    return {
        zip,
        pose: progress => {
            for (const { part, x, z, order } of snaps) {
                // The snaps pop open from the collar down, just ahead of the parting.
                const at = 0.8 + (1 - order) * 0.05;
                const pop = Math.sin(Math.PI * smoothstep(progress, at, at + 0.05));
                part.position.x = x + zip.value * flare(part.position.y);
                part.position.z = z + 0.022 * pop;
            }
            return 0;
        },
    };
}

export function rigModel(model: Object3D, id: SceneId, prop?: Object3D): Rig {
    if (id === 'likes') return rigJacket(model);
    return id === 'cafes' ? rigCafe(model, prop) : rigDeck(model, id, prop);
}

// The camera shows the object first, then moves in on the part that leads to the next section.
export function cameraPath(id: SceneId, progress: number, lift: number) {
    const sweep = smoothstep(progress, 0, 1);
    switch (id) {
        case 'likes': {
            const t = smoothstep(progress, 0.2, 0.8);
            const back = smoothstep(t, 0.05, 0.43);
            const front = smoothstep(t, 0.57, 0.98);
            const detail = back - front;
            return {
                azimuth: lerp(-0.28, Math.PI, back) + front * Math.PI,
                pitch: 0.13 * (1 - front) - 0.12 * Math.sin(t * turn),
                distance: 9.6 - detail * 2.35,
                focus: 2.12 + detail * 0.22,
            };
        }
        case 'music': {
            // Come to rest facing the deck, so the record can leave the frame squarely.
            const orbit = smoothstep(progress, 0, 0.72);
            return {
                azimuth: -0.78 + orbit * (turn + 0.78),
                pitch: 0.66 - 0.4 * lift,
                distance: 10.4 + 0.5 * lift,
                focus: 0.73 + lift * 1.05,
            };
        }
        case 'cafes': {
            const pouring = between(progress, 0.02, 0.18, 0.54, 0.7);
            return {
                azimuth: 0.64 - 0.75 * smoothstep(progress, 0.05, 0.55) - 0.5 * smoothstep(progress, 0.55, 0.8),
                pitch: 0.56 + 0.12 * pouring - 0.2 * lift,
                distance: 9.95 + 4 * pouring,
                focus: 0.69 + 1.35 * pouring + lift * 0.8,
            };
        }
        case 'top':
            return {
                azimuth: 0.54 - 1.1 * sweep,
                pitch: 0.68 + 0.3 * sweep,
                distance: 10.25 - 1.4 * sweep,
                focus: 0.72,
            };
    }
}

// Where each close-up ends (scene units) and how much of the view the target has to fill.
export const closeUp: Partial<Record<SceneId, { from: number; to: number; target: Vector3; radius: number; pitch: number }>> = {
    top: { from: 0.3, to: 0.96, target: new Vector3(spindle.x * 10, 1.12, spindle.z * 10), radius: 0.47, pitch: 1.5 },
    likes: { from: 0.76, to: 0.9, target: new Vector3(0, 0.34 + 0.37 * 5.2, 0.8), radius: 1.55, pitch: 0 },
    cafes: { from: 0.78, to: 0.98, target: new Vector3(0, 0.0655 * 27, 0), radius: 1.06, pitch: 1.5 },
};

type Stage = {
    section: HTMLElement; camera: PerspectiveCamera; pivot: Group; progress: number;
    /** Canvas size and the point the model is centred on, in CSS pixels. */
    width: number; height: number; x: number; y: number; viewHeight: number;
};

// Clip paths, unlike gradient masks, are not re-rasterised for every step.
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;

const quarter = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
const roll = new Quaternion();
const up = new Vector3(0, 1, 0);
const matrix = new Matrix4();
const place = new Vector3();
const facing = new Quaternion();
const size = new Vector3();

// The last beat of each chapter: the object itself cuts the page open onto the next section.
export function openNextSection(id: SceneId, rig: Rig, stage: Stage) {
    const { section, camera, pivot, progress, width, height, x, y, viewHeight } = stage;
    const { style } = section;
    const reach = Math.hypot(width, viewHeight) / 2;
    style.clipPath = '';

    if (id === 'top') {
        const open = smoothstep(progress, 0.66, 0.97);
        if (open <= 0) return;
        const r = open ** 2 * reach * 1.05;
        style.clipPath = `path(evenodd, "M0 0H${width}V${height}H0Z${disc(x, y, r)}")`;
        return;
    }

    if (id === 'cafes') {
        const open = smoothstep(progress, 0.86, 0.985);
        if (open <= 0) return;
        // A liquid edge: three slow waves that calm down as the opening grows.
        let blob = '';
        for (let i = 0; i < 72; i++) {
            const a = i / 72 * turn;
            const wave = 1 + (1 - open * 0.75) * (0.16 * Math.sin(a * 3 + progress * 26) + 0.09 * Math.sin(a * 5 - progress * 34) + 0.05 * Math.sin(a * 8 + progress * 18));
            const r = open ** 1.7 * reach * 1.3 * wave;
            blob += `${i ? 'L' : 'M'}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
        }
        style.clipPath = `path(evenodd, "M0 0H${width}V${height}H0Z${blob}Z")`;
        return;
    }

    if (id === 'likes' && rig.zip) {
        const open = smoothstep(progress, 0.85, 0.985);
        const halfView = Math.tan(MathUtils.degToRad(camera.fov / 2)) * camera.aspect * camera.position.distanceTo(closeUp.likes!.target);
        rig.zip.value = open ** 1.6 * halfView * 1.35 / pivot.scale.x;
        if (open <= 0) return;
        const edge = (side: number, h: number) => {
            place.set(placketEdge + side * rig.zip!.value * flare(h), h, 0.15).applyMatrix4(pivot.matrixWorld).project(camera);
            return [(place.x + 1) / 2 * width, (1 - place.y) / 2 * height];
        };
        // Extend each placket edge to the top and bottom of the screen.
        const at = (side: number, py: number) => {
            const [ax, ay] = edge(side, 0.45);
            const [bx, by] = edge(side, 0.3);
            return (ax + (bx - ax) * (py - ay) / (by - ay)).toFixed(1);
        };
        style.clipPath = `polygon(0 0, ${at(-1, 0)}px 0, ${at(-1, height)}px 100%, ${at(1, height)}px 100%, ${at(1, 0)}px 0, 100% 0, 100% 100%, 0 100%)`;
        return;
    }

    if (id === 'music' && rig.record) {
        const held = smoothstep(progress, 0.66, 0.8);
        if (held <= 0) return;
        // The record turns to face the visitor, winds up to the right, then rolls across and wipes the page.
        const radius = viewHeight * 0.56;
        const windUp = smoothstep(progress, 0.74, 0.83);
        const sprint = MathUtils.clamp((progress - 0.83) / 0.155, 0, 1);
        const px = lerp(lerp(x, width, windUp), -radius * 1.05, sprint ** 1.5);
        const tan = Math.tan(MathUtils.degToRad(camera.fov / 2));
        const depth = 0.15 * pivot.scale.x * height / (2 * tan * radius);
        const perPixel = 2 * tan * depth / height;
        roll.setFromAxisAngle(up, (width - px) / radius);
        facing.copy(quarter).multiply(roll);
        // The view offset has moved the optical axis to (x, y).
        place.set((px - x) * perPixel, (y - viewHeight / 2) * perPixel, -depth);
        matrix.compose(place, facing, size.copy(pivot.scale))
            .multiply(new Matrix4().makeTranslation(0, -spindle.y, 0))
            .premultiply(camera.matrixWorld)
            .premultiply(new Matrix4().copy(rig.record.parent!.matrixWorld).invert());
        matrix.decompose(place, facing, size);
        rig.record.position.lerp(place, held);
        rig.record.quaternion.slerp(facing, held);
        if (sprint > 0) {
            // Everything left of the axle, plus the record itself (same winding, so the overlap stays solid).
            const left = Math.max(0, px);
            style.clipPath = `path("M0 0H${left}V${height}H0Z${disc(px, viewHeight / 2, radius * 0.988)}")`;
        }
    }
}
