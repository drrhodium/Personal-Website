import bpy,os
R=os.path.dirname(os.path.abspath(__file__));bpy.ops.wm.open_mainfile(filepath=R+'/hangar-refined.blend')
s=bpy.context.scene;s.cycles.samples=32;s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=85;s.render.filepath=R+'/../public/hangar/desk-loading.jpg';bpy.ops.render.render(write_still=True)
