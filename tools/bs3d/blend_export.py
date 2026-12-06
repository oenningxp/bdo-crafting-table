# Run by the "Black Spirit model" workflow inside Blender (blender -b file.blend --python this -- outdir):
# prints what the file has (meshes, armatures, animations, materials), renders preview pictures,
# and exports public/models/black-spirit.glb (with every animation the file has).
import bpy, sys, os, math, json
out = sys.argv[sys.argv.index("--") + 1]
os.makedirs(out, exist_ok=True)
rep = {"blender": bpy.app.version_string, "objects": [], "actions": [], "materials": [], "images": []}
for o in bpy.data.objects:
    d = {"name": o.name, "type": o.type, "parent": o.parent.name if o.parent else None, "dims": [round(x, 3) for x in o.dimensions]}
    if o.type == "MESH":
        d["verts"] = len(o.data.vertices); d["faces"] = len(o.data.polygons)
        d["modifiers"] = [m.type for m in o.modifiers]; d["shape_keys"] = [k.name for k in o.data.shape_keys.key_blocks] if o.data.shape_keys else []
        d["vgroups"] = len(o.vertex_groups)
    if o.type == "ARMATURE":
        d["bones"] = [b.name for b in o.data.bones]
    if o.animation_data and o.animation_data.action:
        d["action"] = o.animation_data.action.name
    rep["objects"].append(d)
for a in bpy.data.actions:
    rep["actions"].append({"name": a.name, "frames": [round(x) for x in a.frame_range], "users": a.users})
for m in bpy.data.materials:
    rep["materials"].append(m.name)
for i in bpy.data.images:
    rep["images"].append({"name": i.name, "size": list(i.size), "packed": bool(i.packed_file), "path": i.filepath})
sc = bpy.context.scene
rep["frames"] = [sc.frame_start, sc.frame_end, sc.render.fps]
print("REPORT " + json.dumps(rep))
with open(os.path.join(out, "report.json"), "w") as f:
    json.dump(rep, f, indent=1)

# preview renders: camera looking at the whole model from 4 sides (Workbench = no GPU needed)
meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.visible_get()]
if meshes:
    from mathutils import Vector
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    c, size = (lo + hi) / 2, max((hi - lo).length, 0.01)
    cam_data = bpy.data.cameras.new("PreviewCam"); cam = bpy.data.objects.new("PreviewCam", cam_data); sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.engine = "BLENDER_WORKBENCH"
    try:
        sc.display.shading.light = "STUDIO"; sc.display.shading.color_type = "TEXTURE"
    except Exception: pass
    sc.render.resolution_x = sc.render.resolution_y = 512
    sc.render.film_transparent = True
    for i, ang in enumerate([0, 90, 180, 270]):
        a = math.radians(ang)
        cam.location = c + Vector((math.sin(a) * size * 1.4, -math.cos(a) * size * 1.4, size * 0.25))
        cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = os.path.join(out, f"preview-{ang}.png")
        bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam)

glb = os.path.join(out, "black-spirit.glb")
bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", export_animations=True, export_apply=True,
                          export_yup=True, export_texcoords=True, export_normals=True, export_materials="EXPORT")
print("GLB", os.path.getsize(glb))
