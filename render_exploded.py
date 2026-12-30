import bpy
from mathutils import Vector
from pathlib import Path
d=Path(bpy.data.filepath).parent
scene=bpy.context.scene
# Explode for illustration only. Never save these temporary poses into the editable master.
for o in bpy.data.objects:
    n=o.name
    if n=='Shell_A' or n=='Label_A' or n.startswith('Internal_rib_A'):
        o.location.x-=.056; o.location.z+=.028
    elif n=='Shell_B' or n=='Label_B' or n.startswith('Internal_rib_B') or n.startswith('Screw_'):
        o.location.x+=.056; o.location.z-=.022
    elif n.startswith('SlipSheet_A'):o.location.z+=.007
    elif n.startswith('SlipSheet_B'):o.location.z-=.007
# Camera almost front-facing with a downward perspective; front and rear shells flank the actual mechanism.
cam=scene.camera
cam.location=(.040,-.105,.29);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=.265
bpy.data.objects['Studio floor'].location.z=-.036
# Add a gentle light over the exposed black tape, without blowing out the labels.
for obj in bpy.data.objects:
    if obj.type=='LIGHT':obj.data.energy*=.98
scene.render.resolution_x=1700;scene.render.resolution_y=1180;scene.render.resolution_percentage=100
scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.filepath=str(d/'C60_Exploded.png')
bpy.ops.render.render(write_still=True)
print('EXPLODED_RENDER_COMPLETE')
