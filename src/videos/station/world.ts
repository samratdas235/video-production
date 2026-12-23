// StationWorld: drives the railway station, heritage train, hero fruit basket, cabin interior,
// per-beat dynamic lighting (golden -> day -> noon -> day -> golden -> overcast -> dusk -> night -> dawn),
// sky-dome gradient, HDR blooming lanterns, and 2D cast staging.
import * as THREE from "three";
import { NOINK } from "../bridge/ink";
import { TONE, CHAR, untone } from "../bridge/shade";
import { CARD_K } from "../bridge/cardshade";
import { ctex } from "../bridge/paint";
import { fxCloud, Pen } from "../bridge/toon";
import { SHOTS, camAt, easeOut3, clamp01 } from "./story";
import { STATION_LIGHTS, STATION_LOOK } from "./moods";
import {
  buildStationScene, buildCabinScene, updateStationMotion, StationRefs, CabinRefs,
} from "./props";
import { Pool, Actor, Fx, stageStation, applyStage } from "./cast";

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

const discTex = () => ctex("st_sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 54, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
});

const haloTex = () => ctex("st_sunHalo", 256, 256, (g) => {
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

export class StationWorld {
  root = new THREE.Group();
  private station: StationRefs;
  private cabin: CabinRefs;
  private pool = new Pool();
  private actorPool: Actor[] = [];
  private fxPool: Fx[] = [];

  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private cabinFill: THREE.PointLight;
  private skyMat: THREE.ShaderMaterial;
  private sky: THREE.Mesh;
  private fog = new THREE.Fog("#b8d0ec", 25, 290);
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private clouds: THREE.Sprite[] = [];
  private motes: THREE.Sprite[] = [];

  private sunDir = new THREE.Vector3();
  private lookTarget = new THREE.Vector3();
  private camRight = new THREE.Vector3();

  constructor() {
    this.station = buildStationScene(this.root);
    this.cabin = buildCabinScene(this.root);

    this.hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
    this.root.add(this.hemi);

    this.sun = new THREE.DirectionalLight("#fff3e0", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 140;
    const S = 32;
    this.sun.shadow.camera.left = -S; this.sun.shadow.camera.right = S;
    this.sun.shadow.camera.top = S; this.sun.shadow.camera.bottom = -S;
    this.root.add(this.sun);
    this.root.add(this.sun.target);

    this.cabinFill = new THREE.PointLight("#ffd696", 0, 8);
    this.cabinFill.position.set(0.15, 2.25, 0.55);
    this.root.add(this.cabinFill);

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

    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffcf9e", transparent: true, opacity: 0.72, fog: false, depthWrite: false }));
    this.sunHalo.layers.set(NOINK);
    this.root.add(this.sunHalo);

    for (let i = 0; i < 6; i++) {
      const t = ctex(`st_cloud_${i}`, 600, 300, (g) => fxCloud(new Pen(g), i));
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: "#fbf8f1", transparent: true, opacity: 0.9, fog: false }));
      sp.position.set(-48 + i * 22, 26 + (i % 3) * 6, -85 - (i % 2) * 28);
      sp.scale.set(20, 10, 1);
      sp.layers.set(NOINK);
      this.root.add(sp);
      this.clouds.push(sp);
    }

    const dTex = haloTex();
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dTex, color: "#ffe9c4", transparent: true, opacity: 0.22, depthWrite: false }));
      sp.layers.set(NOINK);
      this.root.add(sp);
      this.motes.push(sp);
    }
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const sh = SHOTS[id - 1];
    const L = STATION_LIGHTS[sh.light];
    const W = STATION_LOOK[sh.light];

    // Pose camera
    const c = camAt(id, f);
    cam.position.set(...c.pos);
    this.lookTarget.set(...c.look);
    cam.lookAt(this.lookTarget);
    if (c.roll) cam.rotateZ((c.roll * Math.PI) / 180);
    if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld();

    // Sun direction relative to camera
    const fwd = this.lookTarget.clone().sub(cam.position).setY(0).normalize();
    this.camRight.set(-fwd.z, 0, fwd.x);
    const az = ((sh.sunAz ?? L.az) * Math.PI) / 180;
    const el = ((sh.sunEl ?? L.el) * Math.PI) / 180;
    this.sunDir.copy(fwd).multiplyScalar(Math.cos(az)).addScaledVector(this.camRight, Math.sin(az)).multiplyScalar(Math.cos(el));
    this.sunDir.y = Math.sin(el);
    this.sunDir.normalize();

    this.sun.target.position.copy(this.lookTarget);
    this.sun.position.copy(this.lookTarget).addScaledVector(this.sunDir, 50);
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;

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

    // Sun / moon disc & HDR halo
    const showSun = L.sunDisc !== "#000000";
    this.sunDisc.visible = showSun;
    this.sunHalo.visible = showSun && sh.light !== "night";
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(this.sunDir, 380);
      this.sunDisc.scale.setScalar(sh.light === "night" ? 16 : 24);
      (this.sunDisc.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(sh.light === "noon" ? 2.2 : 1.5);
      this.sunHalo.position.copy(cam.position).addScaledVector(this.sunDir, 385);
      this.sunHalo.scale.setScalar(76);
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc);
    }

    // Clouds & warm nostalgic dust motes
    this.clouds.forEach((cl, i) => {
      cl.visible = sh.scene === "station";
      cl.position.x = -48 + i * 22 + Math.sin(f * 0.004 + i) * 2.8;
      (cl.material as THREE.SpriteMaterial).color.set(W.cloud.lit);
    });

    const glowMood = sh.light === "golden" || sh.light === "dusk" || sh.light === "dawn";
    this.motes.forEach((sp, i) => {
      sp.visible = glowMood && sh.scene === "station";
      const a = i * 2.1 + f * 0.011;
      sp.position.set(
        cam.position.x + Math.sin(a) * 4.5 - fwd.x * 3.5,
        0.9 + Math.abs(Math.cos(a * 0.7)) * 2.2,
        cam.position.z + Math.cos(a) * 3.5 - fwd.z * 3.5
      );
      sp.scale.setScalar(0.22 + (i % 3) * 0.11);
    });

    // Switch world visibility + dynamic lamps + train/cabin motion
    this.station.root.visible = sh.scene === "station";
    this.cabin.root.visible = sh.scene === "cabin";
    this.cabinFill.intensity = sh.scene === "cabin" ? 2.2 : 0;

    if (sh.scene === "station") {
      updateStationMotion(this.station, f);
      const isDark = sh.light === "dusk" || sh.light === "night" || sh.light === "dawn";
      const lampGain = isDark ? 2.4 : 0.75;
      this.station.lampGlobes.forEach((m) => m.color.set("#ffdf94").multiplyScalar(lampGain));
      this.station.winGlowMat.color.set(isDark ? "#ffd07a" : "#89a4ba").multiplyScalar(isDark ? 1.85 : 1.0);
      this.station.carriageWins.emissiveIntensity = sh.light === "overcast" || isDark ? 2.2 : 0.65;
      this.station.headlampMat.color.set("#fff4cc").multiplyScalar(sh.id === 3 || sh.id === 6 ? 2.6 : 1.5);
      this.station.tailLampMat.color.set("#ff3b30").multiplyScalar(2.4);
    } else {
      // Unfamiliar station slowing down steadily outside the train window across Shots 9 & 10
      const u = clamp01((f - 1041) / 220);
      const slowCoast = 16.0 * (1 - easeOut3(clamp01(u * 0.85))) - 1.5 * u;
      this.cabin.outsideGroup.position.x = -slowCoast;
      this.cabin.cabinLampMat.color.set("#ffe0a3").multiplyScalar(2.1);
      this.cabin.outsideLamps.forEach((m) => m.color.set("#ffe09a").multiplyScalar(sh.light === "dawn" ? 1.8 : 2.5));
    }

    const staged = stageStation(f);
    applyStage(this.pool, this.actorPool, this.fxPool, this.root, staged, cam.position, this.camRight);

    return this.lookTarget;
  }
}
