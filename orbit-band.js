// Outer spring, upholstery, and two sliding swivel mounts for the Orbit earcups.
window.makeOrbitBand = function makeOrbitBand(root, kit) {
  const {mat, mesh} = kit;
  const halfWidth = 1.697;
  const rise = 2.11;
  const centerY = -.055;
  const tilt = .145;
  // The ellipse meets the straight adjusters tangentially at both ends.
  const limit = Math.atan(halfWidth / rise / Math.tan(tilt));

  function arch(angle) {
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const length = Math.hypot(rise * sin, halfWidth * cos);
    return {
      x: halfWidth * sin,
      y: centerY + rise * cos,
      nx: rise * sin / length,
      ny: halfWidth * cos / length,
      width: .192 + .152 * cos * cos
    };
  }

  // Rings sweep from the right cup to the left cup. Their radial and depth
  // dimensions vary independently, so the crown can widen and the foam taper.
  function loft(parent, material, rings, softness, sides = 24) {
    const positions = [];
    const indices = [];
    const uv = [];
    const rounded = value => Math.sign(value) * Math.pow(Math.abs(value), softness);
    rings.forEach((ring, i) => {
      for (let j = 0; j < sides; j++) {
        const angle = j * 2 * Math.PI / sides;
        const offset = ring.radius * rounded(Math.cos(angle));
        positions.push(
          ring.x + ring.nx * offset,
          ring.y + ring.ny * offset,
          ring.z + ring.width * rounded(Math.sin(angle))
        );
        uv.push(i / (rings.length - 1), j / sides);
        if (i > 0) {
          const a = i * sides + j;
          const b = i * sides + (j + 1) % sides;
          indices.push(a - sides, a, b, a - sides, b, b - sides);
        }
      }
    });
    const last = (rings.length - 1) * sides;
    for (let j = 1; j < sides - 1; j++) {
      indices.push(0, j, j + 1, last, last + j + 1, last + j);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    mesh(parent, geometry, material);
  }

  function strap(material, softness, extent, profile) {
    const rings = [];
    for (let i = 0; i <= 96; i++) {
      const angle = extent * (1 - 2 * i / 96);
      const section = arch(angle);
      const {offset, radius, width} = profile(section, angle);
      section.x += offset * section.nx;
      section.y += offset * section.ny;
      rings.push({...section, radius, width, z: 0});
    }
    loft(root, material, rings, softness, 32);
  }

  strap(mat.body, .53, limit, frame => ({
    offset: .029, radius: .056, width: frame.width
  }));
  strap(mat.rubber, .42, limit, frame => ({
    offset: -.025, radius: .011, width: frame.width - .018
  }));

  const padLimit = limit - .036;
  function cushion(frame, angle) {
    const taper = THREE.MathUtils.smoothstep(padLimit - Math.abs(angle), 0, .28);
    const radius = .008 + taper * (.047 + .026 * Math.cos(angle) ** 2);
    return {
      radius,
      offset: -.028 - radius,
      width: frame.width - .024 - .019 * (1 - taper)
    };
  }
  strap(mat.pad, .72, padLimit, cushion);

  // Short individual stitches along both soft edges, batched into one mesh.
  const thread = [];
  const stitchIndices = [];
  for (const edge of [-1, 1]) {
    for (let i = 0; i < 100; i++) {
      const start = thread.length / 3;
      for (let end = 0; end < 2; end++) {
        const angle = 1.235 - (i + end * .61) * .0248;
        const section = arch(angle);
        const foam = cushion(section, angle);
        for (let face = 0; face < 6; face++) {
          const t = face * Math.PI / 3;
          const offset = foam.offset + .0036 * Math.cos(t);
          thread.push(
            section.x + section.nx * offset,
            section.y + section.ny * offset,
            edge * foam.width + .0036 * Math.sin(t)
          );
          if (end === 1) {
            const a = start + face;
            const b = start + (face + 1) % 6;
            stitchIndices.push(a, a + 6, b + 6, a, b + 6, b);
          }
        }
      }
    }
  }
  const stitches = new THREE.BufferGeometry();
  stitches.setAttribute('position', new THREE.Float32BufferAttribute(thread, 3));
  stitches.setIndex(stitchIndices);
  stitches.computeVertexNormals();
  mesh(root, stitches, mat.seam);

  const mount = new THREE.Group();
  const end = arch(limit);
  const endX = (end.x - 1.41) * Math.cos(tilt) + (end.y + .83) * Math.sin(tilt);
  const endY = (end.y + .83) * Math.cos(tilt) - (end.x - 1.41) * Math.sin(tilt);
  // Straight rails use the same section convention in the cup's local frame.
  function rail(material, sections) {
    loft(mount, material, sections.map(([y, x, radius, width]) => ({
      x, y, z: 0, nx: 1, ny: 0, radius, width
    })), .5);
  }
  rail(mat.metal, [
    [.04, .394, .032, .127], [.095, .402, .034, .13],
    [.16, .404, .036, .122], [.24, .425, .038, .111],
    [.36, .43, .038, .109], [.75, .43, .038, .109],
    [.95, endX + .006, .038, .11]
  ]);
  // Travel scale and center mark on the exposed steel.
  const notch = new THREE.BoxGeometry(.0025, .006, .048);
  for (let i = 0; i < 7; i++) {
    const tick = mesh(mount, notch, i === 3 ? mat.accent : mat.dark, .468, .391 + .057 * i, 0);
    if (i === 3) tick.scale.z = 2.1;
  }
  rail(mat.rubber, [
    [.808, .43, .046, .125], [.819, .43, .055, .144], [.857, .43, .057, .144]
  ]);
  rail(mat.metal, [
    [.824, .43, .055, .143], [.837, .43, .064, .165],
    [.85, .43, .066, .169], [.927, .43, .067, .173]
  ]);
  rail(mat.polished, [
    [.86, .43, .067, .171], [.872, .43, .067, .172]
  ]);
  rail(mat.rubber, [
    [.918, .43, .068, .175], [.953, .43, .069, .177]
  ]);
  rail(mat.body, [
    [.935, .43, .066, .173], [.945, .43, .073, .18],
    [.978, .43, .076, .188], [endY - .02, endX + .01, .08, end.width + .003],
    [endY, endX + .01, .08, end.width + .003]
  ]);
  rail(mat.seam, [
    [endY, endX + .01, .08, end.width + .002],
    [endY + .007, endX + .01, .078, end.width + .001]
  ]);

  // A machined concentric swivel, with a bright chamfer and recessed face.
  function swivel(material, profile) {
    const points = profile.map(([x, r]) => new THREE.Vector2(r, x));
    const geometry = new THREE.LatheGeometry(points, 72);
    geometry.rotateZ(-Math.PI / 2);
    mesh(mount, geometry, material);
  }
  swivel(mat.rubber, [[.315, 0], [.315, .158], [.332, .172], [.354, .172], [.357, .157]]);
  swivel(mat.metal, [
    [.342, 0], [.342, .155], [.353, .165], [.428, .165],
    [.438, .163], [.444, .157], [.444, .13], [.439, .126]
  ]);
  swivel(mat.polished, [[.438, .164], [.445, .157], [.445, .151]]);
  swivel(mat.dark, [[.439, .143], [.445, .143], [.445, .132], [.439, .131]]);
  swivel(mat.metal, [[.435, .133], [.443, .133], [.451, .127], [.453, .117], [.453, 0]]);
  for (const side of [-1, 1]) {
    const group = side === 1 ? mount : mount.clone();
    group.position.set(side * 1.41, -.83, 0);
    group.rotation.z = side * tilt;
    group.scale.x = side;
    root.add(group);
  }
};
