// SampleWorld: poses the London Walkie-Talkie scene, Optical Diagram, or Las Vegas Vdara Pool per frame,
// driving dynamic per-beat lighting (day / noon / overcast / golden), sky gradient, sun disc, fog, and props.
import * as THREE from "three";
import { NOINK } from "../bridge/ink";
import { TONE, CHAR, untone } from "../bridge/shade";
import { CARD_K } from "../bridge/cardshade";
import { ctex } from "../bridge/paint";
import { fxCloud, Pen } from "../bridge/toon";
import {
  SHOTS, camAt, clamp01, smooth, HOOK_MELT_F, MIRROR_SAG_F, CURVE_BEND_F, LOUVER_SNAP_F, VEGAS_SINGE_F,
} from "./story";
import { SAMPLE_LIGHTS, SAMPLE_LOOK } from "./moods";
import {
  buildLondonScene, buildDiagramScene, buildVegasScene, updateDiagram,
  LondonRefs, DiagramRefs, VegasRefs,
} from "./props";
import { Pool, Actor, Fx, stageSample, applyStage } from "./cast";

const SKY_VERT = `varying vec3 vD; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vD=normalize(position); gl_Position=projectionMatrix*viewMatrix*w; }`;
const SKY_FRAG = `varying vec3 vD; uniform vec3 uS0,uS1,uS2,uS3,uS4; uniform vec4 uE;
vec3 st(vec3 a,vec3 b,float e0,float e1,float el){ return mix(a,b,smoothstep(e0,e1,el)); }
void main(){
  float el=degrees(asin(clamp(vD.y,-1.0,1.0)));
  vec3 c=st(uS0,uS1,0.0,uE.x,el);
  c=mix(c,uS2,smoothstep(uE.x,uE.y,el));
  c=mix(c,uS3,smoothstep(uE.y,uE.z,el));
  c=mix(c,uS4,smoothstep(uE.z,uE.w,el));
  gl_FragColor=vec4(c,1.0);
}`;

const discTex = () => ctex("s_sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 54, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("s_sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
    im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});

export class SampleWorld {
  root = new THREE.Group();
  private london: LondonRefs;
  private diagram: DiagramRefs;
  private vegas: VegasRefs;
  private pool = new Pool();
  private actorPool: Actor[] = [];
  private fxPool: Fx[] = [];

  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial;
  private sky: THREE.Mesh;
  private fog = new THREE.Fog("#b8d0ec", 25, 320);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private clouds: THREE.Sprite[] = [];
  private dust: THREE.Sprite[] = [];

  private sunDir = new THREE.Vector3();
  private lookTarget = new THREE.Vector3();
  private camRight = new THREE.Vector3();

  constructor() {
    this.london = buildLondonScene(this.root);
    this.diagram = buildDiagramScene(this.root);
    this.vegas = buildVegasScene(this.root);

    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.root.add(this.hemi);

    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 160;
    const S = 38;
    this.sun.shadow.camera.left = -S; this.sun.shadow.camera.right = S;
    this.sun.shadow.camera.top = S; this.sun.shadow.camera.bottom = -S;
    this.root.add(this.sun);
    this.root.add(this.sun.target);

    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uS0: { value: new THREE.Color() }, uS1: { value: new THREE.Color() }, uS2: { value: new THREE.Color() },
        uS3: { value: new THREE.Color() }, uS4: { value: new THREE.Color() }, uE: { value: new THREE.Vector4(3, 8, 16, 40) },
      },
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), this.skyMat);
    this.sky.layers.set(NOINK);
    this.root.add(this.sky);

    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: "#ffffff", transparent: true, fog: false, depthWrite: false }));
    this.sunDisc.layers.set(NOINK);
    this.root.add(this.sunDisc);

    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffcf9e", transparent: true, opacity: 0.7, fog: false, depthWrite: false }));
    this.sunHalo.layers.set(NOINK);
    this.root.add(this.sunHalo);

    // Stylized cartoon clouds
    for (let i = 0; i < 6; i++) {
      const t = ctex(`s_cloud_${i}`, 600, 300, (g) => fxCloud(new Pen(g), i));
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: "#fbf8f1", transparent: true, opacity: 0.92, fog: false }));
      sp.position.set(-55 + i * 24, 34 + (i % 3) * 8, -95 - (i % 2) * 30);
      sp.scale.set(22, 11, 1);
      sp.layers.set(NOINK);
      this.root.add(sp);
      this.clouds.push(sp);
    }

    // Subtle floating bokeh / dust motes (Sample 8 inspired)
    const dTex = haloTex();
    for (let i = 0; i < 10; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dTex, color: "#fff8e8", transparent: true, opacity: 0.16, depthWrite: false }));
      sp.layers.set(NOINK);
      this.root.add(sp);
      this.dust.push(sp);
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const sh = SHOTS[id - 1];
    const L = SAMPLE_LIGHTS[sh.light];
    const W = SAMPLE_LOOK[sh.light];

    // Camera posing
    const c = camAt(id, f);
    cam.position.set(...c.pos);
    this.lookTarget.set(...c.look);
    cam.lookAt(this.lookTarget);
    if (c.roll) cam.rotateZ((c.roll * Math.PI) / 180);
    if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();

    // Camera-relative sun direction per shot
    const fwd = this.lookTarget.clone().sub(cam.position).setY(0).normalize();
    this.camRight.set(-fwd.z, 0, fwd.x);
    const az = ((sh.sunAz ?? L.az) * Math.PI) / 180;
    const el = ((sh.sunEl ?? L.el) * Math.PI) / 180;
    this.sunDir.copy(fwd).multiplyScalar(Math.cos(az)).addScaledVector(this.camRight, Math.sin(az)).multiplyScalar(Math.cos(el));
    this.sunDir.y = Math.sin(el);
    this.sunDir.normalize();

    this.sun.target.position.copy(this.lookTarget);
    this.sun.position.copy(this.lookTarget).addScaledVector(this.sunDir, 55);
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;

    // Sync twoTone & cardShade uniforms
    TONE.uLitCol.value.set(...L.lit);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...W.bounce);
    TONE.uSat.value = W.sat;

    CHAR.uCharTint.value.set(...L.charTint);
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);
    void CARD_K;

    // Sky & Fog
    this.sky.position.copy(cam.position);
    const u = this.skyMat.uniforms;
    [u.uS0, u.uS1, u.uS2, u.uS3, u.uS4].forEach((uni, i) => untone(W.sky.c[i], uni.value));
    u.uE.value.set(W.sky.e[1], W.sky.e[2], W.sky.e[3], W.sky.e[4]);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;

    // Sun disc + bloom halo
    const showSun = L.sunDisc !== "#000000";
    this.sunDisc.visible = showSun;
    this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(this.sunDir, 380);
      this.sunDisc.scale.setScalar(sh.id === 7 ? 38 : 24);
      (this.sunDisc.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(sh.light === "noon" ? 2.4 : 1.7);
      this.sunHalo.position.copy(cam.position).addScaledVector(this.sunDir, 385);
      this.sunHalo.scale.setScalar(sh.id === 7 ? 115 : 80);
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc);
    }

    // Clouds drift
    this.clouds.forEach((cl, i) => {
      cl.visible = sh.scene !== "diagram";
      cl.position.x = -55 + i * 24 + Math.sin(f * 0.004 + i) * 3.0;
      (cl.material as THREE.SpriteMaterial).color.set(W.cloud.lit);
    });

    // Subtle floating bokeh motes near camera
    this.dust.forEach((sp, i) => {
      const a = i * 2.3 + f * 0.008;
      sp.position.set(
        cam.position.x + Math.sin(a) * 6.5 - fwd.x * 5.0,
        cam.position.y + Math.cos(a * 0.7) * 2.2,
        cam.position.z + Math.cos(a) * 4.5 - fwd.z * 5.0
      );
      sp.scale.setScalar(0.35 + (i % 3) * 0.18);
    });

    // Switch scene & pose props
    this.london.root.visible = sh.scene === "london";
    this.diagram.root.visible = sh.scene === "diagram";
    this.vegas.root.visible = sh.scene === "vegas";

    if (sh.scene === "london") {
      // Walkie-Talkie solar glint
      this.london.glint.visible = sh.light === "noon" && f < LOUVER_SNAP_F;
      this.london.glint.position.y = 18 + Math.sin(f * 0.05) * 1.5;

      // Hotspot moves per beat (doormat -> egg -> mirror -> hidden on overcast/fix)
      if (sh.id === 3) {
        this.london.hotspot.visible = true;
        this.london.hotspot.position.set(4.6, 0.18, 6.2);
      } else if (sh.id === 4) {
        this.london.hotspot.visible = true;
        this.london.hotspot.position.set(1.5, 0.18, 8.8);
      } else if (sh.id === 1 || sh.id === 5) {
        this.london.hotspot.visible = true;
        this.london.hotspot.position.set(-2.4, 0.03, 9.2);
      } else {
        this.london.hotspot.visible = false;
      }
      this.london.hotspot.scale.setScalar(0.92 + 0.08 * Math.sin(f * 0.25));

      // Mirror sag animation in Hook (f128+) & Snap (f740+), reset in Setting/Overcast if needed, kept melted from f740 onward
      const sagHook = sh.id === 1 ? smooth((f - HOOK_MELT_F) / 14) : 0;
      const sagMain = f >= MIRROR_SAG_F ? smooth((f - MIRROR_SAG_F) / 16) : 0;
      const sag = Math.max(sagHook, sagMain);
      this.london.mirrorPivot.rotation.x = 0.65 * sag;
      this.london.mirrorPivot.rotation.z = -0.35 * sag;
      this.london.mirrorMelt.visible = sag > 0.25;
      this.london.mirrorMelt.scale.set(0.9, 1.0 + 1.2 * sag, 0.8);

      // Frying pan visible from Beat 4 onward
      this.london.panGroup.visible = sh.id >= 4 && sh.id <= 6;

      // Magnifying glass visible in Shot 9
      this.london.magGroup.visible = sh.id === 9;
      if (sh.id === 9) {
        const pulse = 0.9 + 0.25 * Math.sin(f * 0.3);
        this.london.magSpot.scale.setScalar(pulse);
      }

      // Aluminum louvers snap across facade sequentially in Shot 10 (f1412..1465)
      this.london.louvers.forEach((luv, idx) => {
        const trig = LOUVER_SNAP_F + idx * 3;
        if (f < trig) {
          luv.visible = false;
        } else {
          luv.visible = true;
          const u = smooth((f - trig) / 8);
          luv.position.x = (1 - u) * (idx % 2 ? 14 : -14);
        }
      });
    } else if (sh.scene === "diagram") {
      const bend = clamp01((f - CURVE_BEND_F) / 36);
      updateDiagram(this.diagram, bend);
    } else if (sh.scene === "vegas") {
      // Melting plastic cup at VEGAS_SINGE_F
      const melt = f >= VEGAS_SINGE_F ? smooth((f - VEGAS_SINGE_F) / 18) : 0;
      this.vegas.cup.scale.set(1 + 0.55 * melt, 1 - 0.62 * melt, 1 + 0.55 * melt);
      this.vegas.cup.position.y = 0.51 - 0.05 * melt;
    }

    // Pose 2D cartoon cast + diegetic cards
    const staged = stageSample(f, cam.position);
    applyStage(this.pool, this.actorPool, this.fxPool, this.root, staged, cam.position, this.camRight);

    return this.lookTarget;
  }
}
