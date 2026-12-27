// Linear RGB, one direct light. Perceptual roughness. Unit vectors point away from surface.
// Call once per light. Radiance includes distance falloff and visibility, excludes N dot L.
fn materialF0(ior: f32) -> f32 {
    let r = (ior - 1.0) / (ior + 1.0);
    return r * r;
}

fn materialFresnel(f0: vec3f, cosine: f32) -> vec3f {
    return f0 + (vec3f(1.0) - f0) * pow(clamp(1.0-cosine,0.0,1.0),5.0);
}

// Isotropic single-scatter GGX with height-correlated Smith visibility.
// For metals supply colored normal-incidence reflectance in base. Mixed coverage is approximate.
fn materialDirect(n: vec3f, v: vec3f, l: vec3f, base: vec3f, roughness: f32,
                  metalness: f32, ior: f32, radiance: vec3f) -> vec3f {
    let nv = dot(n,v);
    let nl = dot(n,l);
    if (nv <= 0.0 || nl <= 0.0) { return vec3f(0.0); }
    let h = normalize(l+v);
    let nh = clamp(dot(n,h),0.0,1.0);
    let m = clamp(metalness,0.0,1.0);
    let r = clamp(roughness,0.05,1.0);
    let alpha = r*r;
    let a2 = alpha*alpha;
    let d = 1.0-nh*nh+nh*nh*a2;
    let distribution = a2/(3.14159265*d*d);
    let visibility = 0.5 / max(1e-7,
        nl*sqrt(nv*nv*(1.0-a2)+a2) + nv*sqrt(nl*nl*(1.0-a2)+a2));
    let f = materialFresnel(mix(vec3f(materialF0(ior)),base,m),dot(v,h));
    let diffuse = (1.0-m)*(vec3f(1.0)-f)*base/3.14159265;
    return (diffuse + f*distribution*visibility)*nl*radiance;
}

// A two-sided thin sheet. No plastic clear coat. Approximate fiber sheen and diffuse backlighting.
// Use a geometrically valid normal and sample visibility toward the actual light on each side.
fn wovenDirect(normal: vec3f, v: vec3f, l: vec3f, base: vec3f, sheen: f32,
               transmission: f32, radiance: vec3f) -> vec3f {
    let n = select(-normal,normal,dot(v,normal)>=0.0);
    let nl = dot(n,l);
    let t = clamp(transmission,0.0,1.0);
    let grazing = pow(1.0-clamp(dot(n,v),0.0,1.0),4.0);
    let fuzz = clamp(sheen,0.0,1.0)*grazing;
    let front = (1.0-t)*max(nl,0.0)*mix(base,sqrt(max(base,vec3f(0.0))),fuzz);
    let back = t*max(-nl,0.0)*base;
    return (front+back)*radiance/3.14159265;
}

// Patchy water on an opaque, porous dielectric. Approximate one pass through a thin film.
// wetBody is the absorbed, darker or otherwise measured wet state, independent of film coverage.
fn wetBodyDirect(n: vec3f, filmN: vec3f, v: vec3f, l: vec3f, wetBody: vec3f,
                 roughness: f32, ior: f32, filmCoverage: f32, filmRoughness: f32,
                 radiance: vec3f) -> vec3f {
    let water = 1.333;
    let f0 = vec3f(materialF0(water));
    let enter = vec3f(1.0)-materialFresnel(f0,dot(filmN,l));
    let leave = vec3f(1.0)-materialFresnel(f0,dot(filmN,v));
    let coat = materialDirect(filmN,v,l,vec3f(0.0),filmRoughness,0.0,water,radiance);
    let beneath = materialDirect(n,v,l,wetBody,roughness,0.0,ior/water,radiance);
    let bare = materialDirect(n,v,l,wetBody,roughness,0.0,ior,radiance);
    return mix(bare,coat+enter*leave*beneath,clamp(filmCoverage,0.0,1.0));
}

// Coordinates for a continuous straight log. Positions in metres in the original uncut stock.
// x = ring coordinate, y = axial metres, z = azimuth in radians. Filter any repeated detail.
fn timberCoordinates(p: vec3f, axis: vec3f, radial: vec3f, spacing: f32) -> vec3f {
    let x = dot(p,radial);
    let y = dot(p,cross(axis,radial));
    let radius = length(vec2f(x,y));
    var theta = 0.0;
    if (radius > 0.0) { theta = atan2(y,x); }
    return vec3f(radius / max(spacing,1e-6), dot(p,axis), theta);
}
