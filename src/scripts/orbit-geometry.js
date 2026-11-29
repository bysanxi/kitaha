import {
  BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry,
  Float32BufferAttribute, Group, LineBasicMaterial, LineSegments, Mesh,
  EquirectangularReflectionMapping, MeshBasicMaterial, MeshPhysicalMaterial, SRGBColorSpace, RepeatWrapping,
} from 'three';

const fullTurn = Math.PI * 2;

// A pair of broad studio lights gives rotating facets something to reflect.
export function createStoneEnvironment() {
  const surface = document.createElement('canvas');
  surface.width = 256;
  surface.height = 128;
  const ctx = surface.getContext('2d');
  ctx.fillStyle = '#202943';
  ctx.fillRect(0, 0, surface.width, surface.height);
  for (const [x, y, width, height, color] of [
    [45, 24, 60, 19, '#f2f6ff'],
    [176, 44, 17, 51, '#a4c0ff'],
  ]) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
  const texture = new CanvasTexture(surface);
  texture.colorSpace = SRGBColorSpace;
  texture.mapping = EquirectangularReflectionMapping;
  return texture;
}
const zodiacSigns = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];

export function createDial() {
  const dial = new Group();
  const radius = 1.94;
  const thickness = 0.105;
  const edgeWash = new MeshBasicMaterial({
    color: '#91959b', transparent: true, opacity: 0.14, depthWrite: false,
  });
  const body = new Mesh(new CylinderGeometry(radius, radius, thickness, 128, 1, true), edgeWash);
  body.rotation.x = Math.PI / 2;
  body.position.z = -thickness / 2;
  dial.add(body);

  const texture = drawChart();
  const face = new Mesh(new CircleGeometry(radius, 128), new MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false,
  }));
  face.position.z = 0.003;
  dial.add(face);

  const edgeStrokes = [];
  for (let tick = 0; tick < 120; tick += 1) {
    const angle = fullTurn * tick / 120;
    const lean = angle + 0.009 + 0.004 * Math.sin(tick);
    edgeStrokes.push(radius * Math.cos(angle), radius * Math.sin(angle), -thickness,
      radius * Math.cos(lean), radius * Math.sin(lean), -0.008);
  }
  const edge = new BufferGeometry();
  edge.setAttribute('position', new Float32BufferAttribute(edgeStrokes, 3));
  dial.add(new LineSegments(edge, new LineBasicMaterial({
    color: '#858a91', transparent: true, opacity: 0.37, depthWrite: false,
  })));
  return dial;
}

// Fixed pencil marks rotate with the chart without flickering between frames.
function drawChart() {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 1024;
  const ctx = surface.getContext('2d');
  ctx.translate(512, 512);
  let seed = 173;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const ground = ctx.createLinearGradient(-480, 380, 455, -420);
  ground.addColorStop(0, 'rgba(146,151,157,0.13)');
  ground.addColorStop(0.58, 'rgba(211,215,219,0.06)');
  ground.addColorStop(1, 'rgba(240,242,244,0.10)');
  ctx.fillStyle = ground;
  ctx.fillRect(-512, -512, 1024, 1024);

  const graphite = ctx.createLinearGradient(-444, 200, 465, -270);
  graphite.addColorStop(0, '#5d6066');
  graphite.addColorStop(0.46, '#82868b');
  graphite.addColorStop(1, '#c3c7cc');
  ctx.strokeStyle = graphite;
  ctx.fillStyle = graphite;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  function ring(radius, weight) {
    ctx.save();
    for (let pass = 0; pass < 2; pass += 1) {
      const offset = pass * 2.4;
      const phase = random() * fullTurn;
      const arcs = Math.max(6, Math.round(radius / 20));
      for (let arc = 0; arc < arcs; arc += 1) {
        ctx.lineWidth = weight * (pass ? 0.55 : 0.85 + random() * 0.4);
        ctx.globalAlpha = pass ? 0.34 : 0.62 + random() * 0.36;
        ctx.beginPath();
        const gap = random() * 0.07;
        for (let step = 0; step <= 12; step += 1) {
          const angle = fullTurn * (arc + gap + (1 - gap) * step / 12) / arcs;
          const drift = Math.sin(angle * 3 + phase) + 0.8 * Math.sin(angle * 9 - phase);
          const r = radius + offset + drift + 0.5 * (random() - 0.5);
          const x = r * Math.cos(angle);
          const y = r * Math.sin(angle);
          if (step === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function radialStroke(angle, inner, outer) {
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const mid = (inner + outer) / 2;
    const lean = (random() - 0.5) * 3;
    const end = outer - random() * 2.8;
    ctx.moveTo(inner * x - lean * y, inner * y + lean * x);
    ctx.quadraticCurveTo(mid * x + lean * y, mid * y - lean * x, end * x, end * y);
  }

  // Broken diagonal strokes build soft shadows along the inside of the rim.
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 496, 0, fullTurn);
  ctx.clip();
  for (let mark = 0; mark < 2600; mark += 1) {
    const angle = random() * fullTurn;
    const r = mark % 4 ? 455 + 48 * random() : 324 * Math.sqrt(random());
    const x = r * Math.cos(angle);
    const y = r * Math.sin(angle);
    const length = 3 + 14 * random();
    ctx.globalAlpha = 0.08 + 0.18 * random();
    ctx.lineWidth = 0.8 + random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y - length * (0.45 + 0.3 * random()));
    ctx.stroke();
  }
  ctx.restore();

  for (const [radius, weight] of [
    [497, 5], [488, 2], [461, 3], [451, 1.5], [389, 3], [382, 1.5],
    [333, 2.5], [322, 1.5], [217, 3], [208, 1.6], [201, 2], [97, 2], [89, 4], [81, 1.5],
  ]) ring(radius, weight);

  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let tick = 0; tick < 180; tick += 1) {
    radialStroke(tick * fullTurn / 180, tick % 5 === 0 ? 465 : 477, 488);
  }
  ctx.stroke();

  const romanHouses = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  zodiacSigns.forEach((sign, index) => {
    const sector = fullTurn / zodiacSigns.length;
    const boundary = index * sector - Math.PI / 2;
    const middle = boundary + sector / 2;
    ctx.lineWidth = 2;
    ctx.beginPath();
    radialStroke(boundary, 332, 461);
    ctx.stroke();

    ctx.save();
    ctx.rotate(middle + Math.PI / 2);
    ctx.font = '40px "Segoe UI Symbol", "DejaVu Sans", sans-serif';
    ctx.fillText(sign + '\uFE0E', 0, -420);
    ctx.font = '24px Georgia, serif';
    ctx.fillText(romanHouses[index], 0, -358);

    const stars = [
      [-52, -265 + 20 * Math.sin(index)], [-25, -277 - 25 * Math.cos(index * 1.7)],
      [2, -256 + 22 * Math.sin(index * 2.3)], [29, -277 + 25 * Math.cos(index)],
      [55, -267 - 22 * Math.sin(index * 1.4)],
    ];
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    stars.forEach(([x, y], n) => {
      if (n === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    for (const [x, y] of stars) {
      ctx.beginPath();
      ctx.arc(x, y, 3.7, 0, fullTurn);
      ctx.fill();
    }
    for (let dot = 0; dot < 9; dot += 1) {
      const phase = 3.17 * index + 6.73 * dot;
      ctx.beginPath();
      ctx.arc(50 * Math.sin(phase), -269 + 45 * Math.cos(phase * 1.61), 1.8, 0, fullTurn);
      ctx.fill();
    }
    ctx.restore();
  });

  // Alternate long and short rays around the central seal.
  ctx.beginPath();
  ctx.lineWidth = 2.2;
  for (let ray = 0; ray < 100; ray += 1) {
    const angle = ray * fullTurn / 100;
    radialStroke(angle, 101, ray % 2 === 0 ? 197 : 173);
  }
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let petal = 0; petal < 8; petal += 1) {
    ctx.save();
    ctx.rotate(petal * fullTurn / 8);
    ctx.moveTo(0, -22);
    ctx.bezierCurveTo(-19, -36, -8, -53, 0, -72);
    ctx.bezierCurveTo(12, -49, 18, -36, 0, -22);
    ctx.restore();
  }
  ctx.stroke();
  ring(23, 3);
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, fullTurn);
  ctx.fill();

  const texture = new CanvasTexture(surface);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createStoneShape(index) {
  const sides = 7;
  const phase = index * 2.41;
  const positions = [];
  const uvs = [];
  const colors = [];
  const color = new Color();
  // Three bands form the two clipped ends and the long, uninterrupted prism faces.
  const rings = [[-1, 0.34], [-0.65, 0.96], [0.55, 1], [0.99, 0.45]].map(([y, radius]) =>
    Array.from({ length: sides }, (_, side) => {
      const angle = fullTurn * side / sides + 0.22 + 0.08 * Math.sin(phase + side);
      return [
        0.78 * radius * Math.cos(angle) + 0.065 * y,
        y + 0.075 * Math.sin(angle + phase),
        0.59 * radius * Math.sin(angle),
      ];
    })
  );
  function triangle(a, b, c, uv) {
    positions.push(...a, ...b, ...c);
    uvs.push(...uv);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  const v = [0, 0.18, 0.78, 1];
  for (let side = 0; side < sides; side++) {
    const next = (side + 1) % sides;
    const left = side / sides;
    const right = (side + 1) / sides;
    for (let band = 0; band < rings.length - 1; band++) {
      const low = rings[band], high = rings[band + 1];
      const tone = Math.sin(phase + side * 2.2 + band * 1.9);
      color.setHSL(0.64 + tone * 0.024, 0.63, 0.41 + tone * 0.13);
      triangle(low[side], high[side], high[next], [left,v[band], left,v[band+1], right,v[band+1]]);
      triangle(low[side], high[next], low[next], [left,v[band], right,v[band+1], right,v[band]]);
    }
    color.setHSL(0.635, 0.56, 0.36);
    triangle([-0.065,-1,0], rings[0][side], rings[0][next], [left,0,left,0,right,0]);
    triangle([0.065,0.99,0], rings[3][next], rings[3][side], [left,1,right,1,left,1]);
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(positions, 3));
  shape.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  return shape;
}

// One continuous inscription around the crystal, with open blue space near the ends.
function createInscription(index, hue) {
  const surface = document.createElement('canvas');
  surface.width = 512;
  surface.height = 256;
  const ctx = surface.getContext('2d');
  const motifs = [
    'M-54 18Q-47 -32 -13 -40L17 -27 1 -5 -24 5 -9 33 24 12 48 -26 M-42 -3L-15 -15 10 3 36 -4',
    'M-50 22L-28 -34 -2 -12 16 -40 42 -23 17 10 40 23 M-35 5L-12 32 9 14 -1 -4',
    'M-46 25Q-65 -13 -31 -34Q6 -57 38 -19L19 16 -17 32 -35 4 -11 -20 12 -3 -4 12',
    'M-49 -26L-22 -7 -40 26 -6 11 8 -32 37 -18 17 3 46 26 M-24 -24L-8 -6 17 3',
  ];
  const inks = [`hsl(${hue} 52% 49%)`, '#54ad94', '#c57150', '#a5a0bf', '#c39b52'];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(64 + 128 * i, 118 + 31 * Math.sin(index + i * 2.1));
    ctx.rotate(0.25 * Math.sin(i + index));
    ctx.scale(1.04, 1.22);
    ctx.strokeStyle = inks[(index + i) % inks.length];
    ctx.lineWidth = 7 + (index + i) % 3;
    ctx.stroke(new Path2D(motifs[(i + index) % motifs.length]));
    ctx.translate(30, -50);
    ctx.scale(0.56, 0.62);
    ctx.strokeStyle = inks[(index + i + 3) % inks.length];
    ctx.stroke(new Path2D(motifs[(i + index + 2) % motifs.length]));
    ctx.restore();
  }
  const texture = new CanvasTexture(surface);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  return texture;
}

// The stones sit above the dial's denser mist. Keep a little of their surface color even at the far rim.
function softenStoneFog(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
    vec3 clearStoneColor = gl_FragColor.rgb;
    #include <fog_fragment>
    gl_FragColor.rgb = mix(clearStoneColor, gl_FragColor.rgb, 0.95);
  `);
}

function shadeCrystal(shader) {
  softenStoneFog(shader);
  const varyings = 'varying vec3 vCrystalPosition;\nvarying vec3 vCrystalView;\n';
  shader.vertexShader = varyings + shader.vertexShader.replace('#include <project_vertex>', `
    #include <project_vertex>
    vec3 radii = vec3(0.78, 1.04, 0.59);
    vec3 localCamera = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vCrystalPosition = position / radii;
    vCrystalView = (localCamera - position) / radii;
  `);
  shader.fragmentShader = varyings + shader.fragmentShader.replace('#include <opaque_fragment>', `
    // Approximate how far light has traveled through the blue glass.
    vec3 impact = cross(vCrystalPosition, normalize(vCrystalView));
    float thickness = sqrt(max(0.0, 1.0 - dot(impact, impact)));
    vec3 transmitted = vec3(0.32, 0.48, 0.72) * exp(-thickness * vec3(4.5, 3.0, 1.15));
    float facetLight = dot(normal, normalize(vec3(-0.8, 0.45, 0.25)));
    float facetContrast = mix(0.70, 1.24, smoothstep(-0.35, 0.6, facetLight));
    outgoingLight = mix(outgoingLight * facetContrast, transmitted, 0.14);
    diffuseColor.a *= mix(0.61, 0.84, smoothstep(0.08, 0.85, thickness));
    #include <opaque_fragment>
  `);
}

export function createStone(index, hue) {
  const shape = createStoneShape(index);
  const inscription = createInscription(index, hue);
  const material = new MeshPhysicalMaterial({
    flatShading: true, vertexColors: true, roughness: 0.41, ior: 1.5,
    specularIntensity: 0.52, envMapIntensity: 0.7, transparent: true,
  });
  material.onBeforeCompile = (shader) => {
    shadeCrystal(shader);
    shader.uniforms.inscription = { value: inscription };
    shader.vertexShader = 'varying vec2 vRuneUv;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vRuneUv = uv;'
    );
    shader.fragmentShader = 'uniform sampler2D inscription;\nvarying vec2 vRuneUv;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec4 ink = texture2D(inscription, vRuneUv);
        float facing = smoothstep(0.02, 0.32, dot(normal, normalize(vViewPosition)));
        outgoingLight = mix(outgoingLight, ink.rgb, ink.a * facing * 0.85);
        #include <opaque_fragment>
      `);
  };
  return new Mesh(shape, material);
}
