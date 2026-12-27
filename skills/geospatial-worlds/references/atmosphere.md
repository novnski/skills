# One sky across terrain and renderer

## Frames and time

Record latitude, longitude, ellipsoid height, instant with explicit time zone, axes and north. Keep a double-precision world anchor even when rendering a small local scene. Separate positions, which include translation, from directions, which only rotate. Rebase camera, shadow origins, clouds, fog and picking together.

The [Three Geospatial atmosphere](https://github.com/takram-design-engineering/three-geospatial/blob/b012ad06d858fc035d88aacfd73f092f93c994e4/packages/atmosphere/README.md) expects an Earth-fixed frame in metres. Keep the host scene in a consistent local frame and adapt it at the boundary. For lat φ and lon λ in radians, use the following basis in ECEF.

```text
east  = (-sin λ, cos λ, 0)
north = (-sin φ cos λ, -sin φ sin λ, cos φ)
up    = ( cos φ cos λ,  cos φ sin λ, sin φ)
local direction = (dot(d,east), dot(d,north), dot(d,up))
```

For local ENU to a right-handed Y-up scene one possible mapping is (east, up, −north). Apply it once. A Three.js astronomy function returning an ECEF direction toward the sun needs the local rotation before driving a local light. For a Blender or Angelo Sun, align the light's emitting local −Z with the direction the rays travel. Check a vertical metre stick. At elevation 45° the level-ground shadow is 1 m long opposite the sun's horizontal bearing.

## Choose who lights the surface

- In a browser choose the post-process lighting path or the direct light and sky probe path intentionally. The former needs the expected depth and normals, including correct reverse or logarithmic depth handling. The latter approximates illumination over a local scene. Check diffuse white and polished metal with each contribution toggled. Avoid applying a sun or aerial perspective twice.
- In Blender and Angelo reproduce the intended solar direction, sky luminance and distance falloff with native world, Sun and volume controls. Retain the ephemeris, exposure and comparison images. The WebGL or WebGPU effect itself does not transfer through GLB.
- Treat cloud shadow, atmospheric transmittance and visible cloud radiance as distinct. The [cloud stack](https://github.com/takram-design-engineering/three-geospatial/blob/b012ad06d858fc035d88aacfd73f092f93c994e4/packages/clouds/README.md) uses shadow maps, layered coverage and temporal reconstruction. Test after a camera jump, fast reversal and origin shift. Discard invalid history. Verify a cloud shadow crosses both the ground and the receiver on the same clock.
- Start with clear air. Verify ground scale, horizon and the direction of shadows. Add haze at two known distances, then clouds. Test dawn, noon, a high viewpoint, a low valley and a close silhouette before tuning the grade. A distant layer moving with the camera often signals an origin mismatch. Compare depth, visibility and exposure separately.
