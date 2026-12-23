// DreamWorld: drives the minimalist mirror-lake scene, sky dome gradient, wispy clouds,
// celestial glows, per-beat mood shifts, and pier-sitting figure cached on twos (15fps).
import * as THREE from "three";
import { NOINK } from "../bridge/ink";
import { TONE, CHAR, untone } from "../bridge/shade";
import { ctex } from "../bridge/paint";
import { fxCloud, Pen } from "../bridge/toon";
import { SHOTS, camAt } from "./story";
import { DREAM_LIGHTS, DREAM_LOOK } from "./moods";
import { buildDreamScene, updateDreamMotion, DreamRefs } from "./props";
import { drawPierFigure } from "./cast";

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

const horizonGlowTex = () =>
  ctex("dr_horGlow", 256, 256, (g) => {
    const im = g.createImageData(256, 256);
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const u = Math.hypot(x - 127.5, y - 127.5) / 128;
        const a = 0.48 * Math.exp(-((u / 0.42) ** 2)) * (1 - Math.min(1, Math.max(0, (u - 0.78) / 0.22)));
        const i = (y * 256 + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = Math.round(255 * Math.min(1, a));
      }
    g.putImageData(im, 0, 0);
  });

export class DreamWorld {
  root = new THREE.Group();
  private refs: DreamRefs;
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial;
  private sky: THREE.Mesh;
  private fog = new THREE.Fog("#c99eab", 18, 185);
  private horHalo: THREE.Sprite;
  private clouds: THREE.Sprite[] = [];

  private figCanvas: HTMLCanvasElement;
  private figCtx: CanvasRenderingContext2D;
  private figTex: THREE.CanvasTexture;
  private figMesh: THREE.Mesh;

  private sunDir = new THREE.Vector3();
  private lookTarget = new THREE.Vector3();

  constructor() {
    this.refs = buildDreamScene(this.root);

    this.hemi = new THREE.HemisphereLight("#9e98c4", "#4a4361", 0.62);
    this.root.add(this.hemi);

    this.sun = new THREE.DirectionalLight("#ffccd0", 1.9);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 2;
    this.sun.shadow.camera.far = 90;
    const S = 18;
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
        uE: { value: new THREE.Vector4(5, 13, 26, 48) },
      },
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(420, 26, 18), this.skyMat);
    this.sky.layers.set(NOINK);
    this.root.add(this.sky);

    this.horHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: horizonGlowTex(),
        color: "#ffd9cc",
        transparent: true,
        opacity: 0.65,
        fog: false,
        depthWrite: false,
      }),
    );
    this.horHalo.layers.set(NOINK);
    this.root.add(this.horHalo);

    // Sparse, quiet drifting horizon clouds (minimalist — open sky dominates!)
    for (let i = 0; i < 4; i++) {
      const t = ctex(`dr_cloud_${i}`, 600, 300, (g) => fxCloud(new Pen(g), i + 5));
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: t, color: "#ffdad2", transparent: true, opacity: 0.56, fog: false }),
      );
      sp.position.set(-42 + i * 28, 17 + (i % 2) * 8, -95 - (i % 2) * 28);
      sp.scale.set(28, 10, 1);
      sp.layers.set(NOINK);
      this.root.add(sp);
      this.clouds.push(sp);
    }

    // Minimalist sitting figure at the end of the pier (drawn cleanly on twos)
    this.figCanvas = document.createElement("canvas");
    this.figCanvas.width = 560;
    this.figCanvas.height = 600;
    this.figCtx = this.figCanvas.getContext("2d")!;
    this.figTex = new THREE.CanvasTexture(this.figCanvas);
    this.figTex.colorSpace = THREE.SRGBColorSpace;
    this.figTex.anisotropy = 8;

    const figMat = new THREE.MeshBasicMaterial({
      map: this.figTex,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
      fog: false,
    });
    const fGeo = new THREE.PlaneGeometry(1.18, 1.26);
    fGeo.translate(0, 0.40, 0);
    this.figMesh = new THREE.Mesh(fGeo, figMat);
    this.figMesh.layers.set(NOINK);
    this.figMesh.renderOrder = 3;
    this.root.add(this.figMesh);
  }

  update(id: number, frame: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const shot = SHOTS[id - 1];
    const mood = shot.light;
    const L = DREAM_LIGHTS[mood];
    const W = DREAM_LOOK[mood];

    const cs = camAt(id, frame);
    cam.position.set(...cs.pos);
    this.lookTarget.set(...cs.look);
    cam.fov = cs.fov;
    cam.updateProjectionMatrix();
    cam.lookAt(this.lookTarget);
    if (cs.roll) cam.rotateZ((cs.roll * Math.PI) / 180);

    // Sync cel shading uniforms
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

    // Soft camera-relative lighting
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const baseAz = Math.atan2(fwd.x, -fwd.z);
    const azRad = baseAz + (shot.sunAz * Math.PI) / 180;
    const elRad = (shot.sunEl * Math.PI) / 180;
    this.sunDir.set(Math.sin(azRad) * Math.cos(elRad), Math.sin(elRad), -Math.cos(azRad) * Math.cos(elRad)).normalize();

    this.sun.position.copy(this.sunDir).multiplyScalar(42);
    this.sun.target.position.set(0, 0.56, 0);
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;

    // Sky dome colors
    this.skyMat.uniforms.uS0.value.copy(untone(W.sky.c[0]));
    this.skyMat.uniforms.uS1.value.copy(untone(W.sky.c[1]));
    this.skyMat.uniforms.uS2.value.copy(untone(W.sky.c[2]));
    this.skyMat.uniforms.uS3.value.copy(untone(W.sky.c[3]));
    this.skyMat.uniforms.uS4.value.copy(untone(W.sky.c[4]));
    this.skyMat.uniforms.uE.value.set(W.sky.e[1], W.sky.e[2], W.sky.e[3], W.sky.e[4]);

    // Mirror water colors
    this.refs.waterMat.uniforms.uNear.value.set(W.water.near);
    this.refs.waterMat.uniforms.uMid.value.set(W.water.mid);
    this.refs.waterMat.uniforms.uFar.value.set(W.water.far);
    this.refs.waterMat.uniforms.uGlint.value.set(W.water.glint);

    this.fog.color.set(L.fog);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;

    // Horizon glow disc softly cradling the distant lake edge
    this.horHalo.position.set(0, mood === "home" ? 10 : 6, -240);
    this.horHalo.scale.set(220, 120, 1);
    const hm = this.horHalo.material as THREE.SpriteMaterial;
    hm.color.set(mood === "midnight" ? "#3b568f" : mood === "home" ? "#ffe0c2" : "#ffccc4");
    hm.opacity = mood === "midnight" ? 0.25 : mood === "home" ? 0.62 : 0.50;

    // Soft drifting clouds
    this.clouds.forEach((cl, i) => {
      const m = cl.material as THREE.SpriteMaterial;
      m.color.set(W.cloud.lit);
      m.opacity = mood === "midnight" ? 0.24 : 0.52;
      cl.position.x = -52 + ((i * 30 + frame * (0.018 + i * 0.003)) % 108);
    });

    updateDreamMotion(this.refs, frame, mood);

    // Figure cached on twos (15fps) for authentic dual-cadence craft
    const animF = Math.floor(frame / 2) * 2;
    const key = `${animF}|${mood}`;
    const tag = this.figTex as unknown as { _key?: string };
    if (tag._key !== key) {
      this.figCtx.clearRect(0, 0, 560, 600);
      drawPierFigure(new Pen(this.figCtx), animF, mood);
      this.figTex.needsUpdate = true;
      tag._key = key;
    }
    this.figMesh.position.set(-0.10, 0.56, 0.14);
    this.figMesh.lookAt(cam.position.x, 0.98, cam.position.z);
  }
}
