"""Small studio figures. Blender 5.2, local +Z up and -Y forward."""
import bpy
import bmesh
from math import cos, sin, pi
from mathutils import Vector

INK = '24252F'
SHOE = 'FFF7E9'
PAPER = 'FFFCF1'
PANTS = '272837'
METAL = '505264'
COPPER = 'FA5228'
LEATHER = 'FF733F'
SEAM = 'FFAF6A'
HAIR = '35252B'
FRAME = '191721'
SKIN = 'FFBA8D'
DARK = '17131C'


def _material(hexcode):
    name = 'Studio people | ' + hexcode
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    c = [int(hexcode[i:i+2],16)/255 for i in (0,2,4)]
    color = tuple(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in c) + (1.,)
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = mat.diffuse_color = color
    shader.inputs['Roughness'].default_value = .32 if hexcode in (DARK, FRAME, METAL) else .52
    if hexcode == METAL:
        shader.inputs['Metallic'].default_value = .55
    return mat


class _Rig:
    def __init__(self, parent):
        self.parent = parent
        self.collection = parent.users_collection[0] if parent.users_collection else bpy.context.collection

    def put(self, name, geometry, xyz=(0,0,0), rot=(0,0,0), scale=(1,1,1)):
        obj = bpy.data.objects.new(name, geometry)
        self.collection.objects.link(obj)
        obj.parent = self.parent
        obj.location = xyz
        obj.rotation_euler = rot
        obj.scale = scale
        return obj

    def joint(self, name, xyz, rot=(0,0,0), scale=1):
        parent = self.put(name, None, xyz, rot, (scale,)*3)
        parent.empty_display_size = .08
        return _Rig(parent)

    def mesh(self, name, color, verts, faces, smooth=True):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], faces)
        mesh.update()
        mesh.materials.append(_material(color))
        if smooth:
            mesh.polygons.foreach_set('use_smooth', [True]*len(mesh.polygons))
        return self.put(name, mesh)

    def ball(self, color, xyz, radii, rot=(0,0,0), name='Vinyl'):
        data_name = 'People sphere ' + color
        mesh = bpy.data.meshes.get(data_name)
        if mesh is None:
            mesh = bpy.data.meshes.new(data_name)
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1)
            bm.to_mesh(mesh)
            bm.free()
            mesh.polygons.foreach_set('use_smooth', [True]*len(mesh.polygons))
            mesh.materials.append(_material(color))
        if isinstance(radii, (int, float)):
            radii = (radii,)*3
        return self.put(name, mesh, xyz, rot, radii)

    def block(self, color, xyz, dims, radius, rot=(0,0,0), name='Cushion'):
        x,y,z = [d*.5 for d in dims]
        verts = [(a*x,b*y,c*z) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        faces = [(3,2,1,0),(4,5,6,7)] + [(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
        ob = self.mesh(name,color,verts,faces)
        ob.location = xyz
        ob.rotation_euler = rot
        bevel = ob.modifiers.new('Soft edges','BEVEL')
        bevel.width = min(radius,x*.99,y*.99,z*.99)
        bevel.segments = 6
        bevel.harden_normals = True
        ob.modifiers.new('Plane normals','WEIGHTED_NORMAL')
        return ob

    def path(self, color, coords, radius, name='Piping', loop=False):
        curve = bpy.data.curves.new(name, 'CURVE')
        curve.dimensions = '3D'
        curve.resolution_u = 5
        curve.bevel_depth = 1
        curve.bevel_resolution = 3
        curve.use_fill_caps = True
        curve.materials.append(_material(color))
        spline = curve.splines.new('BEZIER')
        spline.bezier_points.add(len(coords)-1)
        spline.use_cyclic_u = loop
        for i,(p,xyz) in enumerate(zip(spline.bezier_points,coords)):
            p.co = xyz
            p.radius = radius[i] if isinstance(radius,(tuple,list)) else radius
            p.handle_left_type = p.handle_right_type = 'AUTO'
        return self.put(name,curve)

    def disc(self, color, xyz, radius, height, rot=(0,0,0), name='Rim'):
        n = 32
        verts = [(radius*cos(2*pi*i/n),radius*sin(2*pi*i/n),z) for z in (-height/2,height/2) for i in range(n)]
        faces = [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        faces.extend([tuple(reversed(range(n))),tuple(range(n,2*n))])
        obj = self.mesh(name,color,verts,faces)
        obj.location = xyz
        obj.rotation_euler = rot
        mod = obj.modifiers.new('Turned lip','BEVEL')
        mod.width = min(.012,height*.25,radius*.2)
        mod.segments = 3
        obj.modifiers.new('Plane normals','WEIGHTED_NORMAL')
        return obj

    def patch(self, color, coords, depth=.012, name='Tailoring'):
        n = len(coords)
        verts = list(coords)+[(x,y+depth,z) for x,y,z in coords]
        faces = [tuple(range(n)), tuple(reversed(range(n,2*n)))]
        faces.extend([(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)])
        obj = self.mesh(name,color,verts,faces,False)
        mod = obj.modifiers.new('Edge roll','BEVEL')
        mod.width = depth*.35
        mod.segments = 3
        return obj


def _outline(width, height, r):
    pts = []
    for i,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for j in range(5):
            a = (i+j/4)*pi/2
            pts.append(((width/2-r)*sx+r*cos(a),(height/2-r)*sy+r*sin(a)))
    return pts


def _chair(r):
    # Swivel assembly, five twin casters and gas lift.
    for i in range(5):
        a = i*2*pi/5+pi/5
        arm = r.joint('Caster fork',(0,0,0),(0,0,a))
        arm.path(INK,[(0,0,.207),(.29,0,.189),(.589,0,.145)],[.066,.049,.043])
        arm.disc(METAL,(.59,0,.124),.042,.078)
        for side in (-1,1):
            arm.disc(INK,(.61,side*.033,.069),.068,.048,(pi/2,0,0),'Rubber tire')
            arm.disc(METAL,(.61,side*.06,.069),.031,.011,(pi/2,0,0),'Hub')
    r.disc(INK,(0,0,.24),.108,.158)
    r.disc(METAL,(0,0,.338),.079,.106)
    r.disc(COPPER,(0,0,.308),.101,.02)
    r.block(INK,(0,.015,.384),(.88,.77,.108),.052)
    r.path(METAL,[(.18,.06,.37),(.41,.058,.33),(.51,-.08,.306)],.019)
    r.ball(INK,(.52,-.1,.305),(.045,.074,.028))
    r.block('C93920',(0,0,.463),(1.256,1.076,.155),.076)
    r.block(LEATHER,(0,-.015,.508),(1.26,1.088,.19),.094)
    r.path(SEAM,[(x,y-.015,.49) for x,y in _outline(1.256,1.083,.112)],.008,loop=True)
    back = r.joint('Reclined backrest',(0,.361,.622),(-.135,0,0))
    back.block('B93524',(0,.08,.502),(1.24,.222,1.238),.11)
    back.block(COPPER,(0,.013,.545),(1.199,.263,1.12),.13)
    for side in (-1,1):
        back.block(LEATHER,(side*.544,-.045,.542),(.208,.308,1.08),.103,(0,side*.033,0))
        back.path(SEAM,[(side*.518,-.19,.137),(side*.55,-.201,.576),(side*.563,-.18,.99)],.008)
        back.disc(INK,(side*.235,.024,1.12),.031,.235)
        # Recessed cantilever brackets and soft armrests.
        r.path(INK,[(side*.473,-.01,.428),(side*.634,.01,.46),(side*.678,.013,.714),(side*.678,-.02,.784)],.049)
        r.block(INK,(side*.68,-.08,.781),(.191,.741,.084),.041)
        r.block(COPPER,(side*.68,-.08,.837),(.196,.756,.1),.049)
    back.block(LEATHER,(0,-.026,1.235),(1.061,.266,.365),.128)
    back.block(COPPER,(0,-.104,1.227),(.828,.16,.265),.079)
    back.block(LEATHER,(0,-.109,.185),(.949,.186,.305),.092)


def _glasses(r):
    for side in (-1,1):
        x = side*.212
        r.path(FRAME,[(x+dx,-.418+side*.086*dx,dz+.004)
                      for dx,dz in _outline(.39,.306,.088)],.024,'Acetate frame',True)
        r.path(FRAME,[(side*.397,-.391,.074),(side*.456,-.24,.085),(side*.469,.016,.051)],.02)
        r.ball(METAL,(side*.387,-.411,.089),.011)
    r.path(FRAME,[(-.036,-.417,.035),(0,-.427,.053),(.036,-.417,.035)],.021)


def _head(r,variant):
    boss = variant < 0
    hair = [HAIR,'292035','AC4732','C9813B'][variant+1]
    skin = [SKIN,'FBB288','FFD0A6','CE855E'][variant+1]
    # The hair mass sits behind the cheeks, with a second layer over the crown.
    r.ball(hair,(0,.112,.067),(.496,.403,.415),name='Hair mass')
    r.ball(skin,(0,-.036,-.011),(.461,.377,.392),name='Face')
    r.ball(hair,(0,.03,.264),(.499,.413,.225),name='Crown')
    for s in (-1,1):
        r.ball(skin,(s*.439,-.024,-.051),(.091,.071,.11),name='Ear')
        r.ball('E88368',(s*.467,-.084,-.057),(.039,.015,.059))
        r.ball(hair,(s*.42,-.104,.126),(.065,.138,.161),(0,s*.14,0))
        r.ball('EF866F',(s*.299,-.305,-.133),(.068,.022,.035),(0,0,s*.66),name='Blush')
    if boss:
        # Distinct swept cowlick and big, overlapping chocolate curls.
        for x,y,z,sx,sy,sz,a in [(-.289,-.197,.299,.212,.174,.155,-.77),
            (-.085,-.247,.354,.246,.181,.177,-.37),(.143,-.216,.36,.225,.188,.161,.14),
            (.326,-.158,.282,.164,.165,.161,.62),(-.103,.115,.39,.273,.237,.15,.25)]:
            r.ball(hair,(x,y,z),(sx,sy,sz),(0,a,0),'Tousled curl')
        r.path(hair,[(-.141,-.227,.401),(-.015,-.354,.326),(.109,-.39,.175)],[.115,.077,.004],'Bangs')
        r.path(hair,[(.092,.014,.426),(.056,.013,.562),(.158,.021,.644),(.249,.037,.607)],[.085,.057,.032,.002],'Cowlick')
        r.path('4C3330',[(.053,.008,.551),(-.016,.005,.603),(-.077,.009,.591)],[.035,.021,.002])
        _glasses(r)
    elif variant==1:
        r.ball(hair,(0,.121,-.07),(.522,.401,.396),name='Bob')
        for s in (-1,1):
            r.ball(hair,(s*.418,-.046,-.036),(.098,.177,.308),(0,-s*.13,0))
        r.ball(hair,(-.17,-.265,.279),(.313,.143,.122),(0,-.42,0))
        r.ball(hair,(.241,-.224,.28),(.224,.158,.118),(0,.48,0))
        r.ball('ECB14C',(-.269,.203,.395),(.168,.153,.083))
        r.ball(hair,(-.308,.213,.453),(.182,.16,.142),name='Top knot')
        r.path('FFD766',[(.262,-.355,.252),(.353,-.307,.197)],.019)
    elif variant==0:
        r.ball(hair,(-.14,-.201,.27),(.351,.178,.152),(0,-.283,0))
        r.ball(hair,(.233,-.225,.279),(.243,.147,.117),(0,.321,0))
        r.path(INK,[(.522*sin(a*pi/12),.004,.491*cos(a*pi/12)) for a in range(-6,7)],.046,'Headband')
        for s in (-1,1):
            r.disc(INK,(s*.482,-.003,-.017),.175,.105,(0,pi/2,0),'Earpad')
            r.disc('53BFBA',(s*.55,-.003,-.017),.142,.075,(0,pi/2,0),'Headphones')
            r.disc('F8E7AB',(s*.59,-.003,-.017),.079,.017,(0,pi/2,0))
    else:
        for i in range(9):
            x = -.39+.0975*i
            r.ball(hair,(x,-.21+.53*x*x,.357-.83*x*x),(.131,.151,.117+(i%3)*.016),name='Curl')
        for i in range(7):
            x = -.34+.113*i
            r.ball(hair,(x,.015,.42-.83*x*x),(.163,.237,.129))
    for s in (-1,1):
        if boss:
            r.ball('FFF8EC',(s*.186,-.372,.001),(.094,.042,.098),(0,0,s*.26),'Eye')
            r.ball(DARK,(s*.172,-.411,.014),(.044,.018,.062),name='Dazed pupil')
            r.ball(PAPER,(s*.172-.012,-.429,.04),.011,name='Catchlight')
            r.path(hair,[(s*.111,-.367,.184),(s*.192,-.335,.193),(s*.261,-.302,.18)],[.013,.018,.008])
        else:
            r.ball(DARK,(s*.179,-.382,-.017),(.036,.024,.062),name='Eye')
            r.ball(PAPER,(s*.179-.008,-.406,.003),.011)
            r.path(hair,[(s*.115,-.377,.108),(s*.174,-.36,.129),(s*.226,-.339,.116)],.011)
    r.ball(skin,(0,-.401,-.094),(.039,.032,.032),name='Nose')
    if boss:
        r.ball('672D32',(0,-.362,-.202),(.054,.024,.047),(.422,0,0),'What?')
        r.ball('F28375',(0,-.377,-.222),(.028,.009,.012),(.38,0,0))
    else:
        r.path('713837',[(-.06,-.368,-.182),(0,-.368,-.204),(.06,-.368,-.182)],.011)


def _shoe(r,s,standing=False):
    r.block(SHOE,(0,0,0),(.239,.358,.173),.086,name='Sneaker')
    r.block('E0DAD3',(0,0,-.056),(.249,.373,.069),.034,name='Rubber sole')
    r.block(PAPER,(0,-.074,.039),(.209,.171,.099),.048)
    for y in (-.093,-.055):
        r.path('CCC5B9',[(-.059,y,.079),(0,y,.09),(.059,y,.079)],.009)
    r.block('FF7441',(s*.119,.071,.001),(.009,.051,.041),.004)


def build_ceo(parent):
    r = _Rig(parent)
    _chair(r)
    r.ball(PANTS,(0,-.163,.718),(.35,.287,.159))
    r.ball('F9F7EE',(0,-.105,.971),(.359,.252,.34),(-.25,0,0),'Shirt')
    r.disc(SKIN,(0,-.061,1.225),.142,.233)
    for s in (-1,1):
        r.path(PANTS,[(s*.136,-.206,.737),(s*.221,-.409,.722),(s*.273,-.549,.681),
                      (s*.291,-.657,.46),(s*.306,-.69,.325)],[.147,.151,.143,.112,.104],'Slacks')
        r.ball('F4F2DE',(s*.306,-.699,.303),(.091,.085,.097))
        _shoe(r.joint('Kicked foot',(s*.314,-.782,.251),(-.41,s*.045,s*.173),1.11),s)
        r.path(SHOE,[(s*.246,-.055,1.135),(s*.377,-.056,1.074),(s*.547,-.075,.941),
                     (s*.61,-.243,.925),(s*.633,-.321,.918)],[.124,.124,.113,.095,.089],'Sleeve')
        r.ball(PAPER,(s*.634,-.305,.919),(.1,.057,.095),(.07,0,s*.127))
        r.ball('D1CDC4',(s*.63,-.315,1.012),.013)
        r.ball(SKIN,(s*.646,-.431,.904),(.101,.122,.085),name='Hand')
        r.ball(SKIN,(s*.568,-.453,.936),(.052,.073,.047))
        for j in range(3):
            r.ball(SKIN,(s*(.604+j*.046),-.509,.878),(.032,.045,.059),(.31,0,0))
        r.patch(PAPER,[(s*.163,-.213,1.232),(0,-.275,1.158),(s*.087,-.339,1.074),(s*.21,-.293,1.139)],.023,'Folded collar')
    r.patch(FRAME,[(-.04,-.35,1.099),(-.069,-.368,.873),(-.021,-.384,.798),
                   (.054,-.371,.865),(.029,-.345,1.099)],.021,'Silk tie')
    r.block(INK,(0,-.341,1.122),(.105,.066,.094),.024,(.12,.05,0),'Knot')
    r.path('D8D5CD',[(.146,-.331,.998),(.208,-.311,.992),(.251,-.282,1.0)],.008)
    face = r.joint('CEO',(0,-.119,1.62),(-.255,-.051,.095))
    _head(face,-1)
    return parent


def worker(parent,variant=0,pose='sit'):
    variant %= 3
    r = _Rig(parent)
    sit = pose!='stand'
    shirt = ['3A9D98','DE655E','E8AB3D'][variant]
    accent = ['80D9BE','FFA890','FFDB82'][variant]
    pants = ['243347','4D3440','3B4254'][variant]
    skin = ['FBB288','FFD0A6','CE855E'][variant]
    h = 0 if sit else .252
    if sit:
        r.disc(INK,(0,0,.049),.213,.072)
        r.disc(METAL,(0,0,.219),.044,.334)
        r.disc(INK,(0,0,.364),.143,.047)
        r.disc('343543',(0,0,.413),.239,.093,name='Stool cushion')
        r.disc('646271',(0,0,.398),.24,.009)
    r.ball(pants,(0,-.008,.525+h),(.211,.15,.119))
    r.ball(shirt,(0,-.025 if sit else 0,.697+h),(.232,.165,.241),name='Jumper')
    r.ball(accent,(0,.059,.838+h),(.225,.151,.107))
    r.disc(skin,(0,-.024,.891+h),.095,.148)
    for s in (-1,1):
        if sit:
            r.path(pants,[(s*.1,-.016,.531),(s*.155,-.282,.494),(s*.155,-.316,.337),
                          (s*.159,-.328,.175)],[.094,.088,.073,.068])
            foot = (s*.163,-.369,.122)
            r.path(shirt,[(s*.137,-.015,.79),(s*.235,-.138,.719),(s*.231,-.266,.755),
                          (s*.184,-.48,.802)],[.087,.083,.073,.057])
            r.ball(accent,(s*.184,-.466,.8),(.064,.047,.061))
            r.ball(skin,(s*.175,-.556,.807),(.069,.09,.049),name='Typing')
            r.ball(skin,(s*.128,-.546,.8),(.036,.055,.032))
        else:
            r.path(pants,[(s*.107,0,.791),(s*.117,.026,.447),(s*.137,-.007,.142)],[.102,.088,.077])
            foot=(s*.136,-.048,.071)
            r.path(shirt,[(s*.141,0,1.025),(s*.231,.016,.935),(s*.262,-.091,.783)],[.087,.08,.069])
            r.ball(accent,(s*.26,-.087,.791),(.072,.072,.054))
            r.ball(skin,(s*.259,-.106,.721),(.061,.069,.076))
        _shoe(r.joint('Shoe',foot,(-.18 if sit else 0,0,s*.112),.765),s)
        r.path('F6E9C9',[(s*.061,-.147,.85+h),(s*.066,-.184,.78+h),(s*.062,-.193,.72+h)],.007)
    face = r.joint('Developer',(0,-.089 if sit else -.025,1.102+h),
                   (-.063 if sit else -.132, .033*(variant-1),.065*(1-variant)),.602)
    _head(face,variant)
    return parent


def build_host(parent):
    """Standing keynote CEO, facing -Y. Open hand points to local -X."""
    r = _Rig(parent)
    for s in (-1, 1):
        # Weight on the microphone side, opposite foot a little farther forward.
        x = -.218 if s < 0 else .173
        y = -.06 if s < 0 else .06
        _shoe(r.joint('Stage sneaker',(x,y,.10317),(0,0,s*.188),1.14),s,True)
        r.ball('F4F2DE',(x,y+.054,.17),(.093,.091,.109))
        r.path(PANTS,[(s*.128,.018,.732),(s*.155,.017,.552),
                      (x*.96,y+.055,.318),(x,y+.055,.19)],
               [.158,.136,.112,.117],'Pressed slacks')
        r.path('323344',[(x-.065,y-.045,.26),(x,y-.058,.25),(x+.065,y-.045,.228)],.008)
    r.ball(PANTS,(0,.02,.701),(.316,.223,.171))
    r.ball(FRAME,(0,.002,.769),(.325,.23,.09),name='Belt')
    r.block(METAL,(0,-.222,.759),(.103,.023,.057),.01,name='Buckle')
    r.ball('F9F7EE',(0,.003,1.035),(.351,.257,.368),name='Dress shirt')
    r.disc(SKIN,(0,-.006,1.308),.136,.206)
    for s in (-1,1):
        r.patch(PAPER,[(s*.15,-.123,1.324),(0,-.209,1.268),
                       (s*.084,-.249,1.15),(s*.208,-.201,1.221)],.021,'Spread collar')
    r.patch(FRAME,[(-.037,-.268,1.212),(-.068,-.275,.926),
                   (.006,-.278,.841),(.07,-.275,.928),(.036,-.268,1.212)],.019,'Silk tie')
    r.block(INK,(0,-.251,1.222),(.115,.073,.098),.025,(.14,0,.013),'Knot')
    r.path('D8D5CD',[(.122,-.24,1.086),(.178,-.22,1.08),(.235,-.187,1.084)],.007)

    # Open palm towards the big screen, thumb higher than the fingers.
    r.path(SHOE,[(-.221,.015,1.206),(-.363,.012,1.183),(-.541,-.022,1.162),
                 (-.706,-.014,1.232),(-.807,.009,1.296)],
           [.125,.122,.11,.099,.085],'Gesture sleeve')
    gesture = r.joint('Presenting hand',(-.819,.011,1.302),(-.20,.518,-.079))
    gesture.disc(PAPER,(0,0,0),.098,.091,(0,pi/2,0),'Cuff')
    gesture.ball('BDBAB4',(-.006,-.095,.008),.013)
    gesture.ball(SKIN,(-.116,0,.006),(.123,.068,.084),name='Palm')
    for j in range(4):
        gesture.ball(SKIN,(-.206+.012*abs(j-2),-.004,(j-1.5)*.042),
                     (.081-.011*abs(j-2),.043,.031),(0,.065*(j-1.5),0),'Finger')
    gesture.ball(SKIN,(-.109,-.027,.085),(.078,.042,.044),(0,.924,.25),'Thumb')

    # Handheld radio mic, tilted inward so the grille clears the glasses.
    r.path(SHOE,[(.227,0,1.19),(.377,-.06,1.115),(.473,-.179,.973),
                 (.457,-.306,1.01),(.376,-.393,1.102)],
           [.13,.126,.114,.105,.087],'Bent sleeve')
    r.disc(PAPER,(.382,-.385,1.088),.099,.089,(.64,-.56,0),'Cuff')
    grip = r.joint('Microphone hand',(.32,-.451,1.168),(.166,-.361,0))
    grip.disc(FRAME,(0,0,.031),.041,.411,name='Microphone')
    grip.disc(METAL,(0,0,.188),.047,.048)
    grip.disc('FC713B',(0,0,.162),.044,.015)
    grip.disc(METAL,(0,0,-.166),.042,.016)
    grip.ball('23212B',(0,0,.266),(.085,.085,.098),name='Foam windscreen')
    grip.disc('403D49',(0,0,.259),.086,.009,name='Grille band')
    grip.ball(SKIN,(.02,.024,0),(.096,.084,.093),name='Grip')
    for j in range(3):
        grip.ball(SKIN,(.015,-.046,(j-1)*.047),(.077,.048,.033),(0,.058,-.125),'Finger')
    grip.ball(SKIN,(-.044,-.026,.041),(.041,.045,.066),(0,-.531,0),'Thumb')
    _head(r.joint('Keynote CEO',(0,-.023,1.694),(-.085,-.052,-.066)),-1)
    return parent
