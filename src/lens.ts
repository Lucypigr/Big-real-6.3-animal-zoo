import {
  Constants,
  Effect,
  ImageProcessingConfiguration,
  PBRMaterial,
  PostProcess,
  Texture,
  type ArcRotateCamera,
  type Material,
} from "@babylonjs/core";

// Keep highlights on white feathers and scales below clipping. Do not
// change the exposure of the surrounding StandardMaterial landscape.
export function animalLight() {
  const film = new ImageProcessingConfiguration();
  film.toneMappingEnabled = true;
  film.toneMappingType =
    ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL;
  film.exposure = 1.13;
  return (materials: Material[]) => {
    for (const m of materials)
      if (m instanceof PBRMaterial) m.imageProcessingConfiguration = film;
  };
}

// Standard WebGL perspective, device depth in [0,1]. Blur only beyond
// the focus band. Reject in-focus taps to avoid bleeding a beak into the sky.
const fragment = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform highp sampler2D depthSampler;
uniform vec2 pixel;
uniform vec3 optics;
float distanceRatio(vec2 uv) {
 float z=texture2D(depthSampler,uv).r;
 return optics.x/(mix(optics.y,optics.x,z)*optics.z);
}
void main(){
 vec4 source=texture2D(textureSampler,vUV);
 float ratio=distanceRatio(vUV);
 float blur=smoothstep(1.15,2.55,ratio);
 if(blur<0.015){gl_FragColor=source;return;}
 vec2 dir=vec2(1.0,0.0);
 vec3 sum=source.rgb*source.rgb;
 float count=1.0;
 for(int i=0;i<16;i++){
  float r=sqrt((float(i)+0.5)/16.0);
  vec2 uv=vUV+dir*r*pixel*blur;
  float weight=smoothstep(1.12,1.38,distanceRatio(uv));
  vec3 col=texture2D(textureSampler,uv).rgb;
  sum+=weight*col*col;
  count+=weight;
  dir=mat2(-0.73737,0.67549,-0.67549,-0.73737)*dir;
 }
 gl_FragColor=vec4(sqrt(sum/count),source.a);
}`;

export function portraitLens(cam: ArcRotateCamera) {
  const engine = cam.getEngine();
  const supported = !engine.isWebGPU && engine.getCaps().depthTextureExtension;
  let pass: PostProcess | undefined,
    active = false;
  const stop = () => {
    pass?.dispose(cam);
    pass = undefined;
    active = false;
  };
  return {
    supported,
    get active() {
      return active;
    },
    get enabled() {
      return !!pass;
    },
    stop,
    toggle() {
      if (pass || !supported) {
        stop();
        return;
      }
      Effect.ShadersStore.eraLensFragmentShader = fragment;
      const p = new PostProcess(
        "portrait lens",
        "eraLens",
        ["pixel", "optics"],
        ["depthSampler"],
        1,
        null,
        Texture.BILINEAR_SAMPLINGMODE,
        engine,
      );
      p.onSizeChangedObservable.add(() => {
        const target = p.inputTexture;
        if (!target.depthStencilTexture)
          target.createDepthStencilTexture(
            0,
            false,
            true,
            1,
            Constants.TEXTUREFORMAT_DEPTH24_STENCIL8,
          );
      });
      p.onApply = (effect) => {
        effect._bindTexture("depthSampler", p.inputTexture.depthStencilTexture);
        const radius = Math.min(
          6,
          Math.max(2.5, Math.min(p.width, p.height) * 0.009),
        );
        effect.setFloat2("pixel", radius / p.width, radius / p.height);
        effect.setFloat3("optics", cam.minZ, cam.maxZ, cam.radius / cam.maxZ);
      };
      pass = p;
    },
    update() {
      if (pass && !active && pass.isReady()) {
        cam.attachPostProcess(pass);
        active = true;
      }
    },
  };
}

// Re-render once from the current pose, never scale up the screen bitmap.
// Keep existing high-resolution canvases intact. Cap the mobile export
// so the temporary depth and colour buffers stay bounded.
export function photoSize(width: number, height: number) {
  const scale = Math.max(1, 1600 / Math.max(width, height, 1));
  return [Math.round(width * scale), Math.round(height * scale)] as const;
}
export function photograph(cam: ArcRotateCamera) {
  const scene = cam.getScene(),
    engine = cam.getEngine(),
    canvas = engine.getRenderingCanvas()!;
  const width = canvas.width,
    height = canvas.height;
  const [w, h] = photoSize(width, height);
  const frame = () => {
    engine.beginFrame();
    try {
      scene.render(false, true);
    } finally {
      engine.endFrame();
    }
  };
  try {
    engine.setSize(w, h);
    frame();
    return canvas.toDataURL("image/jpeg", 0.96);
  } finally {
    if (engine.setSize(width, height)) frame();
  }
}
