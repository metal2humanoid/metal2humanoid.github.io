#!/usr/bin/env python
"""Render a MuJoCo robot model as a still with a transparent background.

Makes the picture beside the course introduction (assets/img/renders/bhl-humanoid.webp), which shows
the Berkeley Humanoid Lite open-source design (CC BY-SA 4.0). The transparent background lets one
file sit on both the dark and the light theme. Use the same script for the course's own humanoid
once its model is ready.

Requirements: Python 3.10+, mujoco >= 3.3, Pillow (with WebP support), numpy, and a MuJoCo XML model,
for example embodiments/berkeley-humanoid-lite/xmls/berkeley_humanoid_lite.xml from
https://github.com/hbrnetwork/metal2humanoid.

Usage:
  python tools/render-hero.py <model.xml> assets/img/renders/bhl-humanoid.webp
  python tools/render-hero.py <model.xml> <out.webp|out.png> --azimuth 140 --elevation -10 --canvas 1440x1800

Afterwards, set width, height, alt, and the caption fields under hero.image in data/course.json to
match the new file, then run `node build.js`.
"""

import argparse
import os

import mujoco
import numpy as np
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
parser.add_argument("model", help="MuJoCo XML model to render")
parser.add_argument("out", help="output image (.webp or .png)")
parser.add_argument("--azimuth", type=float, default=140, help="camera azimuth in degrees (default 140)")
parser.add_argument("--elevation", type=float, default=-10, help="camera elevation in degrees (default -10)")
parser.add_argument("--canvas", default="1440x1800", help="canvas before cropping, WIDTHxHEIGHT (default 1440x1800)")
parser.add_argument("--supersample", type=int, default=2, help="render at this multiple of the canvas (default 2)")
parser.add_argument("--margin", type=float, default=0.035, help="margin around the robot as a share of its height")
args = parser.parse_args()

out_w, out_h = (int(v) for v in args.canvas.lower().split("x"))
ss = args.supersample
width, height = out_w * ss, out_h * ss

# Same lighting as tools/render-platform.py, on a black background that the alpha mask removes.
spec = mujoco.MjSpec.from_file(args.model)
for pos, direction, diffuse in [((2, -2.5, 3), (-0.45, 0.55, -0.7), (0.75, 0.75, 0.75)),
                                ((-3, -1.5, 2), (0.7, 0.35, -0.5), (0.4, 0.4, 0.42)),
                                ((0.5, 3, 2.5), (-0.1, -0.8, -0.6), (0.35, 0.35, 0.38))]:
    spec.worldbody.add_light(pos=pos, dir=direction, diffuse=diffuse, specular=(0.15, 0.15, 0.15),
                             ambient=(0, 0, 0), type=mujoco.mjtLightType.mjLIGHT_DIRECTIONAL, castshadow=0)
spec.visual.headlight.ambient[:] = (0.38, 0.38, 0.38)
spec.visual.headlight.diffuse[:] = (0.25, 0.25, 0.25)
spec.visual.headlight.specular[:] = (0.1, 0.1, 0.1)
# No multisampling: edges are smoothed by the supersampled downscale below, together with the mask.
spec.visual.quality.offsamples = 0
visual_global = getattr(spec.visual, "global_", None) or getattr(spec.visual, "global")
visual_global.offwidth = width
visual_global.offheight = height
spec.add_texture(name="flatsky", type=mujoco.mjtTexture.mjTEXTURE_SKYBOX,
                 builtin=mujoco.mjtBuiltin.mjBUILTIN_FLAT, rgb1=(0, 0, 0), rgb2=(0, 0, 0), width=32, height=32)
model = spec.compile()
data = mujoco.MjData(model)
mujoco.mj_forward(model, data)

# Hide ground planes and frame the visible geometry.
points = []
for i in range(model.ngeom):
    if model.geom_type[i] == mujoco.mjtGeom.mjGEOM_PLANE:
        model.geom_rgba[i, 3] = 0
    elif model.geom_rgba[i, 3] > 0:
        points.append(data.geom_xpos[i] - model.geom_rbound[i])
        points.append(data.geom_xpos[i] + model.geom_rbound[i])
points = np.array(points)
low, high = points.min(0), points.max(0)

camera = mujoco.MjvCamera()
camera.type = mujoco.mjtCamera.mjCAMERA_FREE
camera.lookat[:] = (low + high) / 2
camera.distance = np.linalg.norm(high - low) * 1.15
camera.azimuth = args.azimuth
camera.elevation = args.elevation

renderer = mujoco.Renderer(model, height=height, width=width)
renderer.update_scene(data, camera=camera)
rgb = renderer.render().astype(np.float32) / 255.0
renderer.enable_segmentation_rendering()
renderer.update_scene(data, camera=camera)
mask = (renderer.render()[..., 0] >= 0).astype(np.float32)
renderer.close()

# Downscale premultiplied colour and coverage together, so edge pixels carry no background fringe.
premultiplied = (rgb * mask[..., None]).reshape(out_h, ss, out_w, ss, 3).mean(axis=(1, 3))
alpha = mask.reshape(out_h, ss, out_w, ss).mean(axis=(1, 3))
colour = np.where(alpha[..., None] > 1e-6, premultiplied / np.maximum(alpha[..., None], 1e-6), 0)
image = Image.fromarray((np.dstack([np.clip(colour, 0, 1), alpha]) * 255 + 0.5).astype(np.uint8), "RGBA")

# Crop to the robot with a uniform margin.
rows, cols = np.where(alpha > 0.004)
margin = int(round(args.margin * (rows.max() + 1 - rows.min())))
image = image.crop((max(0, cols.min() - margin), max(0, rows.min() - margin),
                    min(out_w, cols.max() + 1 + margin), min(out_h, rows.max() + 1 + margin)))

if args.out.lower().endswith(".webp"):
    image.save(args.out, "WEBP", quality=86, method=6, alpha_quality=92)
else:
    image.save(args.out)
print(f"wrote {args.out}: {image.width} x {image.height} px, {os.path.getsize(args.out)} bytes")
