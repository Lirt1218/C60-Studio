# -*- coding: utf-8 -*-
"""Build a real-scale, editable Compact Cassette C60 digital master.
Reference: ГОСТ 20492-87 Fig. 1 + amendment 2, Fig. 2/3/5/7.
The interoperable nominal envelope is standard; nonstandard styling and inferred mechanical placements are documented.
Run: blender -b --python generate_cassette.py
"""
import bpy, math, json, os, sys
from pathlib import Path
from mathutils import Vector, Matrix
from math import sin, cos, pi, sqrt, atan2, acos
ROOT=Path(__file__).parent
OUTPUT=ROOT
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
for collection in list(bpy.data.collections):
    if collection.name!='Collection' and collection.users==0: bpy.data.collections.remove(collection)
scene=bpy.context.scene
scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1.;scene.unit_settings.length_unit='MILLIMETERS'
# Design variables, in mm. Positive Z = side A, negative Y = head edge.
P=dict(width=100.4,height=63.8,body_t=8.7,head_t=12.1,corner_r=3.,
       spindle_spacing=42.5,datum_X_from_bottom=6.9,hub_center_from_X=27.9,
       spindle_access_d=11.1,hub_bore_d=10.2,hub_spline_tip_d=7.9,
       hub_core_d=21.4,tape_width=3.81,tape_thickness=.018,tape_length_m=90.,
       screw_positions=[[-45.5,27.0],[45.5,27.0],[-45.5,-18.5],[45.5,-18.5],[0.,-16.5]],
       head_toe_w=68.,head_opening_center_w=14.2,head_opening_span=67.,head_window_h=6.4,
       locating_hole_spacing=48.,locating_hole_d=4.6,capstan_center_spacing=28.,
       top_notch_outer_span=86.4,top_notch_inner_span=74.4,
       nominal_tape_position=.32,
       label_outer_mm=[86.,40.5],label_window_mm=[60.,16.],label_window_radius_mm=8.,label_window_center_y_mm=2.9)
W,H,T,HT,R=(P[k] for k in ('width','height','body_t','head_t','corner_r'))
Y0=-H/2; HY=Y0+P['datum_X_from_bottom']+P['hub_center_from_X']
CX=P['spindle_spacing']/2;CORE=P['hub_core_d']/2;F=P['nominal_tape_position'];TA=P['tape_length_m']*1000*P['tape_thickness']/pi
RAD=[sqrt(CORE**2+TA*(1-F)),sqrt(CORE**2+TA*F)]
P.update(hub_center_y=HY,tape_pack_supply_radius=RAD[0],tape_pack_takeup_radius=RAD[1])
MODEL=bpy.data.collections.new("CASSETTE • C60 digital master");scene.collection.children.link(MODEL)
STUDIO=bpy.data.collections.new("STUDIO • non-exported");scene.collection.children.link(STUDIO)
parts=[]; reel_members={'L':[],'R':[]};temp=[]
def move_to(obj,coll=MODEL):
    for c in list(obj.users_collection): c.objects.unlink(obj)
    coll.objects.link(obj)
    return obj
def register(obj,mat=None,group=None):
    move_to(obj);parts.append(obj)
    if mat: obj.data.materials.append(mat)
    if group: reel_members[group].append(obj)
    return obj
def active(obj):
    bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
def apply_modifier(obj,mod):
    active(obj);bpy.ops.object.modifier_apply(modifier=mod.name)
def boolean(obj,cutter,mode='DIFFERENCE'):
    mod=obj.modifiers.new('Mechanical cut','BOOLEAN');mod.operation=mode;mod.solver='EXACT';mod.object=cutter
    apply_modifier(obj,mod);bpy.data.objects.remove(cutter,do_unlink=True)
    if len(obj.data.polygons)==0:raise RuntimeError('Empty boolean '+obj.name)
def bevel(obj,width=.17,segments=3):
    if not width:return
    mod=obj.modifiers.new('Mold edge micro-radius','BEVEL');mod.width=width;mod.segments=segments;mod.limit_method='ANGLE';mod.angle_limit=math.radians(24);mod.affect='EDGES';mod.harden_normals=True
    apply_modifier(obj,mod)
    # Weighted normals keep large molded faces visually flat while edge highlights stay smooth.
    try:
        mod=obj.modifiers.new('Face-weighted normals','WEIGHTED_NORMAL');mod.keep_sharp=True;mod.weight=50
        apply_modifier(obj,mod)
    except Exception: pass
def mat(name,base,rough=.35,metal=0.,trans=0.,ior=1.46):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*base,1)
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*base,1);bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal;bs.inputs['IOR'].default_value=ior;bs.inputs['Transmission Weight'].default_value=trans
    return m
shell=mat('Shell | smoked amethyst polycarbonate',(.57,.40,.76),.065,.0,1.0,1.49)
hubmat=mat('Hub | ivory acetal',(.78,.76,.62),.28)
hubdark=mat('Hub | dark inner spline',(.12,.115,.105),.33)
tape=mat('Tape | ferric oxide brown',(.095,.038,.019),.31,.1)
tapeedge=mat('Tape | tightly wound edges',(.14,.071,.035),.45,.02)
tapedark=mat('Tape | layer line',(.070,.029,.012),.55)
silver=mat('Screws | brushed stainless steel',(.59,.62,.65),.23,.9)
springmat=mat('Spring | phosphor bronze',(.66,.36,.13),.24,.82)
shield=mat('Shield | nickel-plated steel',(.25,.27,.29),.23,.85)
felt=mat('Pressure pad | brown felt',(.22,.115,.058),.94)
guidemat=mat('Guide rollers | ivory acetal',(.71,.74,.64),.33)
ribmat=mat('Mold ribs | smoke polycarbonate',(.57,.40,.76),.10,.0,1.0,1.49)
slipmat=mat('Liner | translucent slip sheet',(.93,.92,.89),.06,.0,1.0,1.42)
def mesh(name,verts,faces,material=None,part=True,group=None):
    m=bpy.data.meshes.new(name+' • mesh');m.from_pydata(verts,[],faces);m.update()
    o=bpy.data.objects.new(name,m);MODEL.objects.link(o)
    if part:
        parts.append(o)
        if material:o.data.materials.append(material)
        if group:reel_members[group].append(o)
    return o
def rounded_rect(w,h,r,cx=0,cy=0,steps=16):
    out=[]
    for (x,y,a0) in [(cx+w/2-r,cy-h/2+r,-90),(cx+w/2-r,cy+h/2-r,0),(cx-w/2+r,cy+h/2-r,90),(cx-w/2+r,cy-h/2+r,180)]:
        for i in range(steps+1):
            a=math.radians(a0+90*i/steps);out.append((x+r*cos(a),y+r*sin(a)))
    return out
def capsule(w,h,cx=0.,cy=0.,steps=48):
    # Exact stadium / rounded-end aperture with one semicircle per end.
    # 60 x 16 mm, sized from real paper-label templates, not a GOST mandate.
    r=h/2.; centers=(cx+w/2-r,cx-w/2+r)
    return [(x+r*cos(a),cy+r*sin(a)) for x,start in [(centers[0],-pi/2),(centers[1],pi/2)] for a in [start+pi*i/steps for i in range(steps+1)]]
def loft(name,poly0,poly1,z0,z1,material=None,part=True):
    n=len(poly0);v=[(x,y,z0) for x,y in poly0]+[(x,y,z1) for x,y in poly1]
    f=[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return mesh(name,v,f,material,part)
def prism(name,poly,z0,z1,material=None,part=True):
    return loft(name,poly,poly,z0,z1,material,part)
def box(name,loc,dimensions,material=None,part=True,rounding=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=dimensions;active(o);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    move_to(o)
    if part:
        parts.append(o)
        if material:o.data.materials.append(material)
    if rounding:bevel(o,rounding,3)
    return o
def cylinder(name,r,depth,loc,material=None,part=True,vertices=96,group=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=depth,location=loc);o=bpy.context.object;o.name=name;move_to(o)
    if part:
        parts.append(o)
        if material:o.data.materials.append(material)
        if group:reel_members[group].append(o)
    for p in o.data.polygons:
        if len(p.vertices)==4:p.use_smooth=True
    return o
def ring(name,r_out,r_in,depth,loc,material,group=None,seg=128):
    # A true hollow ring, including both faces. Real tape packs have a free core and 3.81 mm tape width.
    n=seg;v=[]
    for r,z in [(r_out,-depth/2),(r_in,-depth/2),(r_out,depth/2),(r_in,depth/2)]:
        v.extend([(r*cos(i*2*pi/n),r*sin(i*2*pi/n),z) for i in range(n)])
    f=[]
    for i in range(n):
        j=(i+1)%n;f.extend([(i,j,j+2*n,i+2*n),(i+n,i+3*n,j+3*n,j+n),(i,i+n,j+n,j),(i+2*n,j+2*n,j+3*n,i+3*n)])
    o=mesh(name,v,f,material,True,group);o.location=loc
    for p in o.data.polygons:
        if p.index%4 in (0,1):p.use_smooth=True
    return o
def trap(wtop=61.5,wbottom=68.,ytop=-18.7,ybot=Y0+.03):
    return [(-wbottom/2,ybot),(wbottom/2,ybot),(wtop/2,ytop),(-wtop/2,ytop)]
# The molded shells are hollow solids, not flattened image planes.
def make_shell():
    o=prism('Shell_A',rounded_rect(W,H,R),.06,T/2,shell)
    # Raised trapezoid surrounding the tape-head region; max thickness 12.1 on both sides.
    add=loft('temp raised head housing',trap(62.5,68,-18.25,Y0+.025),trap(60.8,67.1,-19.5,Y0+.04),T/2-.65,HT/2,part=False)
    boolean(o,add,'UNION')
    boolean(o,prism('temp cavity',rounded_rect(W-2.4,H-2.4,1.85),-.15,T/2-1.10,part=False))
    boolean(o,loft('temp head inner cavity',trap(58.5,64.9,-19.7,Y0+1.25),trap(57.7,64.2,-20.3,Y0+1.25),2.7,HT/2-1.08,part=False))
    # Spindle apertures, locating holes and capstan holes, through the molded shell.
    for sign in (-1,1):
        boolean(o,cylinder('temp spindle aperture',P['spindle_access_d']/2,8,(sign*CX,HY,3.8),part=False))
        boolean(o,cylinder('temp locating',P['locating_hole_d']/2,8,(sign*24,Y0+3.4,3.8),part=False))
        boolean(o,cylinder('temp capstan',1.4,8,(sign*14,Y0+4.4,3.8),part=False))
        # write protection slots at top edge. 86.4 and 74.4 span verify centers 40.2.
        boolean(o,box('temp write protect',(sign*40.2,H/2-.5,1.45),(6.,5.6,3.15),part=False))
    # Five openings through the head-facing edge. Center window and total span are dimensioned;
    # outside and capstan window subdivisions follow the drawing, see dimensions.json.
    for x,w in [(0,14.2),(-14,3.2),(14,3.2),(-27.25,12.5),(27.25,12.5)]:
        boolean(o,box('temp front aperture',(x,Y0+1.05,1.45),(w,5.5,3.5),part=False))
    # Five small circular counterbores. Actual screw layout is manufacturer-specific (styled reference).
    for x,y in P['screw_positions']:
        boolean(o,cylinder('temp screw counterbore',1.55,3,(x,y,4.35),part=False,vertices=40))
    bevel(o,.15,3);o['role']='upper molded shell A: independently replace material'
    return o
A=make_shell()
# Reflect the finished upper half. Mirror exactly across the Z parting plane.
B=A.copy();B.data=A.data.copy();B.name='Shell_B';MODEL.objects.link(B);parts.append(B)
B.data.transform(Matrix.Diagonal((1,1,-1,1)));B.data.flip_normals();B['role']='lower molded shell B: independently replace material'
# Shell seam and injection-molded ribs: never move beyond nominal outside envelope.
for x,y in P['screw_positions']:
    # Clear posts through the thickness, metal screw through B and into A. Keep cavity hollow.
    ring('Boss_'+str(x)+'_'+str(y),2.55,1.0,5.7,(x,y,0),ribmat,seg=48)
# Five screws are actual 3D metal objects: cross-slotted head, shank and modeled threads.
for i,(x,y) in enumerate(P['screw_positions']):
    screw=cylinder('Screw_%02d_Head'%(i+1),1.48,.65,(x,y,-3.85),silver,vertices=48)
    boolean(screw,box('temp cross slot',(x,y,-4.18),(2.12,.47,.45),part=False))
    boolean(screw,box('temp cross slot',(x,y,-4.18),(.47,2.12,.45),part=False))
    bevel(screw,.07,2)
    shaft=cylinder('Screw_%02d_Shank'%(i+1),.76,4.5,(x,y,-1.25),silver,vertices=32)
    # A lightweight helical raised ridge, real geometry, not painted.
    verts=[];faces=[];turns=8;steps=turns*18
    for k in range(steps+1):
        a=k*2*pi/18;z=-3.3+k*4.05/steps
        for j in range(4):
            q=j*pi/2;rr=.79+.095*cos(q);verts.append((x+rr*cos(a),y+rr*sin(a),z+.095*sin(q)))
    for k in range(steps):
        for j in range(4):faces.append((k*4+j,k*4+(j+1)%4,(k+1)*4+(j+1)%4,(k+1)*4+j))
    mesh('Screw_%02d_Thread'%(i+1),verts,faces,silver)
# Top edge removable recording-protection tabs.
for sign,n in [(-1,'A'),(1,'B')]:
    box('Record_protect_tab_'+n,(sign*40.2,H/2-.75,0),(4.5,1.5,4.7),ribmat,rounding=.16)
# Top/bottom stabilizer ribs inside shell only (not exterior).
for s,n in [(1,'A'),(-1,'B')]:
    for x in [-42,-30,30,42]:
        box('Internal_rib_'+n+'_'+str(x),(x,H/2-2.4,s*2.15),(.8,2.6,2.0),ribmat,rounding=.10)
# Separate reels; ivory flangeless cores with 6 actual splines at 60-degree spacing.
for ix,(sgn,n) in enumerate([(-1,'L'),(1,'R')]):
    x=sgn*CX; r=RAD[ix]
    h=ring('Hub_'+n,CORE,5.1,3.76,(x,HY,0),hubmat,n);h['role']='reel hub; rotation axis through spindle center'
    # outer tape winds directly around the core; molded concentric face recesses near drive bore.
    for z in (-2.03,2.03):
        ring('Hub_'+n+'_face_rim_'+str(z),7.8,5.12,.24,(x,HY,z),hubmat,n,96)
        ring('Hub_'+n+'_inset_ring_'+str(z),5.18,5.0,.22,(x,HY,z),hubdark,n,96)
    for j in range(6):
        a=2*pi*j/6
        # six spline teeth protrude inward to the nominal 7.9-mm tip circle.
        poly=[]
        for rad,aa in [(3.95,a-.14),(5.14,a-.20),(5.14,a+.20),(3.95,a+.14)]:poly.append((x+rad*cos(aa),HY+rad*sin(aa)))
        # order is CCW by signed area
        if sum(poly[k][0]*poly[(k+1)%4][1]-poly[(k+1)%4][0]*poly[k][1] for k in range(4))<0:poly.reverse()
        tooth=prism('Spline_'+n+'_'+str(j+1),poly,-1.85,1.85,hubmat);reel_members[n].append(tooth);bevel(tooth,.07,2)
    pack=ring('TapePack_'+n,r,CORE,P['tape_width'],(x,HY,0),tape,n,160);pack['role']='realistic tape pack; radial footprint from length/area conservation';pack['radius_mm']=r;pack['core_radius_mm']=CORE
    # Delicate concentric lines approximate the subpixel ferric tape layer edges without thousands of coils.
    for z in (-1,1):
        edge=ring('TapePack_'+n+'_edge_'+str(z),r-.045,CORE+.035,.018,(x,HY,z*(P['tape_width']/2+.009)),tapeedge,n,160)
        # 38 slim brown lines on each edge. They are an optical LOD, not claimed to be every 18 µm turn.
        for j in range(1,28,2):
            rad=CORE+(r-CORE)*j/28
            ring('TapeWinding_'+n+'_'+str(z)+'_'+str(j),rad+.027,rad-.027,.011,(x,HY,z*(P['tape_width']/2+.021)),tapedark,n,128)
# Guide rollers and fixed alignment pins, with actual apertured rollers, visible through shell.
for s,n in [(-1,'L'),(1,'R')]:
    roll=(s*42.4,-25.2,0); pin=(s*32.4,-28.4,0)
    ring('GuideRoller_'+n,2.3,.85,4.27,roll,guidemat,seg=64)
    cylinder('GuideAxle_'+n,.81,5.8,roll,silver,vertices=48)
    cylinder('GuidePin_'+n,1.1,5.65,pin,silver,vertices=64)
    for z in (-2.2,2.2):
        cylinder('RollerFlange_'+n+'_'+str(z),2.5,.20,(roll[0],roll[1],z),guidemat,vertices=64)
# Continuous dark magnetic ribbon, composed of tangents and arcs from supply pack -> rollers -> pins -> take-up pack.
chain=[((-CX,HY),RAD[0]),((-42.4,-25.2),2.3),((-32.4,-28.4),1.1),((32.4,-28.4),1.1),((42.4,-25.2),2.3),((CX,HY),RAD[1])]
wants=[pi,-pi/2,-pi/2,-pi/2,0.]
def angle_diff(x,y):return atan2(sin(x-y),cos(x-y))
def tangent(a,ra,b,rb,want):
    dx=b[0]-a[0];dy=b[1]-a[1];d=math.hypot(dx,dy);th=atan2(dy,dx);k=acos(max(-1,min(1,(ra-rb)/d)))
    return min((th+k,th-k),key=lambda p:abs(angle_diff(p,want)))
phis=[tangent(a,ra,b,rb,w) for ((a,ra),(b,rb),w) in zip(chain,chain[1:],wants)]
def at(c,r,a):return (c[0]+r*cos(a),c[1]+r*sin(a))
path=[]
for i,(c,r) in enumerate(chain):
    if i==0: aa=phis[0]-.10;bb=phis[0]
    elif i==len(chain)-1: aa=phis[-1];bb=aa+.10
    else:aa=phis[i-1];bb=aa+angle_diff(phis[i],aa)
    n=max(5,int(abs(bb-aa)*28))
    for j in range(n+1):path.append(at(c,r,aa+(bb-aa)*j/n))
# A solid four-sided ribbon with actual 0.018-mm thickness and 3.81-mm tape width.
v=[];f=[];tw=P['tape_width']/2;tt=P['tape_thickness']/2
for i,(x,y) in enumerate(path):
    a=path[max(0,i-1)];b=path[min(len(path)-1,i+1)];dx=b[0]-a[0];dy=b[1]-a[1];l=max(.00001,math.hypot(dx,dy));nx=-dy/l;ny=dx/l
    v.extend([(x+nx*tt,y+ny*tt,-tw),(x-nx*tt,y-ny*tt,-tw),(x-nx*tt,y-ny*tt,tw),(x+nx*tt,y+ny*tt,tw)])
for i in range(len(path)-1):
    for j in range(4):f.append((i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j))
f.extend([(3,2,1,0),tuple(range((len(path)-1)*4,len(path)*4))])
ribbon=mesh('MagneticTape_ExposedPath',v,f,tape);ribbon['role']='continuous magnetic ribbon, 3.81 mm width; tangent arcs around guide rollers'
# Head pressure felt, leaf spring, magnetic shield — separate editable parts, all tucked behind tape.
pad=box('PressurePad_Felt',(0,-28.42,0),(6.1,1.45,3.72),felt,rounding=.22)
# Spring shape is a shallow bowed metal strip, behind the pad.
pnts=[(-10.2,-26.3),(-7.3,-26.3),(-4.2,-27.1),(0,-27.9),(4.2,-27.1),(7.3,-26.3),(10.2,-26.3)]
vv=[];ff=[]
for x,y in pnts: vv.extend([(x,y-.15,-1.7),(x,y+.15,-1.7),(x,y+.15,1.7),(x,y-.15,1.7)])
for i in range(len(pnts)-1):
    for j in range(4):ff.append((4*i+j,4*i+(j+1)%4,4*(i+1)+(j+1)%4,4*(i+1)+j))
ff.extend([(3,2,1,0),tuple(range((len(pnts)-1)*4,len(pnts)*4))]);mesh('PressurePad_LeafSpring',vv,ff,springmat)
box('Head_Shield',(0,-24.95,0),(19.8,.52,4.5),shield,rounding=.16)
# A narrow dust partition following the tape-guide face; cutoffs leave channels at the rollers.
for x,n in [(-17.7,'L'),(17.7,'R')]:
    box('Internal_DustPartition_'+n,(x,-22.6,0),(12.8,.65,4.85),ribmat,rounding=.1)
# Low-opacity slip-sheet edge discs are independent, kept off the tape windings.
for sign,n in [(-1,'B'),(1,'A')]:
    for s,k in [(-1,'L'),(1,'R')]:
        ring('SlipSheet_'+n+'_'+k,RAD[0 if s==-1 else 1]+.3,CORE+.12,.07,(s*CX,HY,sign*2.38),slipmat,seg=96)
# Swappable artwork as two paper pieces with real UVs and independent image textures.
def paper_material(name,path):
    m=mat(name,(.88,.84,.73),.68)
    nt=m.node_tree;tex=nt.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(path),check_existing=True);tex.image.pack();tex.image.filepath='//'+path.name;tex.label='Replace this artwork image to make a new edition';nt.links.new(tex.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])
    return m
for s,n in [(1,'A'),(-1,'B')]:
    ymid=5.75; lw,lh=P['label_outer_mm']
    template=rounded_rect(lw,lh,1.8,0,ymid,12)
    z0=T/2+.026;z1=z0+.11
    label=prism('Label_'+n,template,z0,z1,paper_material('Artwork_'+n+' | replaceable image',ROOT/('label_'+n+'.png')))
    boolean(label,prism('temp clear reel window',capsule(*P['label_window_mm'],0,HY),z0-.3,z1+.3,part=False))
    if s<0:label.data.transform(Matrix.Diagonal((1,1,-1,1)));label.data.flip_normals()
    uv=label.data.uv_layers.new(name='LabelAtlas')
    for poly in label.data.polygons:
        for li in poly.loop_indices:
            vertex=label.data.vertices[label.data.loops[li].vertex_index].co;u=(s*vertex.x+lw/2)/lw;v=(vertex.y-(ymid-lh/2))/lh;uv.data[li].uv=(u,v)
    label['role']='Independent paper decal; capsule-shaped 60 x 16 mm die cut; swap Artwork_'+n+' texture to create another tape'
# Convert modeling units mm to real-world meters in both mesh geometry and object placement.
for o in parts:
    o.data.transform(Matrix.Scale(.001,4));o.location*=.001
    o.data.update()
bpy.context.view_layer.update()
# Stable reel pivot hierarchy, convenient for later playback animations.
for s,n in [(-1,'L'),(1,'R')]:
    empty=bpy.data.objects.new('Reel_'+n+'_Pivot',None);MODEL.objects.link(empty);empty.location=(s*CX*.001,HY*.001,0);empty.empty_display_type='PLAIN_AXES';empty.empty_display_size=.006
    empty['axis']='Z';empty['center_mm']=[s*CX,HY,0];empty['core_radius_mm']=CORE
    bpy.context.view_layer.update()
    for o in reel_members[n]:
        m=o.matrix_world.copy();o.parent=empty;o.matrix_world=m
root=bpy.data.objects.new('LIRT1218_C60_MASTER',None);MODEL.objects.link(root);root.empty_display_size=.012;root['reference']='GOST 20492-87 figure 1 & amendment 2; 1 mm = 0.001 m';root['units']='metres in mesh; millimetres in dimensional manifest';root['customizable']='Shell material, Label_A and Label_B artwork'
for o in list(MODEL.objects):
    if o!=root and o.parent is None:
        m=o.matrix_world.copy();o.parent=root;o.matrix_world=m
bpy.context.view_layer.update()
# Include only model hierarchy in GLB (no floor, camera or studio lights).
bpy.ops.object.select_all(action='DESELECT')
for o in MODEL.objects:o.select_set(True)
bpy.context.view_layer.objects.active=root
bpy.ops.export_scene.gltf(filepath=str(ROOT/'C60_MASTER.glb'),export_format='GLB',use_selection=True,export_yup=False,export_extras=True,export_materials='EXPORT',export_animations=False)
# Validate true 1:1 envelope from SHELL meshes, not artwork or studio.
def bounds(objects):
    vs=[o.matrix_world@Vector(v) for o in objects for v in o.bound_box]
    return [[min(p[k] for p in vs)*1000,max(p[k] for p in vs)*1000] for k in range(3)]
bbox=bounds([A,B]);dims=[round(t[1]-t[0],4) for t in bbox]
P['measured_shell_bounds_mm']=dims
P['measured_model_bounds_mm']=[round(t[1]-t[0],4) for t in bounds([o for o in MODEL.objects if o.type=='MESH'])]
P['verification']={'normative':{'width':'100.4±0.3 mm','height':'63.8±0.3 mm','body_thickness':'8.7±0.2 mm','head_entry_thickness':'12.1±0.2 mm','corner_radius':'3±0.5 mm','reel_pitch':'42.5 mm basic','locating_hole_pitch':'48 mm basic','capstan_pitch':'28±0.15 mm','tape_width':'3.81 mm','head_center_window':'14.2±0.3 mm','head_full_window_span':'67.0±0.3 mm','head_area_width':'68±0.5 mm','top_notch_outer_span':'86.4±0.6 mm','inner_span':'74.4±0.6 mm'},
'derived':'Hub center vertical position derived from base datum + 27.9. Reel pack radii calculated from 90 m tape, nominal 18 µm, area conservation. Head openings positions from Fig. 1, shape subdivisions inferred.','styling_not_normative':'Screw arrangement, internal posts/ribs, material optical values, artwork, label shape, guide roller diameter and location (visual/technical drawing reference), shell wall thickness, micro-bevels, spring shape and winding ring LOD are representative. This visual 3D asset is not certified manufacturing CAD.','sources':['references/GOST-20492-87.pdf, pp. 3–4 (PDF), Fig. 1 and amendment 2 p. 44','https://patents.google.com/patent/US4427166A/en, Fig. 1','https://walldye.com/cassette, illustrative roller/pin positioning cross-reference','https://webstore.iec.ch/en/publication/728, standard identity','https://www.nationalaudiocompany.com/wp-content/uploads/2022/04/NAC_CL12_12-UP_SheetLabel_Template.pdf, rounded capsule window reference','https://tapeline.info/v2/cassette-label-printing.html, 60 x 16 mm cutout reference; exterior sized to this modeled shell']}
with open(ROOT/'dimensions.json','w') as f:json.dump(P,f,indent=2,ensure_ascii=False)
print('VALIDATED_SHELL_MM',dims)
if not all(abs(v-e)<.28 for v,e in zip(dims,[100.4,63.8,12.1])):raise RuntimeError('shell nominal dimensions out of tolerance')
# Studio lighting/render rig. Does not export to web.
floor_mat=mat('Studio | warm-charcoal backdrop',(.028,.037,.042),.58)
bpy.ops.mesh.primitive_plane_add(size=.9,location=(0,0,-.013));floor=bpy.context.object;floor.name='Studio floor';move_to(floor,STUDIO);floor.data.materials.append(floor_mat)
def light(name,loc,power,color,size):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.color=color;data.shape='DISK';data.size=size
    obj=bpy.data.objects.new(name,data);STUDIO.objects.link(obj);obj.location=loc;obj.rotation_euler=(-obj.location).to_track_quat('-Z','Y').to_euler()
    return obj
light('Key | soft warm panel',(-.08,.08,.19),.54,(1.,.88,.75),.19)
light('Fill | cool white',(.12,-.045,.13),.36,(.75,.87,1.),.14)
light('Rim | warm edge',(-.015,-.09,.055),.16,(1.,.63,.37),.10)
light('Top strip',(.04,.09,.10),.28,(.93,.89,1.),.09)
world=bpy.data.worlds.new('Studio light');scene.world=world;world.use_nodes=True;world.node_tree.nodes['Background'].inputs[0].default_value=(.24,.29,.34,1);world.node_tree.nodes['Background'].inputs[1].default_value=.26
camera_data=bpy.data.cameras.new('Cassette hero');camera=bpy.data.objects.new('Cassette hero',camera_data);STUDIO.objects.link(camera);scene.camera=camera
camera.location=(.080,-.100,.195);camera.rotation_euler=(-camera.location).to_track_quat('-Z','Y').to_euler();camera_data.type='ORTHO';camera_data.ortho_scale=.145;camera_data.clip_start=.0005;camera_data.clip_end=3
scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_x=1440;scene.render.resolution_y=1100;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.filepath='//C60_Hero.png'
scene.view_settings.view_transform='AgX'
# Startup viewport: front on model, no studio floor occlusion.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_distance=.20;area.spaces.active.region_3d.view_location=(0,0,0)
            area.spaces.active.clip_start=.0001
bpy.ops.object.select_all(action='DESELECT')
floor.hide_set(True);A.select_set(True);bpy.context.view_layer.objects.active=A
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'C60_MASTER.blend'))
if '--skip-render' not in sys.argv:bpy.ops.render.render(write_still=True)
print('C60_MASTER_COMPLETE')
