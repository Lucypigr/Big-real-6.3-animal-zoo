import {
  MaterialPluginBase,
  ShaderLanguage,
  type StandardMaterial,
  type UniformBuffer,
} from "@babylonjs/core";

// Pigment only. Reuse the terrain texture, slope, detail normal and ambient
// shadow, without adding a transparent surface over the construction grid.
export class Snowpack extends MaterialPluginBase {
  depth = 0;
  constructor(material: StandardMaterial, private readonly crown = false) {
    super(material, "Snowpack", 130, {}, true, true);
  }
  override isCompatible() {
    return true;
  }
  override getUniforms() {
    return { ubo: [{ name: "snowDepth", size: 1, type: "float" }] };
  }
  override bindForSubMesh(buffer: UniformBuffer) {
    buffer.updateFloat("snowDepth", this.depth);
  }
  override getCustomCode(stage: string, language?: ShaderLanguage) {
    if (stage !== "fragment") return null;
    const gpu = language === ShaderLanguage.WGSL;
    const depth = gpu ? "uniforms.snowDepth" : "snowDepth";
    const point = gpu ? "fragmentInputs.vPositionW" : "vPositionW";
    const scalar = gpu ? "let" : "float",
      rgb = gpu ? "vec3f" : "vec3",
      rgba = gpu ? "vec4f" : "vec4";
    const vec2 = gpu ? "vec2f" : "vec2";
    const pair = gpu ? "let" : vec2;
    const quad = gpu ? "let" : rgba;
    // The two sides of a painted bough share one normal plane. Keep dark
    // twigs visible and collect snow on lit leaf tips even on upright cards.
    const exposure = this.crown
      ? "(0.48+0.42*abs(normalW.y))*smoothstep(0.10,0.43,grain+0.06)"
      : "smoothstep(0.30,0.87,normalW.y)";
    return {
      CUSTOM_FRAGMENT_UPDATE_DIFFUSE: `
      if (${depth} > 0.0) {
        ${scalar} grain = dot(baseColor.rgb,${rgb}(0.25,0.55,0.20));
        ${pair} uvSnow = ${point}.xz * 0.39 + ${point}.zx * ${vec2}(0.13,-0.13);
        ${pair} localSnow = fract(uvSnow);
        ${pair} blendSnow = localSnow*localSnow*(${vec2}(3.0)-2.0*localSnow);
        ${scalar} cellSnow = dot(floor(uvSnow),${vec2}(0.1031,0.2973));
        ${quad} seedSnow = fract(${rgba}(cellSnow)+${rgba}(0.0,0.1031,0.2973,0.4004));
        ${quad} noiseSnow = fract(seedSnow*(seedSnow+${rgba}(31.7))*seedSnow);
        ${pair} rowSnow = mix(noiseSnow.xz,noiseSnow.yw,blendSnow.x);
        ${scalar} drift = 0.46*(mix(rowSnow.x,rowSnow.y,blendSnow.y)-0.5);
        ${scalar} frost = smoothstep(0.06,0.55,${depth}+drift+0.65*(grain-0.43))
          *smoothstep(0.0,0.18,${depth})*${exposure};
        baseColor = ${rgba}(mix(baseColor.rgb,${rgb}(0.79,0.88,0.97)*(0.76+0.51*grain),frost),baseColor.a);
        diffuseColor = mix(diffuseColor,${rgb}(1.0),frost);
      }`,
    };
  }
}
