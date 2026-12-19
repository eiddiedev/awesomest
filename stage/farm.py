"""Small-scale, liquid-cooled twin accelerator racks and turbine tower."""
import math
import bpy
from mathutils import Vector, Euler

PI = math.pi
TAU = math.tau
TOP = (0, 0, 0)
FRONT = (PI/2, 0, 0)
SIDE = (PI/2, 0, PI/2)


def color(code):
    rgb = [int(code.lstrip('#')[i:i+2], 16)/255 for i in (0, 2, 4)]
    return tuple(c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in rgb)


def material(name, code, rough=.35, metal=0., glow=0., coat=0.):
    m = bpy.data.materials.new('Compute / ' + name)
    if not m.node_tree:
        m.use_nodes = True
    m.diffuse_color = (*color(code), 1)
    s = m.node_tree.nodes.get('Principled BSDF').inputs
    s['Base Color'].default_value = m.diffuse_color
    s['Roughness'].default_value = rough
    s['Metallic'].default_value = metal
    if glow:
        s['Emission Color'].default_value = m.diffuse_color
        s['Emission Strength'].default_value = glow
    if coat:
        s['Coat Weight'].default_value = coat
        s['Coat Roughness'].default_value = .24
    return m


def build(parent):
    collection = next(iter(parent.users_collection), bpy.context.collection)
    ivory = material('Porcelain', 'F3E6CF', .31, .06, coat=.22)
    putty = material('Bone', 'C4BEAB', .36, .12)
    red = material('Vermilion enamel', 'F26538', .29, .11, coat=.32)
    rust = material('Vermilion gasket', 'A5432A', .42)
    body = material('Petrol graphite', '243B42', .36, .33)
    blade = material('Blued steel', '3C565D', .32, .44)
    black = material('Vulcanite', '10202A', .47)
    cavity = material('Deep vents', '08171F', .59)
    edge = material('Brushed nickel', 'A4B8B4', .30, .67)
    aqua = material('Sea-glass enamel', '51C7BD', .27, .16, coat=.28)
    rotor = material('Jade light', '58E7D7', .27, .14, .44, .23)
    mint = material('Ice light', '69FFDD', .25, glow=2.1)
    amber = material('Pilot light', 'FFA12D', .27, glow=2.8)

    def attach(name, data, pos, rot=TOP, mat=None):
        obj = bpy.data.objects.new('Farm / ' + name, data)
        collection.objects.link(obj)
        obj.parent = parent
        obj.location = pos
        obj.rotation_euler = rot
        if mat is not None:
            data.materials.append(mat)
        return obj

    # All panels use a rounded footprint and a second, smaller roll on the lip.
    def extrude(name, pos, points, thickness, mat, roll=0., rot=TOP, smooth=False):
        n = len(points)
        verts = [(x, y, z) for z in (-thickness/2, thickness/2) for x, y in points]
        faces = [tuple(reversed(range(n))), tuple(range(n, 2*n))]
        faces.extend((j, (j+1)%n, (j+1)%n+n, j+n) for j in range(n))
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        mesh.update()
        obj = attach(name, mesh, pos, rot, mat)
        if smooth:
            for poly in mesh.polygons:
                poly.use_smooth = poly.index >= 2
        if roll > 0:
            b = obj.modifiers.new('Rolled edge', 'BEVEL')
            b.width = min(roll, thickness*.48)
            b.segments = 3
            b.limit_method = 'ANGLE'
            b.angle_limit = .50
            b.harden_normals = True
            b.use_clamp_overlap = True
            w = obj.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
            w.keep_sharp = True
        return obj

    def panel(name, pos, w, h, depth, mat, rad=.04, lip=.011, rot=FRONT):
        r = min(rad, w*.494, h*.494)
        pts = []
        steps = 7 if r > .06 else 4
        for k, (i, j) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            a, b = i*(w/2-r), j*(h/2-r)
            for s in range(steps+1):
                t = (k + s/steps)*PI/2
                pts.append((a+r*math.cos(t), b+r*math.sin(t)))
        return extrude(name, pos, pts, depth, mat, lip, rot, True)

    def disk(name, pos, r, depth, mat, rot=TOP, roll=.009):
        n = 64 if r > .2 else 32
        pts = [(r*math.cos(i*TAU/n), r*math.sin(i*TAU/n)) for i in range(n)]
        return extrude(name, pos, pts, depth, mat, roll, rot, True)

    def label(words, pos, size, mat, rot=FRONT):
        c = bpy.data.curves.new('Pressed type', 'FONT')
        c.body = words
        c.align_x = 'CENTER'
        c.align_y = 'CENTER'
        c.size = size
        c.extrude = .002
        c.bevel_depth = .0013
        c.bevel_resolution = 2
        return attach('Marking ' + words, c, pos, rot, mat)

    def hose(name, path, r, mat, bend=.18):
        # Straight pipe runs with true quarter-circle elbow samples.
        coords = list(map(Vector, path))
        pts = [coords[0]]
        for a, b, c in zip(coords, coords[1:], coords[2:]):
            u, v = a-b, c-b
            radius = min(bend, u.length*.47, v.length*.47)
            u, v = u.normalized()*radius, v.normalized()*radius
            for i in range(13):
                angle = PI*i/24
                pts.append(b + u*(1-math.sin(angle)) + v*(1-math.cos(angle)))
        pts.append(coords[-1])
        curve = bpy.data.curves.new(name, 'CURVE')
        curve.dimensions = '3D'
        curve.bevel_depth = r
        curve.bevel_resolution = 5
        curve.use_fill_caps = True
        spline = curve.splines.new('POLY')
        spline.points.add(len(pts)-1)
        for p, q in zip(spline.points, pts):
            p.co = (*q, 1)
        return attach(name, curve, (0, 0, 0), TOP, mat)

    def impeller(pos, radius, rot=FRONT, n=7):
        # Axial offsets are measured outward from the front skin.
        origin, axes = Vector(pos), Euler(rot).to_matrix()
        def local(x, y, z):
            return origin + axes @ Vector((x*radius, y*radius, z*radius))
        def cap(name, size, z, depth, mat):
            disk(name, local(0, 0, z), size*radius, depth*radius, mat, rot, .012)
        cap('Turbine outer flange', 1, .035, .12, body)
        cap('Spun metal rim', .938, .089, .071, edge)
        cap('Mint diffuser', .889, .114, .064, mint)
        cap('Intake shadow', .854, .141, .043, cavity)
        # Curving vanes sweep backwards, with generous channels between them.
        for j in range(n):
            angle = j*TAU/n
            pts = []
            for side, seq in [(0, range(14)), (1, reversed(range(14)))]:
                for k in seq:
                    t = k/13
                    r = .167 + .613*t - .046*side*t**5
                    theta = angle + .78*t - .24*t*t + side*(.38+.10*math.sin(PI*t))
                    pts.append((radius*r*math.cos(theta), radius*r*math.sin(theta)))
            extrude('Swept turbine vane', local(0, 0, .224), pts,
                    .112*radius, rotor, .010, rot, True)
        cap('Axle seal', .26, .287, .10, black)
        cap('Rotor cap', .205, .35, .10, ivory)
        cap('Spindle', .083, .402, .03, red)

    # Floating two-tier perimeter base, recessed at floor level.
    panel('Isolation pad', (0, 0, .076), 3.78, 2.67, .152, black, .22, .038, TOP)
    panel('Enamel skid', (0, 0, .187), 4.00, 2.96, .203, ivory, .25, .048, TOP)
    panel('Deck gasket', (0, 0, .294), 3.87, 2.80, .083, body, .20, .024, TOP)
    panel('Skid ID stripe', (-1.24, -1.478, .193), .74, .062, .016, red, .022, .004)
    panel('Skid pilot', (1.275, -1.479, .193), .57, .049, .014, mint, .021, .004)

    # Pair of matching tower cartridges with an unbroken structural shell.
    panel('Twin housing', (-.598, .006, 1.779), 2.498, 2.935, 2.232, ivory, .19, .080)
    panel('Rear vent cap', (-.598, 1.136, 1.778), 2.312, 2.633, .147, body, .12, .029)
    for i, x in enumerate((-1.179, -.017)):
        panel('Bay surround', (x, -1.121, 1.774), 1.095, 2.692, .116, body, .125, .024)
        panel('Bay recess', (x, -1.189, 1.724), .981, 2.163, .042, cavity, .067, .009)
        # Header resembles a small piece of laboratory instrumentation.
        panel('Index tab', (x-.261, -1.193, 2.928), .338, .215, .042,
              red if i == 0 else ivory, .044, .008)
        label('0' + str(i+1), (x-.261, -1.218, 2.925), .172, ivory if not i else body)
        panel('Header glass', (x+.207, -1.189, 2.929), .428, .109, .045, black, .053, .012)
        panel('Header filament', (x+.207, -1.216, 2.929), .318, .034, .012, mint, .016, .004)
        for row in range(6):
            z = 2.586 - row*.334
            panel('Accelerator', (x, -1.225, z), .888, .285, .126, blade, .048, .017)
            panel('Blower slit', (x-.027, -1.294, z+.015), .563, .102, .022, black, .030, .006)
            if row in ((0, 3) if i == 0 else (1, 4)):
                panel('Compute status', (x-.025, -1.308, z+.015), .451, .023, .009, mint, .011, .003)
            else:
                panel('Louver', (x-.025, -1.308, z+.015), .455, .020, .009, blade, .009, .003)
            disk('Activity', (x+.343, -1.296, z+.015), .0285, .020,
                 amber if row != 4-i else mint, FRONT, .006)
            panel('Thumb latch', (x-.388, -1.302, z), .070, .172, .054,
                  red if row in (0, 5) else edge, .024, .012)
        panel('Bus lower', (x, -1.24, .686), .895, .217, .132, black, .058, .017)
        panel('Bus lock', (x, -1.314, .686), .551, .090, .062, putty, .037, .014)
        # Broad horizontal cooling ribs across the roof.
        panel('Heat sink surround', (x, -.240, 3.253), 1.019, 1.174, .068, putty, .115, .022, TOP)
        panel('Heat sink shadow', (x, -.240, 3.293), .912, 1.069, .037, black, .089, .011, TOP)
        for j in range(7):
            panel('Roof fin', (x, -.687 + j*.149, 3.334), .78, .074, .070,
                  blade, .030, .015, TOP)

    # Lower cooling cassette. The two large rotors are legible at desk scale.
    cx = 1.278
    panel('Chiller', (cx, -.008, 1.595), 1.185, 2.559, 2.272, body, .181, .076)
    panel('Chiller fascia', (cx, -1.149, 1.584), 1.176, 2.536, .205, ivory, .178, .045)
    panel('Service seam', (cx, -1.259, 1.582), .841, .075, .027, red, .037, .009)
    impeller((cx, -1.248, 2.163), .502)
    impeller((cx, -1.248, 1.005), .502)
    panel('Service hatch', (1.875, -.176, 1.567), 1.586, 2.153, .093, ivory, .151, .029, SIDE)
    panel('Hatch brace', (1.925, -.185, 2.355), 1.238, .198, .049, red, .069, .018, SIDE)
    for j in range(4):
        panel('Condenser gill', (1.928, -.181, .843 + j*.165), 1.12, .085, .047,
              body, .042, .014, SIDE)
    panel('Chiller lid', (cx, .010, 2.891), 1.163, 2.121, .132, ivory, .159, .031, TOP)
    panel('Lid vent', (cx, -.363, 2.963), .904, 1.053, .057, body, .114, .016, TOP)
    impeller((cx, -.363, 2.988), .412, TOP)

    # The long return line arches above the short feed; wider collars ground
    # their endpoints in the roof, with no free-floating hose ends.
    for left, y, right, height, radius, paint in (
        (-1.176, .863, 1.467, 3.756, .111, red),
        (-.021, .554, 1.088, 3.606, .096, aqua)
    ):
        for x, z in ((left, 3.247), (right, 2.955)):
            disk('Pipe seat', (x, y, z+.025), radius*1.63, .078, black)
            disk('Lock nut', (x, y, z+.085), radius*1.32, .082, edge)
            disk('Compression ring', (x, y, z+.142), radius*1.145, .058,
                 rust if paint == red else body)
        hose('Coolant manifold', [(left, y, 3.373), (left, y, height),
             (right, y, height), (right, y, 3.077)], radius, paint, .223)
    # Right-hand return plumbing, in the narrow gap behind the service cover.
    hose('Outer return', [(1.81, .841, .539), (1.910, .841, .539),
         (1.910, .841, 2.563), (1.81, .841, 2.563)], .069, aqua, .078)
    for z in (.887, 2.197):
        disk('Side clamp', (1.910, .841, z), .088, .073, edge)

    lamp = bpy.data.lights.new('Farm / Intake bounce', 'POINT')
    lamp.energy = 3.0
    lamp.shadow_soft_size = .41
    lamp.color = color('68FFF1')
    attach('Intake bounce', lamp, (1.26, -1.496, 1.594))
    return parent
