"""Small, reproducible Blender 5.1 workshop for rigid animated arcade models."""
import bpy
import bmesh
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi, radians

ROOT = Path(__file__).resolve().parents[2]
BUILD = ROOT / '.wrangler' / 'models'
BUILD.mkdir(parents=True, exist_ok=True)


def color(hexcode):
    return tuple(((int(hexcode[i:i+2], 16)/255 + .055)/1.055)**2.4 for i in (0, 2, 4)) + (1,)


class Model:
    def __init__(self, name):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.name = name
        self.scene = bpy.context.scene
        self.parts = []
        self.bones = {'Root': (0, 0, 0)}
        self.keys = {}
        self.active = 'Root'
        self.scene.render.fps = 24
        self.scene.frame_end = 49
        self.scene.world = bpy.data.worlds.new('Hangar')
        self.scene.world.color = (.28, .32, .42)

    def material(self, name, tint, metal=.35, rough=.36, glow=0):
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get('Principled BSDF')
        mat.diffuse_color = color(tint)
        for key, value in [('Base Color', color(tint)), ('Metallic', metal), ('Roughness', rough),
                           ('Emission Color', color(tint)), ('Emission Strength', glow)]:
            bsdf.inputs[key].default_value = value
        mat['emit'] = glow
        return mat

    def bone(self, name, pivot, keys):
        self.active = name
        self.bones[name] = pivot
        self.keys[name] = keys

    def mesh(self, name, mat, verts, faces, bevel=0, smooth=False):
        data = bpy.data.meshes.new(name)
        data.from_pydata(verts, [], faces)
        bm = bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        if bevel:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2,
                            affect='EDGES', clamp_overlap=True)
        bm.to_mesh(data)
        bm.free()
        data.update()
        data.materials.append(mat)
        obj = bpy.data.objects.new(name, data)
        self.scene.collection.objects.link(obj)
        if smooth:
            for p in data.polygons:
                p.use_smooth = True
        group = obj.vertex_groups.new(name=self.active)
        group.add(list(range(len(data.vertices))), 1, 'REPLACE')
        self.parts.append(obj)
        return obj

    def loft(self, name, mat, rings, bevel=0, smooth=False):
        n = len(rings[0])
        top = (len(rings)-1)*n
        faces = [tuple(range(n)), tuple(range(top, top+n))]
        for j in range(0, top, n):
            for i in range(n):
                a, b = j+i, j+(i+1)%n
                faces.append((a, b, b+n, a+n))
        return self.mesh(name, mat, [v for ring in rings for v in ring], faces, bevel, smooth)

    def oval(self, name, mat, rings, sides=16, smooth=True):
        # Each cross-section is (horizontal center, longitudinal station, height, radii).
        angles = [i*2*pi/sides for i in range(sides)]
        return self.loft(name, mat, [[(x+w*cos(t), y, z+h*sin(t)) for t in angles]
                                     for x,y,z,w,h in rings], smooth=smooth)

    def gem(self, name, mat, xyz, size, sides=16, smooth=True):
        x,y,z = xyz
        w,d,h = size
        steps = [a*pi/10 for a in range(-4,5)]
        return self.oval(name, mat, [(x,y+d*sin(a),z,w*cos(a),h*cos(a))
                                     for a in [-1.55]+steps+[1.55]], sides, smooth)

    def rig(self):
        arm = bpy.data.armatures.new(self.name)
        rig = bpy.data.objects.new(self.name, arm)
        self.scene.collection.objects.link(rig)
        bpy.context.view_layer.objects.active = rig
        rig.show_in_front = True
        arm.display_type = 'STICK'
        bpy.ops.object.mode_set(mode='EDIT')
        for name, pivot in self.bones.items():
            bone = arm.edit_bones.new(name)
            bone.head = pivot
            bone.tail = Vector(pivot) + Vector((0, 40, 0))
            if name != 'Root':
                bone.parent = arm.edit_bones['Root']
        bpy.ops.object.mode_set(mode='OBJECT')
        for obj in self.parts:
            obj.parent = rig
            obj.modifiers.new('Pilot', 'ARMATURE').object = rig
        for name, keys in self.keys.items():
            bone = rig.pose.bones[name]
            bone.rotation_mode = 'XYZ'
            for frame, rot, loc in keys:
                bone.rotation_euler = tuple(map(radians, rot))
                bone.location = loc
                bone.keyframe_insert('location', frame=frame)
                bone.keyframe_insert('rotation_euler', frame=frame)
        rig.animation_data.action.name = self.name + ' • flight'
        self.scene.frame_set(1)
        self.armature = rig

    def studio(self, span=620, render=False):
        scene = self.scene
        scene.render.engine = 'CYCLES'
        scene.cycles.samples = 12
        scene.cycles.use_denoising = True
        scene.render.resolution_x = 608
        scene.render.resolution_y = 528
        scene.render.resolution_percentage = 100
        scene.render.film_transparent = True
        for name, xyz, power, tint in [
            ('Key', (-.65, .6, 1.1), 55, 'fff1d9'), ('Fill', (.8, -.35, .72), 29, 'acdfff'),
            ('Rim', (.2, -.74, -.32), 16, '65baff'), ('Side', (-1, -.5, .16), 22, 'ffc99e')]:
            lamp = bpy.data.lights.new(name, 'AREA')
            lamp.energy = span**2 * power / 4.1
            lamp.shape = 'DISK'
            lamp.size = span * .66
            lamp.color = color(tint)[:3]
            obj = bpy.data.objects.new(name, lamp)
            scene.collection.objects.link(obj)
            obj.location = Vector(xyz)*span
            obj.rotation_euler = (-obj.location).to_track_quat('-Z','Y').to_euler()
        camera = bpy.data.cameras.new('Turnaround')
        camera.type = 'ORTHO'
        camera.ortho_scale = span
        camera.clip_end = span * 8
        obj = bpy.data.objects.new('Turnaround', camera)
        scene.collection.objects.link(obj)
        scene.camera = obj
        for view, axis in [('top',(0,0,1)),('profile',(-1,0,0)),('front',(0,1,0)),
                           ('rear',(0,-1,0)),('beauty',(-.47,.85,.63))]:
            obj.location = Vector(axis).normalized() * span * 2
            obj.rotation_euler = (-obj.location).to_track_quat('-Z','Y').to_euler() if view!='top' else (0,0,0)
            if render:
                scene.render.filepath = str(BUILD / (self.name+'-'+view+'.png'))
                bpy.ops.render.render(write_still=True)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.context.preferences.filepaths.file_preview_type = 'NONE'
        bpy.ops.wm.save_as_mainfile(filepath=str(BUILD / (self.name+'.blend')), compress=True)

    def export(self, folder):
        # Collapse the studio materials into vertex paint and two surface types.
        # One skin and one draw per surface regardless of armor panel count.
        neutral = self.material('Flight alloys', 'ffffff', .22, .37)
        light = self.material('Luminous glass', 'ffffff', .12, .2)
        bpy.ops.object.select_all(action='DESELECT')
        for part in self.parts:
            data = part.data
            mat = data.materials[0]
            attr = data.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
            attr.data.foreach_set('color',list(mat.diffuse_color)*len(data.vertices))
            data.materials[0] = light if mat['emit'] else neutral
            part.select_set(True)
        bpy.context.view_layer.objects.active = self.parts[0]
        bpy.ops.object.join()
        bpy.context.object.name = 'Hull'
        self.armature.select_set(True)
        target = ROOT / folder / (self.name+'.glb')
        target.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.export_scene.gltf(filepath=str(target), use_selection=True,
            export_format='GLB', export_animations=True, export_frame_step=4,
            export_vertex_color='ACTIVE', export_yup=True, export_texcoords=False)
