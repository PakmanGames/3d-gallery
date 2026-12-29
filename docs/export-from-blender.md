# Export a piece from Blender

Use this guide to build a model that fits the museum and to export it as one `.glb` file.
It is written for Blender 5.3.
`museum stage`, which PR2 adds, turns that file into the encrypted copy that visitors see.

## Build to fit the limits

The limits are `LIMITS.piece` in [`src/shared/limits.ts`](../src/shared/limits.ts), with one set for an `object` and one for a `diorama`.
No real model exists yet, so build each one to fit them.
PR5 and PR6 test the limits on real phones and may still lower them.

Staging never changes geometry, so only you can fix a triangle or draw-call problem.
Decimate a mesh that has too many triangles.
Each material on each object costs one draw call.
Join objects that share materials.
A transparent material costs two draw calls unless its **Backface Culling** is on.

## Export

1. Choose **File > Export > glTF 2.0**.
2. Set every option in the table below.
3. Turn on **Remember Export Settings**, so that the `.blend` file keeps them.
4. Export to a folder outside this repo, and keep the exact file.
5. Run `pnpm museum measure <file.glb>` and read each line that says `PROBLEM`.
6. Read the `lights` and `extensions` rows too, because `measure` lists them and does not judge them.
   Staging will refuse a sun (`directional`) over 50, a point or spot light over 100, and a transmission material (`KHR_materials_transmission`).

| Panel | Option | Value | In a script |
| --- | --- | --- | --- |
| Top | Format | glTF Binary (.glb) | `export_format="GLB"` |
| Include | Limit to: Renderable Objects | On | `use_renderable=True` |
| Include | Limit to: Active Scene | On | `use_active_scene=True` |
| Include | Custom Properties | Off | `export_extras=False` |
| Include | Cameras | Off | `export_cameras=False` |
| Include | Punctual Lights | On | `export_lights=True` |
| Transform | +Y Up | On | `export_yup=True` |
| Data > Scene Graph | GPU Instances | Off | `export_gpu_instances=False` |
| Data > Mesh | Apply Modifiers | On | `export_apply=True` |
| Data > Material | Images | Automatic | `export_image_format="AUTO"` |
| Data > Lighting | Lighting Mode | Unitless | `export_import_convert_lighting_mode="COMPAT"` |
| Data | Draco Compression | Off | `export_draco_mesh_compression_enable=False` |
| Data | Meshopt Compression | Off | `export_meshopt_compression_enable=False` |
| Animation | Animation | On | `export_animations=True` |

`pnpm cubes` reads the last column of this table, so the placeholder cubes are always exported with these settings.

Lighting Mode matters most.
The default, Standard, writes a 1000 W point light as 54,351, and the museum would show it as pure white.
Unitless writes 79.6.

GPU Instances stays off because `measure` counts an instanced mesh once, however many copies the model shows.

`measure` reads the export as it is.
Staging later shrinks each texture to the limit and compresses the file, so a problem with file bytes, GPU bytes, or texture side can disappear there.

## What does not survive export

| In Blender | In the file | Do this instead |
| --- | --- | --- |
| World colour or HDRI | Nothing, with no warning | Model the backdrop as a mesh that is open toward the viewer, and give it an emissive material. |
| Procedural texture | A plain white material | Bake it to an image texture. |
| Area light | Nothing | Bake its light into the textures, or use a point, spot, or sun light. |
| Fog or another volume | A solid box that hides what is inside it | Delete it. |
| Hair particles | Nothing | Convert the hair to a mesh. |
| Grease Pencil | Nothing | Convert it to a mesh. |
| Shape keys on a mesh with a modifier other than Armature | The mesh without its shape keys | Apply the modifier by hand before you add shape keys. |
| Compositor effects, bloom, and depth of field | Nothing | Leave them out of the look. |

Bake the light of a diorama into its textures.
Baked light keeps soft shadows, area lights, and World light.

## What staging refuses

- A model over any limit for its kind, measured after compression.
- Glass, which is any material with **Transmission** above 0.
  Use a transparent material with **Alpha** below 1.
- A sun over 50, or a point or spot light over 100.
  Such a number means that Lighting Mode was left on Standard.
- A file that needs a glTF extension that three.js cannot load, or that the glTF validator rejects.

Staging removes names, custom properties, cameras, and animations.
Version 1 of the museum shows each piece in its rest pose, and `measure` lists the clips so that you can decide whether one is worth playing.
