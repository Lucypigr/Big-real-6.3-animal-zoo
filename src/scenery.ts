import type { AbstractMesh, Scene } from "@babylonjs/core";

// On software WebGL2 a fixed overview spends most of its time drawing the
// same canopy. Reuse both color AND depth so actors still pass behind trees.
// Hardware MSAA and live shadow passes keep the normal rendering path.
export function staticScenery(scene: Scene, gl: WebGL2RenderingContext) {
  const engine = scene.getEngine();
  const stats = { captures: 0, reuses: 0, disabled: false };
  const hidden: AbstractMesh[] = [];
  let fb: WebGLFramebuffer | null = null,
    color: WebGLRenderbuffer | null = null,
    depth: WebGLRenderbuffer | null = null;
  let w = 0,
    h = 0,
    valid = false,
    warm = 0,
    last = "";
  function dispose() {
    gl.deleteFramebuffer(fb);
    gl.deleteRenderbuffer(color);
    gl.deleteRenderbuffer(depth);
    fb = color = depth = null;
    valid = false;
    warm = 0;
  }
  function allocate() {
    dispose();
    w = gl.drawingBufferWidth;
    h = gl.drawingBufferHeight;
    fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const attach = (format: number, point: number) => {
      const rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, format, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, point, gl.RENDERBUFFER, rb);
      return rb;
    };
    color = attach(gl.RGBA8, gl.COLOR_ATTACHMENT0);
    depth = attach(gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL_ATTACHMENT);
    stats.disabled =
      !fb ||
      gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindRenderbuffer(gl.RENDERBUFFER, null);
  }
  function copy(target: number) {
    gl.bindFramebuffer(target, fb);
    gl.blitFramebuffer(
      0,
      0,
      w,
      h,
      0,
      0,
      w,
      h,
      gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT,
      gl.NEAREST,
    );
    gl.bindFramebuffer(target, null);
    if (gl.getError() !== gl.NO_ERROR) {
      stats.disabled = true;
      dispose();
      console.warn("Scenery buffer unavailable, falling back to full render.");
      return false;
    }
    return true;
  }
  const invalidate = () => {
    valid = false;
    warm = 0;
  };
  engine.onContextRestoredObservable.add(() => {
    fb = color = depth = null;
    invalidate();
  });
  scene.onDisposeObservable.add(dispose);
  scene.onBeforeCameraRenderObservable.add(() => {
    if (
      scene.shadowsEnabled ||
      stats.disabled ||
      scene.activeCamera?._postProcesses.some(Boolean)
    ) {
      invalidate();
      return;
    }
    if (!fb || w !== gl.drawingBufferWidth || h !== gl.drawingBufferHeight)
      allocate();
    if (stats.disabled) return;
    const key = scene.getTransformMatrix().m.join(",");
    if (key !== last) {
      invalidate();
      last = key;
    }
    if (!valid) {
      warm++;
      return;
    }
    if (!copy(gl.READ_FRAMEBUFFER)) return;
    stats.reuses++;
    for (const m of scene.meshes)
      if (m.renderingGroupId === 0 && m.isVisible) {
        m.isVisible = false;
        hidden.push(m);
      }
  });
  scene.onAfterRenderingGroupObservable.add((info) => {
    if (
      info.renderingGroupId !== 0 ||
      scene.shadowsEnabled ||
      stats.disabled ||
      warm < 3 ||
      valid ||
      !fb
    )
      return;
    if (!scene.meshes.every((m) => m.renderingGroupId !== 0 || m.isReady(true)))
      return;
    valid = copy(gl.DRAW_FRAMEBUFFER);
    if (valid) stats.captures++;
  });
  scene.onAfterCameraRenderObservable.add(() => {
    for (const m of hidden) m.isVisible = true;
    hidden.length = 0;
  });
  return { stats, invalidate };
}

export function softwareWebGL() {
  const probe = document.createElement("canvas");
  const gl = probe.getContext("webgl2");
  if (!gl) return false;
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "";
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return /SwiftShader|llvmpipe|softpipe/i.test(renderer);
}
