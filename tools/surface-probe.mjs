// Install only on the Playwright test page. Read world-space triangles
// after coastal displacement, independently of the game's water formulas.
export function installSurfaceProbe() {
  window.surfaceProbe = (v, V, name) => {
    const surface = v.scene.meshes.find((m) => m.name === name);
    const pts = surface.getVerticesData("position"),
      tri = surface.getIndices(),
      world = surface.computeWorldMatrix(true);
    const vertices = Array.from({ length: pts.length / 3 }, (_, i) =>
      V.TransformCoordinates(V.FromArray(pts, i * 3), world),
    );
    const bins = new Map();
    for (let i = 0; i < tri.length; i += 3) {
      const a = vertices[tri[i]],
        b = vertices[tri[i + 1]],
        c = vertices[tri[i + 2]];
      const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      if (Math.abs(d) > 1e-8) {
        const face = {
          a,
          b,
          c,
          d,
          x0: Math.min(a.x, b.x, c.x),
          x1: Math.max(a.x, b.x, c.x),
          z0: Math.min(a.z, b.z, c.z),
          z1: Math.max(a.z, b.z, c.z),
        };
        // A triangle crossing a metre boundary belongs to both bins.
        // Keep source order so ties at shared edges resolve identically.
        for (let x = Math.floor(face.x0); x <= Math.floor(face.x1); x++) {
          for (let z = Math.floor(face.z0); z <= Math.floor(face.z1); z++) {
            const key = x + "," + z;
            if (!bins.has(key)) bins.set(key, []);
            bins.get(key).push(face);
          }
        }
      }
    }
    return (p) => {
      const faces = bins.get(Math.floor(p.x) + "," + Math.floor(p.z));
      if (!faces) return -Infinity;
      for (const f of faces) {
        if (p.x < f.x0 || p.x > f.x1 || p.z < f.z0 || p.z > f.z1) continue;
        const { a, b, c, d } = f;
        const u = ((b.z - c.z) * (p.x - c.x) + (c.x - b.x) * (p.z - c.z)) / d;
        const t = ((c.z - a.z) * (p.x - c.x) + (a.x - c.x) * (p.z - c.z)) / d;
        if (u >= -1e-7 && t >= -1e-7 && u + t <= 1.0000001)
          return u * a.y + t * b.y + (1 - u - t) * c.y;
      }
      return -Infinity;
    };
  };
}
