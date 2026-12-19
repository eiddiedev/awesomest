"""Small two-seat research bench. Parent space is metres, with the floor at Z=0."""
from math import pi, sin, cos, radians

import bpy
import bmesh
from mathutils import Vector


def _rgb(value):
    rgb = [int(value[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in rgb)+(1.,)


def _surface(name, color, rough=.42, metal=0, glow=0):
    m = bpy.data.materials.new('Lab · '+name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color = _rgb(color)
    p.inputs['Base Color'].default_value = m.diffuse_color
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if glow:
        p.inputs['Emission Color'].default_value = m.diffuse_color
        p.inputs['Emission Strength'].default_value = glow
    return m


def _wood():
    m = _surface('Oiled honey ash','EABA82',.38)
    graph=m.node_tree
    def connect(a,x,b,y):
        graph.links.new(a.outputs[x],b.inputs[y])
    def node(code): return graph.nodes.new('ShaderNode'+code)
    tc=node('TexCoord')
    stretch=node('VectorMath')
    stretch.operation='MULTIPLY'
    stretch.inputs[1].default_value=(1.25,28.,36.)
    grain=node('TexNoise')
    grain.inputs['Scale'].default_value=1.6
    grain.inputs['Detail'].default_value=2.8
    grain.inputs['Distortion'].default_value=.45
    ramp=node('ValToRGB')
    ramp.color_ramp.elements[0].position=.18
    ramp.color_ramp.elements[0].color=_rgb('CF9058')
    ramp.color_ramp.elements[1].position=.76
    ramp.color_ramp.elements[1].color=_rgb('F7D49B')
    connect(tc,'Object',stretch,0)
    connect(stretch,0,grain,'Vector')
    connect(grain,'Fac',ramp,'Fac')
    connect(ramp,0,graph.nodes.get('Principled BSDF'),'Base Color')
    return m


def build(parent):
    collection = parent.users_collection[0] if parent.users_collection else bpy.context.collection
    created=[]
    cache={}
    def add(name, mesh, p, mat, rot=(0,0,0), bevel=0):
        obj=bpy.data.objects.new('Lab / '+name,mesh)
        collection.objects.link(obj)
        obj.parent=parent
        obj.location=p
        obj.rotation_euler=rot
        if not mesh.materials:
            mesh.materials.append(mat)
        if bevel:
            mod=obj.modifiers.new('Rolled edge','BEVEL')
            mod.width=bevel
            mod.segments=3
            mod.limit_method='ANGLE'
            mod.angle_limit=radians(27)
            mod.harden_normals=True
            mod=obj.modifiers.new('Flat faces','WEIGHTED_NORMAL')
            mod.keep_sharp=True
        created.append(obj)
        return obj

    # Extrude round rectangles in XY; rotate to XZ for the faceplates.
    def pad(name,p,size,mat,r=.01,edge=.002,front=False,angle=0):
        w,d,h=size
        if front: d,h=h,d
        r=min(r,w*.499,d*.499)
        edge=min(edge,h*.44,r*.75)
        key=(w,d,h,r,mat.name)
        if key not in cache:
            path=[]
            for j,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
                for i in range(7):
                    a=pi*.5*(j+i/6)
                    path.append((sx*(w*.5-r)+r*cos(a),sy*(d*.5-r)+r*sin(a)))
            n=len(path)
            verts=[(x,y,z) for z in (-h*.5,h*.5) for x,y in path]
            faces=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]
            faces.extend((j,(j+1)%n,n+(j+1)%n,n+j) for j in range(n))
            mesh=bpy.data.meshes.new('Lab · '+name)
            mesh.from_pydata(verts,[],faces)
            for poly in mesh.polygons:
                poly.use_smooth=poly.index>=2
            mesh.update()
            cache[key]=mesh
        rot=(pi/2,-angle,0) if front else (0,0,angle)
        return add(name,cache[key],p,mat,rot,edge)

    def face(name,x,y,z,w,d,h,mat,r=.015,e=.002,a=0):
        return pad(name,(x,y,z),(w,d,h),mat,r,e,True,a)

    def solid(name,p,size,mat,rot=(0,0,0),taper=None):
        key=(size,taper,mat.name)
        if key not in cache:
            mesh=bpy.data.meshes.new('Lab · '+name)
            bm=bmesh.new()
            if taper is None:
                bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=1)
            else:
                bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=32,
                                      radius1=1,radius2=taper,depth=2)
            for v in bm.verts:
                for j in range(3): v.co[j]*=size[j]
            for f in bm.faces: f.smooth=len(f.verts)<=4
            bm.to_mesh(mesh)
            bm.free()
            cache[key]=mesh
        return add(name,cache[key],p,mat,rot)

    def cyl(name,p,r,h,mat,taper=1,rot=(0,0,0)):
        return solid(name,p,(r,r,h*.5),mat,rot,taper)

    def line(name,points,width,mat):
        curve=bpy.data.curves.new('Lab · '+name, type='CURVE')
        curve.dimensions='3D'
        curve.resolution_u=10
        curve.bevel_resolution=3
        curve.bevel_depth=width
        curve.use_fill_caps=True
        spline=curve.splines.new('BEZIER')
        spline.bezier_points.add(len(points)-1)
        for point,co in zip(spline.bezier_points,points):
            point.co=co
            point.handle_left_type=point.handle_right_type='AUTO'
        add(name,curve,(0,0,0),mat)

    wood=_wood()
    sand=_surface('End grain','C78750')
    white=_surface('Bone ABS','F6EEDA',.32)
    cream=_surface('Soft linen','DDD4BB')
    frame=_surface('Enamel','DBE1D2',.36,.18)
    cool=_surface('Sage blue','6E979A',.35,.20)
    blue=_surface('Drawer enamel','8DB2B1',.33,.16)
    lead=_surface('Dark petrol','36515A')
    ink=_surface('Graphite','23343D')
    rubber=_surface('Rubber','252934',.63)
    steel=_surface('Brushed alloy','ADBFBD',.31,.57)
    tangerine=_surface('Apricot','FA763F')
    yellow=_surface('Yolk','FFD059')
    red=_surface('Vermilion','DE4B3A')
    green=_surface('Basil','459960')
    leaf=_surface('Pear','84BC56')
    paper=_surface('Ivory stock','FFFAE9',.64)
    mint=_surface('Signal','76FBC8',.29,0,1.1)
    glow=_surface('CRT','1D424F',.26,0,.24)
    flat=(pi/2,0,0)
    # Solid top and contrasting lower lipping.
    pad('Worktop',(0,0,.715),(3.65,1.20,.070),wood,.092,.012)
    pad('Bullnose underside',(0,0,.675),(3.617,1.17,.016),sand,.08,.006)
    pad('Wire trough',(0,-.415,.63),(3.22,.169,.074),cool,.022,.009)
    for s in (-1,1):
        for y in (-.43,.43):
            x=s*1.72
            pad('Leg',(x,y,.357),(.068,.074,.625),frame,.027,.005)
            pad('Ferrule',(x,y,.049),(.073,.078,.050),cool,.026,.004)
            cyl('Leveller',(x,y,.012),.035,.024,rubber)
        pad('Upper bearer',(s*1.72,0,.642),(.078,1.064,.06),frame,.028,.005)
        pad('Cross brace',(s*1.72,0,.167),(.045,.87,.04),frame,.015,.006)
        pad('Stiffener',(0,s*.392,.646),(3.424,.055,.048),frame,.02,.004)
    # Left rolling pedestal, rear-service access facing the viewer.
    x=-1.416
    for dx in (-.166,.166):
        for y in (-.316,.216):
            cyl('Castor stem',(x+dx,y,.091),.016,.043,steel)
            cyl('Rubber wheel',(x+dx,y,.042),.042,.059,rubber,1,flat)
            cyl('Wheel hub',(x+dx,y-.03,.042),.02,.005,steel,1,flat)
    face('Mobile cabinet',x,-.05,.361,.474,.718,.522,cool,.052,.016)
    for i,(z,h) in enumerate(((.229,.213),(.412,.135),(.546,.116))):
        face('Drawer',x,-.416,z,.438,.03,h,blue,.023,.006)
        face('Pull recess',x,-.432,z+h*.23,.176,.007,.024,lead,.012,.002)
        face('Pull',x,-.442,z+h*.23+.004,.143,.019,.012,frame,.005,.002)
        if i==0:
            face('Label',x-.115,-.434,z-.043,.123,.004,.046,white,.006,.001)
            face('Filing strip',x-.139,-.437,z-.04,.048,.002,.013,tangerine,.003,.0004)
    # A compact tower with a faceplate, status lamps and inset grille.
    x=1.445
    for dx in (-.10,.10):
        pad('Tower foot',(x+dx,-.06,.029),(.05,.46,.058),rubber,.019,.006)
    face('Tower',x,-.068,.314,.334,.644,.52,cream,.048,.012)
    face('Tower face',x,-.39,.314,.321,.034,.51,white,.045,.009)
    face('Air intake',x,-.41,.238,.248,.01,.256,lead,.023)
    for j in range(10):
        face('Slat',x,-.419,.128+j*.024,.233,.014,.011,cool,.005)
    face('Drive',x-.03,-.412,.478,.172,.013,.024,ink)
    cyl('Switch bezel',(x+.104,-.418,.478),.027,.023,steel,1,flat)
    cyl('Power button',(x+.104,-.431,.478),.022,.008,tangerine,1,flat)
    for j in range(3):
        cyl('LED',(x-.102+j*.024,-.415,.427),.006,.009,mint if j!=2 else cool,1,flat)
    # Workstations: broad, low monitors leave the seated faces visible.
    for side in (-1,1):
        x=.885*side
        accent=tangerine if side<0 else cool
        pad('Monitor foot',(x,-.073,.766),(.372,.246,.032),cream,.056,.009)
        face('Pivot',x,-.128,.896,.104,.083,.237,steel,.028,.012)
        face('Display frame',x,-.064,1.075,.827,.118,.41,white,.047,.015)
        face('Rubber seal',x,-.128,1.079,.718,.016,.335,cream,.04,.004)
        face('Rear cover',x,-.144,1.079,.701,.039,.32,white,.037,.009)
        face('Arm joint',x,-.181,.974,.144,.071,.11,cream,.028,.007)
        face('Column',x,-.178,.897,.088,.051,.226,frame,.025,.009)
        for j in range(18):
            face('Vent',x-.238+j*.028,-.1645,1.191,.014,.004,.039,lead,.006,.0006)
        for dx in (-.306,.306):
            for dz in (-.116,.116):
                cyl('Rear fastener',(x+dx,-.165,1.08+dz),.0064,.004,steel,1,flat)
        face('Badge',x,-.166,1.104,.104,.008,.037,lead,.008)
        for i,col in enumerate((white,white,accent)):
            face('Inlay',x-.024+i*.024,-.172,1.104,.014,.006,.021,col,.003,.0008,-.25)
        face('Spec plaque',x+.19,-.166,.984,.113,.006,.042,cream,.005)
        for j in range(7):
            face('Barcode',x+.154+j*.008,-.170,.984,.0028,.002,.02,lead,.001,.0002)
        face('Panel',x,-.003,1.08,.779,.012,.356,glow,.018,.002)
        for j in range(8):
            w=.12+((j*7+side)%5)*.045
            face('Editor',x+.315-w/2,.004,1.201-j*.033,w,.003,.008,mint if j%3 else yellow)
        # Die-cut sticker: smiley sun on one and a tiny rocket on the other.
        a=x-.214
        if side<0:
            cyl('Sticker backing',(a,-.166,1.071),.069,.004,paper,1,flat)
            cyl('Sun',(a,-.169,1.071),.059,.003,yellow,1,flat)
            for dx in (-.023,.023):
                face('Eye',a+dx,-.172,1.085,.009,.002,.02,ink)
            line('Grin',[(a-.026,-.173,1.062),(a,-.173,1.046),(a+.026,-.173,1.062)],.004,ink)
        else:
            face('Patch',a,-.167,1.066,.136,.005,.128,paper,.026,.001,-.15)
            face('Patch field',a,-.171,1.066,.118,.004,.11,cool,.021,.001,-.15)
            face('Exhaust',a-.025,-.174,1.035,.018,.003,.047,yellow,.009,.0005,-.69)
            face('Fins',a-.011,-.176,1.055,.065,.003,.025,red,.009,.0005,-.69)
            face('Rocket',a+.004,-.178,1.072,.035,.003,.079,white,.017,.0005,-.69)
            cyl('Porthole',(a+.011,-.181,1.082),.009,.003,lead,1,flat)
        line('Cable',[(x-.051,-.169,.964),(x-.094,-.232,.814),
                      (x-.028,-.327,.761),(x+.065,-.375,.756)],.008,lead)
        cyl('Desk grommet',(x+.065,-.375,.753),.048,.006,lead)
        # Keys are separate, with broad colour-blocked modifiers.
        pad('Keyboard',(x,.388,.767),(.565,.192,.034),cream,.022,.007)
        pad('Switch plate',(x,.388,.783),(.543,.171,.011),lead,.012)
        for j in range(5):
            for i in range(14):
                if j==4 and 4<=i<=8: continue
                count=6 if j==4 and i==3 else 1
                col=accent if (i,j) in ((0,0),(13,2)) else (cream if j==4 or i in (0,13) else white)
                pad('Keycap',(x+(.5*(count-1)+i-6.5)*.038,.324+.032*j,.798),
                    (.038*count-.004,.028,.022),col,.005,.002)
        mx=x-.387
        pad('Mouse mat',(mx,.38,.753),(.177,.214,.006),cool if side<0 else sand,.027)
        solid('Mouse',(mx,.376,.77),(.043,.068,.025),white)
        pad('Scroll wheel',(mx,.353,.795),(.012,.024,.009),lead,.005)
    # Little signs of use, arranged around the screen and input sightlines.
    cyl('Planter',(0,-.087,.831),.094,.162,red,1.16)
    cyl('Pot rim',(0,-.087,.907),.118,.036,tangerine)
    cyl('Soil',(0,-.087,.926),.105,.007,ink)
    for i in range(11):
        a=i*2.4
        reach=.155 if i<6 else .081
        target=Vector((cos(a)*reach,sin(a)*reach,.104+i*.016))
        center=Vector((0,-.087,.921))+target*.52
        solid('Leaf',center,(.045,.027,target.length*.58),green if i%2 else leaf,
              target.to_track_quat('Z','Y').to_euler())
    for i in range(3):
        pad('Scratch paper',(-1.567+.013*i,-.236,.752+i*.003),(.235,.306,.003),paper,.006,.0005,False,.12-i*.105)
    pad('Notebook',(-1.552,-.229,.772),(.194,.244,.029),cool,.009,.002,False,-.19)
    pad('Note label',(-1.565,-.195,.788),(.119,.058,.004),white,.005,.001,False,-.19)
    pad('Pencil',(-1.567,-.252,.796),(.168,.014,.014),yellow,.006,.002,False,.22)
    cyl('Takeaway',(1.535,-.172,.847),.059,.194,paper,1.29)
    cyl('Sleeve',(1.535,-.172,.843),.068,.082,sand,1.108)
    cyl('Lid',(1.535,-.172,.948),.082,.021,lead)
    cyl('Rim',(1.535,-.172,.963),.072,.013,lead,.95)
    pad('Sticky notes',(.128,.32,.763),(.133,.138,.026),yellow,.005,.002,False,.17)
    return created
