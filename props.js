import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;
const v = (x, y, z) => new T.Vector3(x, y, z);
const finish = (color, roughness = .59, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
const box = (w, h, d, r, segments = 2) => new RoundedBoxGeometry(w, h, d, segments, r);
const cylinder = (r, h, sides = 48) => new T.CylinderGeometry(r, r, h, sides);
const ball = (x, y, z) => new T.SphereGeometry(1, 16, 10).scale(x, y, z);
const ring = (radius, tube) => new T.TorusGeometry(radius, tube, 8, 64).rotateX(PI / 2);
const turn = (profile) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 64);
const tube = (points, radius, divisions = 16) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(points), divisions, radius, 10, false);

// Bake the static pieces of each prop into one mesh per finish.
function parts(group) {
  const batches = new Map();
  function add(mat, geo, x = 0, y = 0, z = 0) {
    if (!batches.has(mat)) batches.set(mat, []);
    const flat = geo.index ? geo.toNonIndexed() : geo;
    if (flat !== geo) geo.dispose();
    flat.translate(x, y, z);
    batches.get(mat).push(flat);
  }
  function bake() {
    for (const [material, shapes] of batches) {
      const geometry = shapes.length === 1 ? shapes[0] : mergeGeometries(shapes);
      if (shapes.length > 1) shapes.forEach(g => g.dispose());
      const mesh = new T.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    batches.clear();
  }
  return { add, bake };
}

function contact(group, width, depth, square = false) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (square) {
    ctx.filter = 'blur(6px)';
    ctx.fillRect(12, 14, 104, 100);
  } else {
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, '#000');
    grad.addColorStop(.52, 'rgba(0,0,0,.8)');
    grad.addColorStop(.77, 'rgba(0,0,0,.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const shade = new T.Mesh(new T.PlaneGeometry(width, depth).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true,
      opacity: .31, depthWrite: false, color: 0x271608, toneMapped: false }));
  shade.position.set(0, .002, .008);
  group.add(shade);
}

function buildKeyboard(root) {
  contact(root, 2.85, 1.15, true);
  const deck = new T.Group();
  deck.rotation.x = .032;
  deck.position.y = .0095;
  root.add(deck);
  const { add, bake } = parts(deck);
  const body = finish(0xc9c6b8), key = finish(0xfaf5e7), moss = finish(0x536960);
  const accent = finish(0xff6524), liner = finish(0x333e39), brass = finish(0xe4c18b, .34, .6);
  add(moss, box(2.36, .051, .85, .022), 0, .029);
  add(body, box(2.40, .061, .88, .028, 3), 0, .056);
  add(liner, box(2.321, .022, .775, .011), 0, .081, -.006);

  // The legends share a single transparent atlas laid across the key tops.
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const unit = .146;
  const rows = [
    ['Esc', ...'1234567890-=', ['Del', 1.75]],
    [['Tab', 1.45], ...'QWERTYUIOP[]', ['\\', 1.3], 'Pg↑'],
    [['Caps', 1.7], ...'ASDFGHJKL;', "'", ['Enter ↵', 2.05], 'Pg↓'],
    [['Shift', 2.05], ...'ZXCVBNM,./', ['Shift', 1.7], '↑', 'End'],
    [['Ctrl', 1.3], ['Alt', 1.2], ['⌘', 1.25], ['', 5.75], 'Alt', 'Fn', ['Ctrl', 1.25], '←', '↓', '→']
  ];
  rows.forEach((row, i) => {
    let edge = -15.75 * unit / 2;
    const z = (i - 2) * .153 - .006;
    row.forEach(item => {
      const [legend, units] = Array.isArray(item) ? item : [item, 1];
      const width = units * unit;
      const x = edge + width / 2;
      edge += width;
      const mat = legend === 'Esc' || legend.includes('Enter') ? accent :
        legend.length > 1 || ['↑', '↓', '←', '→', '⌘', '\\'].includes(legend) ? moss : key;
      const cap = box(width - .009, .060, .143, .013, 1);
      const p = cap.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const f = p.getY(j) / .06 + .5;
        p.setX(j, p.getX(j) * (1 - .018 * f / (width - .009)));
        p.setZ(j, p.getZ(j) * (1 - .13 * f));
      }
      cap.computeVertexNormals();
      add(mat, cap, x, .115, z);
      ctx.fillStyle = mat === key ? '#283932' : '#fffaea';
      ctx.font = 'bold ' + (legend.length > 1 ? 30 : 41) + 'px Arial, sans-serif';
      ctx.fillText(legend, (x / 2.4 + .5) * 2048, (z / .9 + .5) * 768 + 2, (width - .04) * 850);
    });
  });
  const knobX = 7.375 * unit;
  add(brass, cylinder(.067, .046), knobX, .114, -.312);
  add(moss, cylinder(.059, .012), knobX, .141, -.312);
  add(body, box(.008, .003, .03, .001), knobX, .148, -.349);
  for (let i = 0; i < 3; i++)
    add(i === 0 ? accent : moss, box(.041, .005, .012, .002), .91 + .052 * i, .087, .402);
  bake();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const legends = new T.Mesh(new T.PlaneGeometry(2.4, .9).rotateX(-PI / 2),
    new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .8 }));
  legends.position.y = .1456;
  legends.receiveShadow = true;
  deck.add(legends);
}

function buildMouse(root) {
  contact(root, .6, .84);
  const { add, bake } = parts(root);
  const dark = finish(0x43554d), white = finish(0xf4eee0), orange = finish(0xe75d28);
  add(dark, ball(.184, .039, .272), 0, .041);
  const shell = new T.SphereGeometry(1, 48, 22, 0, PI * 2, 0, PI * .53);
  const p = shell.attributes.position;
  function curve(t) { return Math.sign(t) * Math.pow(Math.abs(t), .78); }
  for (let i = 0; i < p.count; i++) {
    const z = curve(p.getZ(i));
    p.setXYZ(i, .197 * curve(p.getX(i)) * (.96 + .055 * z),
      .045 + .137 * p.getY(i) * (1 + z * .33), .28 * z);
  }
  shell.computeVertexNormals();
  add(white, shell);
  add(dark, tube([v(0,.044,-.28), v(0,.079,-.26), v(0,.115,-.217), v(0,.149,-.147), v(0,.174,-.049)], .003));
  add(dark, box(.055,.024,.115,.011).rotateX(-.36), 0, .155, -.107);
  add(dark, cylinder(.045, .032, 24).rotateZ(PI / 2), 0, .149, -.105);
  add(orange, cylinder(.046, .009, 24).rotateZ(PI / 2), 0, .149, -.105);
  bake();
}

function buildMug(root) {
  contact(root, .72, .72);
  const { add, bake } = parts(root);
  const glaze = finish(0xf56335, .22), ivory = finish(0xffedcd, .3);
  const coffee = finish(0x37170c, .17), crema = finish(0xab5e30, .35);
  add(ivory, cylinder(.181, .035), 0, .019);
  add(glaze, turn([[.174,.018],[.19,.022],[.208,.037],[.22,.058],[.223,.075],
    [.23,.513],[.229,.537],[.225,.545],[.219,.55],[.214,.55]]));
  add(ivory, turn([[.214,.55],[.208,.548],[.203,.542],[.201,.535],[.198,.455]]));
  add(glaze, tube([v(-.204,.438,0),v(-.292,.447,0),v(-.371,.409,0),
    v(-.401,.314,0),v(-.377,.215,0),v(-.295,.15,0),v(-.209,.142,0)], .039, 32));
  add(coffee, cylinder(.201, .023, 64), 0, .488);
  add(crema, ring(.195, .0045), 0, .5);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = .167 + .022 * Math.sin(i * 5), size = .003 + (i % 5) * .0009;
    add(crema, ball(size, .0016, size), r * Math.cos(a), .5, r * Math.sin(a));
  }
  // An astonished little face in the glaze.
  for (const s of [-1, 1]) add(ivory, ball(.014,.028,.007), .055*s, .33, .221);
  add(ivory, new T.TorusGeometry(.026,.006,8,28), 0, .255,.227);
  bake();
}

function buildPlant(root) {
  contact(root, .77, .77);
  const { add, bake } = parts(root);
  const clay = finish(0xdac6a0), sand = finish(0xf3e7d0), dirt = finish(0x4d3021);
  const stalk = finish(0x667133);
  const greens = [0x385c33,0x557a37,0x859847,0x668639].map(c => {
    const m = finish(c, .4);
    m.side = T.DoubleSide;
    return m;
  });
  add(clay, turn([[.184,.002],[.215,.008],[.24,.032],[.248,.053],[.248,.077],[.238,.09],[.19,.09]]));
  add(sand, turn([[.179,.073],[.203,.09],[.211,.113],[.249,.413],[.252,.438],
    [.249,.453],[.238,.462],[.228,.457],[.223,.443],[.216,.38]]));
  add(dirt, cylinder(.224,.03), 0,.412);
  for (let i = 0; i < 30; i++) {
    const a = 2.4*i, r = Math.sqrt(i / 30) * .20;
    add(i%4 === 0 ? clay : dirt, ball(.015,.009,.012),r*Math.sin(a),.426,r*Math.cos(a));
  }
  function leaf(base, axis, width, mat) {
    const grid = new T.PlaneGeometry(1,1,6,12);
    const p = grid.attributes.position;
    const side = v(axis.z,0,-axis.x).normalize();
    const up = axis.clone().cross(side).normalize();
    for (let k=0;k<p.count;k++) {
      const u = p.getX(k)*2, t = p.getY(k)+.5;
      const w = Math.pow(Math.sin(t * PI), .63) * width * (.64 + .58*t);
      const q = base.clone().addScaledVector(axis,t).addScaledVector(side,w*u)
        .addScaledVector(up,w*(.48 - .37*Math.abs(u)));
      p.setXYZ(k,q.x,q.y,q.z);
    }
    grid.computeVertexNormals();
    add(mat,grid);
  }
  for (let i=0;i<7;i++) {
    const a = i * 2.4, height = [.69,.43,.49,.33,.54,.36,.38][i];
    const spread = i ? .30 + .041*Math.sin(i*3) : .035;
    function point(t) {
      const r = spread * (.27 + .73*t*t);
      return v(r*Math.cos(a), .412 + height*t, r*Math.sin(a));
    }
    add(stalk,tube([point(0),point(.4),point(.75),point(1)], .011));
    for (let j=0;j<6;j++) {
      const t=.23+j*.122, b = a + (j%2 ? 1 : -1) * (1.03 + .18*Math.sin(i+j));
      const len = .262 - t*.041;
      leaf(point(t),v(len*Math.cos(b), .066+.081*t, len*Math.sin(b)),.077,greens[(i*3+j)%4]);
    }
    leaf(point(.95), v(.167*Math.cos(a),.183,.167*Math.sin(a)),.078,greens[(i+2)%4]);
  }
  bake();
}

export function makeProps(scene) {
  function prop(name, x, z, yaw, build) {
    const root = new T.Group();
    root.name = name;
    root.position.set(x,0,z);
    root.rotation.y = yaw;
    build(root);
    scene.add(root);
    return root;
  }
  return {
    keyboard: prop('keyboard',0,1.36,-.012,buildKeyboard),
    mug: prop('mug',-1.85,1.26,.24,buildMug),
    mouse: prop('mouse',1.61,1.4,-.14,buildMouse),
    plant: prop('plant',-3.66,-.25,0,buildPlant)
  };
}
