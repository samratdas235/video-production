// PeaceWorld: drives the hilltop mound scene, dynamic sky-dome gradient, sun/crescent moon halo,
// drifting clouds, 2D cel-shaded sitting boy billboard, and per-beat mood transitions.
import * as THREE from "three";
import { NOINK } from "../bridge/ink";
import { TONE, CHAR, untone } from "../bridge/shade";
import { ctex } from "../bridge/paint";
import { fxCloud, Pen } from "../bridge/toon";
import { SHOTS, camAt } from "./story";
import { PEACE_LIGHTS, PEACE_LOOK } from "./moods";
import { buildPeaceScene, updatePeaceMotion, moundHeight, PeaceRefs } from "./props";
import { drawSittingBoy } from "./cast";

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

const sunDiscTex = () =>
  ctex("pc_sunDisc", 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 48, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,252,238,1)");
    gr.addColorStop(0.85, "rgba(255,232,188,0.95)");
    gr.addColorStop(1, "rgba(255,210,150,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

const crescentMoonTex = () =>
  ctex("pc_crescent", 256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.save();
    g.beginPath();
    g.arc(128, 128, 72, 0, Math.PI * 2);
    g.fillStyle = "#f2f6ff";
    g.fill();
    g.globalCompositeOperation = "destination-out";
    g.beginPath();
    g.arc(156, 114, 62, 0, Math.PI * 2);
    g.fill();
    g.restore();
  });

const haloTex = () =>
  ctex("pc_halo", 256, 256, (g) => {
    const im = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const u = Math.hypot(x - 127.5, y - 127.5) / 128;
        const a =
          (0.58 * Math.exp(-((u / 0.28) ** 2)) + 0.34 * Math.exp(-((u / 0.62) ** 2))) *
          (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
        const i = (y * 256 + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = Math.round(255 * Math.min(1, a));
      }
    g.putImageData(im, 0, 0);
  });

export class PeaceWorld {
  root = new THREE.Group();
  private refs: PeaceRefs;
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial;
  private sky: THREE.Mesh;
  private fog = new THREE.Fog("#efa97e", 24, 240);
  private sunDisc: THREE.Sprite;
  private moonDisc: THREE.Sprite;
  private halo: THREE.Sprite;
  private clouds: THREE.Sprite[] = [];

  // Dedicated high-res canvas card for the sitting boy (re-drawn smoothly every frame for scarf/breath!)
  private boyCanvas: HTMLCanvasElement;
  private boyCtx: CanvasRenderingContext2D;
  private boyTex: THREE.CanvasTexture;
  private boyMat: THREE.MeshBasicMaterial;
  private boyMesh: THREE.Mesh;

  private sunDir = new THREE.Vector3();
  private lookTarget = new THREE.Vector3();

  constructor() {
    this.refs = buildPeaceScene(this.root);

    this.hemi = new THREE.HemisphereLight("#d8b4b8", "#6f5d52", 0.62);
    this.root.add(this.hemi);

    this.sun = new THREE.DirectionalLight("#ffba75", 3.4);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 120;
    const S = 22;
    this.sun.shadow.camera.left = -S;
    this.sun.shadow.camera.right = S;
    this.sun.shadow.camera.top = S;
    this.sun.shadow.camera.bottom = -S;
    this.root.add(this.sun);
    this.root.add(this.sun.target);

    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uS0: { value: new THREE.Color() },
        uS1: { value: new THREE.Color() },
        uS2: { value: new THREE.Color() },
        uS3: { value: new THREE.Color() },
        uS4: { value: new THREE.Color() },
        uE: { value: new THREE.Vector4(4, 11, 22, 42) },
      },
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(480, 28, 18), this.skyMat);
    this.sky.layers.set(NOINK);
    this.root.add(this.sky);

    this.sunDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: sunDiscTex(), color: "#ffe2b0", transparent: true, fog: false, depthWrite: false }),
    );
    this.sunDisc.layers.set(NOINK);
    this.root.add(this.sunDisc);

    this.moonDisc = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: crescentMoonTex(), color: "#f2f6ff", transparent: true, fog: false, depthWrite: false }),
    );
    this.moonDisc.layers.set(NOINK);
    this.root.add(this.moonDisc);

    this.halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: haloTex(), color: "#ffcf9e", transparent: true, opacity: 0.78, fog: false, depthWrite: false }),
    );
    this.halo.layers.set(NOINK);
    this.root.add(this.halo);

    // Painted drifting cel-shaded clouds
    for (let i = 0; i < 6; i++) {
      const t = ctex(`pc_cloud_${i}`, 600, 300, (g) => fxCloud(new Pen(g), i + 2));
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: t, color: "#ffe2be", transparent: true, opacity: 0.85, fog: false }),
      );
      sp.position.set(-46 + i * 19, 20 + (i % 3) * 5.5, -72 - (i % 2) * 26);
      sp.scale.set(22 + (i % 2) * 6, 11 + (i % 2) * 2.5, 1);
      sp.layers.set(NOINK);
      this.root.add(sp);
      this.clouds.push(sp);
    }

    // Boy 2D billboard card anchored firmly on mound crest
    this.boyCanvas = document.createElement("canvas");
    this.boyCanvas.width = 560;
    this.boyCanvas.height = 600;
    this.boyCtx = this.boyCanvas.getContext("2d")!;
    this.boyTex = new THREE.CanvasTexture(this.boyCanvas);
    this.boyTex.colorSpace = THREE.SRGBColorSpace;
    this.boyTex.anisotropy = 8;

    this.boyMat = new THREE.MeshBasicMaterial({
      map: this.boyTex,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
      fog: false,
    });
    const bGeo = new THREE.PlaneGeometry(1.52, 1.63);
    // Shift geometry so canvas bottom-center (~y=548/600) rests cleanly on mound surface
    bGeo.translate(0, 0.66, 0);
    this.boyMesh = new THREE.Mesh(bGeo, this.boyMat);
    this.boyMesh.layers.set(NOINK);
    this.boyMesh.renderOrder = 2;
    this.root.add(this.boyMesh);
  }

  update(id: number, frame: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const shot = SHOTS[id - 1];
    const mood = shot.light;
    const L = PEACE_LIGHTS[mood];
    const W = PEACE_LOOK[mood];

    // Camera pose
    const cs = camAt(id, frame);
    cam.position.set(...cs.pos);
    this.lookTarget.set(...cs.look);
    cam.fov = cs.fov;
    cam.updateProjectionMatrix();
    cam.lookAt(this.lookTarget);
    if (cs.roll) cam.rotateZ((cs.roll * Math.PI) / 180);

    // Sync two-tone shading uniforms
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

    // Sun / moon placement relative to camera forward
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const baseAz = Math.atan2(fwd.x, -fwd.z);
    const azRad = baseAz + (shot.sunAz * Math.PI) / 180;
    const elRad = (shot.sunEl * Math.PI) / 180;
    this.sunDir.set(Math.sin(azRad) * Math.cos(elRad), Math.sin(elRad), -Math.cos(azRad) * Math.cos(elRad)).normalize();

    this.sun.position.copy(this.sunDir).multiplyScalar(48);
    this.sun.target.position.set(0, 2.2, 0);
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;

    // Sky dome gradient
    const sc = W.sky.c;
    const se = W.sky.e;
    this.skyMat.uniforms.uS0.value.copy(untone(sc[0]));
    this.skyMat.uniforms.uS1.value.copy(untone(sc[1]));
    this.skyMat.uniforms.uS2.value.copy(untone(sc[2]));
    this.skyMat.uniforms.uS3.value.copy(untone(sc[3]));
    this.skyMat.uniforms.uS4.value.copy(untone(sc[4]));
    this.skyMat.uniforms.uE.value.set(se[1], se[2], se[3], se[4]);

    this.fog.color.set(L.fog);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;

    // Sky sun vs. crescent moon
    const celestialPos = this.sunDir.clone().multiplyScalar(280);
    this.halo.position.copy(celestialPos);
    if (mood === "starlight") {
      this.sunDisc.visible = false;
      this.moonDisc.visible = true;
      this.moonDisc.position.copy(celestialPos);
      this.moonDisc.scale.set(44, 44, 1);
      this.halo.scale.set(148, 148, 1);
      (this.halo.material as THREE.SpriteMaterial).color.set("#bfd8ff");
      (this.halo.material as THREE.SpriteMaterial).opacity = 0.68;
    } else {
      this.sunDisc.visible = true;
      this.moonDisc.visible = false;
      this.sunDisc.position.copy(celestialPos);
      const ds = mood === "golden" ? 42 : 34;
      this.sunDisc.scale.set(ds, ds, 1);
      (this.sunDisc.material as THREE.SpriteMaterial).color.set(L.sunDisc);
      this.halo.scale.set(mood === "golden" ? 168 : 138, mood === "golden" ? 168 : 138, 1);
      (this.halo.material as THREE.SpriteMaterial).color.set(mood === "golden" ? "#ffbe7d" : "#ffa68a");
      (this.halo.material as THREE.SpriteMaterial).opacity = mood === "golden" ? 0.85 : 0.68;
    }

    // Drift clouds gently across the sky
    this.clouds.forEach((cl, i) => {
      const m = cl.material as THREE.SpriteMaterial;
      m.color.set(W.cloud.lit);
      m.opacity = mood === "starlight" ? 0.34 : 0.82;
      cl.position.x = -52 + ((i * 21 + frame * (0.025 + i * 0.004)) % 108);
    });

    // Update animated mound grass, tree sway, lantern glow, birds, fireflies, stars
    updatePeaceMotion(this.refs, frame, mood);

    // Draw sitting boy on twos (15fps dual-cadence per STYLE_BLUEPRINT §1.4) while 3D world glides at 30fps!
    const animF = Math.floor(frame / 2) * 2;
    const view = id === 2 ? "profile" : "back34";
    const cacheKey = `${animF}|${view}|${mood}`;
    const tag = this.boyTex as unknown as { _key?: string };
    if (tag._key !== cacheKey) {
      const g = this.boyCtx;
      g.clearRect(0, 0, 560, 600);
      const rimCol = mood === "starlight" ? "#c2d9ff" : mood === "dusk" ? "#ffbfa6" : "#ffe0a3";
      drawSittingBoy(new Pen(g), view, animF, rimCol, mood);
      this.boyTex.needsUpdate = true;
      tag._key = cacheKey;
    }

    const bx = -0.15, bz = 0.25;
    this.boyMesh.position.set(bx, moundHeight(bx, bz) - 0.02, bz);
    // Keep boy card yaw-facing gently toward the lens
    this.boyMesh.lookAt(cam.position.x, this.boyMesh.position.y + 0.66, cam.position.z);

    return new THREE.Vector3(-0.15, 2.85, 0.20);
  }
}
