// Axial section of Orbit's transducer. The diaphragm faces the ear (-X).
window.makeOrbitDriver = function makeOrbitDriver(parent, kit) {
  const tau = 2 * Math.PI;
  const steel = kit.mat.metal;
  const graphite = kit.mat.dark;
  const black = kit.mat.black;
  const copper = new THREE.MeshStandardMaterial({
    color: 0xe98142, metalness: .68, roughness: .31
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xf3bd62, metalness: .63, roughness: .26
  });
  const titanium = new THREE.MeshStandardMaterial({
    color: 0xaaaeb8, metalness: .48, roughness: .36
  });

  // Profiles run from the ear-facing edge up the outside and down the bore.
  function turn(material, profile, segments = 96) {
    const points = profile.map(([radius, x]) => new THREE.Vector2(radius, x));
    const geometry = new THREE.LatheGeometry(points, segments);
    geometry.rotateZ(-Math.PI / 2);
    kit.mesh(parent, geometry, material);
  }

  // Group small static pieces of the same kind into one draw call.
  function repeat(geometry, material, count, position) {
    const copies = new THREE.InstancedMesh(geometry, material, count);
    const part = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      position(part, i);
      part.updateMatrix();
      copies.setMatrixAt(i, part.matrix);
    }
    parent.add(copies);
  }

  // A thin formed membrane with swept ribs, flattened at both bonding edges.
  const dome = new THREE.LatheGeometry([
    [0, -.081], [.045, -.080], [.093, -.074], [.13, -.063], [.161, -.044],
    [.17, -.038], [.181, -.039], [.21, -.042], [.25, -.047], [.31, -.051],
    [.35, -.049], [.38, -.043], [.402, -.039]
  ].map(p => new THREE.Vector2(...p)), 192);
  const vertices = dome.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const radius = Math.hypot(vertices.getX(i), vertices.getZ(i));
    const t = (radius - .17) / .232;
    if (t <= 0 || t >= 1) continue;
    const angle = Math.atan2(vertices.getX(i), vertices.getZ(i));
    const relief = Math.sin(Math.PI * t) * (1 + Math.cos(24 * (angle - t * .24)));
    vertices.setY(i, vertices.getY(i) - .0064 * relief);
  }
  dome.computeVertexNormals();
  dome.rotateZ(-Math.PI / 2);
  kit.mesh(parent, dome, titanium);
  turn(kit.mat.rubber, [
    [.39, -.041], [.405, -.047], [.417, -.062], [.431, -.065],
    [.443, -.052], [.447, -.033], [.447, .01], [.39, .01]
  ]);
  turn(brass, [[.167, -.041], [.172, -.043], [.178, -.041], [.179, -.038]]);
  turn(graphite, [
    [.441, -.047], [.45, -.047], [.463, -.033], [.518, -.033],
    [.529, -.048], [.548, -.048], [.553, -.043], [.553, .039],
    [.548, .044], [.427, .044], [.424, .039], [.424, -.014], [.441, -.047]
  ]);
  turn(steel, [[.511, -.036], [.516, -.042], [.525, -.046], [.529, -.044]]);
  turn(steel, [
    [.611, -.038], [.615, -.046], [.624, -.047], [.628, -.043], [.645, -.043],
    [.655, -.034], [.655, .034], [.645, .043], [.616, .043], [.611, .038],
    [.611, -.038]
  ]);
  turn(graphite, [[.654, -.02], [.658, -.016], [.658, .016], [.654, .02]]);
  turn(copper, [[.657, -.005], [.659, -.004], [.659, .004], [.657, .005]]);

  // Open radial vents, separated by wide mounting lugs and thin bridges.
  const stations = 6;
  const step = tau / stations;
  const placeAround = (part, angle, radius, x = 0) => {
    part.position.set(x, radius * Math.cos(angle), radius * Math.sin(angle));
    part.rotation.x = angle;
  };
  repeat(new THREE.BoxGeometry(.082, .088, .112), graphite, stations,
    (part, i) => placeAround(part, i * step, .58));
  repeat(new THREE.BoxGeometry(.067, .076, .023), steel, stations * 3,
    (part, i) => placeAround(part, (Math.floor(i / 3) + .28 + .22 * (i % 3)) * step, .58));

  const socket = new THREE.CylinderGeometry(.043, .043, .092, 20);
  socket.rotateZ(Math.PI / 2);
  repeat(socket, black, stations, (part, i) => placeAround(part, i * step, .58));
  const bolt = new THREE.CylinderGeometry(.029, .029, .099, 16);
  bolt.rotateZ(Math.PI / 2);
  repeat(bolt, steel, stations, (part, i) => placeAround(part, i * step, .58));
  const driverBit = new THREE.CylinderGeometry(.015, .015, .101, 6);
  driverBit.rotateZ(Math.PI / 2);
  repeat(driverBit, black, stations, (part, i) => placeAround(part, i * step, .58));

  // Closely spaced turns catch light along the exposed copper wire.
  function winding(radius, x, pitch, count, direction) {
    const profile = [];
    for (let i = 0; i < count; i++) {
      const start = radius + pitch * i;
      profile.push(
        [start, x], [start + pitch * .14, x + direction * pitch * .36],
        [start + pitch * .5, x + direction * pitch * .49],
        [start + pitch * .86, x + direction * pitch * .36]
      );
    }
    profile.push([radius + count * pitch, x]);
    if (direction > 0) profile.reverse();
    turn(copper, profile, 72);
  }
  winding(.458, -.035, .009, 6, -1);
  winding(.269, .017, .013, 12, 1);
  turn(black, [[.259, .014], [.437, .014], [.437, .016], [.259, .016], [.259, .014]]);
  turn(graphite, [
    [.255, -.005], [.268, .001], [.268, .05], [.257, .065],
    [.237, .069], [.223, .065], [.221, .059], [0, .059]
  ]);
  turn(steel, [
    [.223, .062], [.222, .068], [.215, .073], [.194, .073],
    [.184, .067], [.183, .061], [.079, .061], [.069, .067],
    [.052, .067], [.048, .058]
  ]);
  turn(black, [[.052, .06], [0, .06]], 48);
  const port = new THREE.CylinderGeometry(.014, .014, .003, 12);
  port.rotateZ(Math.PI / 2);
  repeat(port, black, 18, (part, i) => placeAround(part, i * tau / 18, .137, .062));
  repeat(new THREE.BoxGeometry(.019, .19, .053), graphite, stations,
    (part, i) => placeAround(part, i * step, .342, .036));
  repeat(new THREE.BoxGeometry(.004, .158, .012), steel, stations,
    (part, i) => placeAround(part, i * step, .342, .046));

  const via = new THREE.CylinderGeometry(.009, .009, .003, 8);
  via.rotateZ(Math.PI / 2);
  repeat(via, brass, stations * 2, (part, i) => {
    const offset = i % 2 ? .065 : -.065;
    placeAround(part, Math.floor(i / 2) * step + offset, .509, .045);
  });

  // Terminal block with two plated pads, solder beads and enamel leads.
  kit.round(parent, .02, .087, .209, .007, black, .053, -.478, 0);
  for (const sign of [-1, 1]) {
    const z = sign * .055;
    kit.round(parent, .008, .053, .066, .003, brass, .066, -.478, z);
    kit.mesh(parent, new THREE.SphereGeometry(.014, 12, 8), steel, .067, -.46, z);
    kit.tube(parent, [
      new THREE.Vector3(.07, -.46, z), new THREE.Vector3(.069, -.419, z),
      new THREE.Vector3(.051, -.395, z * 1.3), new THREE.Vector3(.021, -.38, z * 1.7)
    ], .004, copper, 12, 6);
  }
};
