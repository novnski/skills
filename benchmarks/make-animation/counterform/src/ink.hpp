// All marks are evaluated in parent-sheet coordinates. The eclipse and its
// counterproof share one engraved plate. No ink is projected from the camera.
float stroke(float d, float width, float feather = .004f) {
    return 1 - smooth(width - feather, width + feather, std::abs(d));
}
float band(float x, float w, float feather = .035f) { return stroke(x - std::floor(x + .5f), w, feather); }
const V bone{.981f, .925f, .792f}, lamp{.065f, .081f, .097f}, persimmon{.96f, .219f, .099f},
    saffron{1.f, .673f, .276f}, lapis{.100f, .271f, .767f}, navy{.047f, .112f, .239f},
    skyInk{.524f, .767f, .925f}, yellow{.943f, .889f, .497f};
V patina(V ink, float g, float pressure = 1) {
    float chalk = .22f * smooth(.39f, .91f, g) * pressure;
    return mix(ink, bone, chalk) * (1 + .06f * g);
}

V chevron(float x, float y, float g) {
    float seam = 2.04f - 1.68f * std::abs(y - .26f);
    float d = x - seam + .018f * g;
    V c = bone;
    if (d < .067f && d > -2.86f) {
        c = persimmon;
        c = mix(c, lamp, smooth(-1.74f, -1.75f, d));
        c = mix(c, saffron, stroke(d + 1.77f, .025f));
        c = mix(c, bone, stroke(d + 2.57f, .032f));
        c = mix(c, bone, .88f * band(y * 2.07f - x * .69f, .036f, .010f));
        c = mix(c, lamp, stroke(d + .19f, .013f));
    }
    float shoulder = smooth(.12f, .13f, d) * (1 - smooth(.59f, .60f, d));
    float dotfield = std::cos((x + y * .4f) * tau * 15.5f) + std::cos((y - x * .4f) * tau * 15.5f);
    c = mix(c, lamp, shoulder * smooth(.58f, .83f, dotfield) * .84f);
    c = mix(c, lamp, stroke(d - .69f, .013f));
    c = mix(c, persimmon, stroke(d - .85f, .039f));
    c = mix(c, lamp, stroke(d + 2.94f, .014f));
    return patina(c, g);
}
V eclipse(float u, float v, float g) {
    float r = length2(u, v), e = length2(u + .22f, v - .13f);
    V c = lapis;
    // A bitten ivory moon. The counter-cut steps into a bed of fine engraved rules.
    float moon = smooth(1.51f, 1.50f, e) * smooth(1.10f, 1.11f, length2(u - .20f, v + .11f));
    c = mix(c, bone, moon);
    float slip = smooth(1.25f, 1.26f, r) * (1 - smooth(1.69f, 1.70f, r)) * smooth(.09f, .10f, u + .53f * v);
    c = mix(c, skyInk, slip * band((u * .73f - v * .62f) * 17.8f, .18f, .045f));
    c = mix(c, navy, 1 - smooth(.945f, .952f, e));
    c = mix(c, yellow, 1 - smooth(.674f, .680f, e));
    // One vermilion crescent and two fine displaced pulls make the rotation legible.
    float lit = smooth(.08f, .087f, u) * smooth(.04f, .047f, v);
    c = mix(c, persimmon, lit * stroke(e - 1.172f, .099f));
    c = mix(c, skyInk, lit * stroke(e - 1.028f, .020f));
    float bottom = smooth(.14f, .15f, u) * (1 - smooth(-.12f, -.11f, v));
    c = mix(c, bone, bottom * .94f * stroke(e - 1.065f, .015f));
    c = mix(c, skyInk, stroke(r - 1.754f, .022f));
    c = mix(c, bone, stroke(r - 1.807f, .010f));
    c = mix(c, saffron, 1 - smooth(.074f, .081f, length2(u - 1.21f, v + .41f)));
    for (int i = 0; i < 3; i++)
        c = mix(c, bone, 1 - smooth(.017f, .022f, length2(u - 1.265f + .026f * i, v + .62f + .105f * i)));
    return patina(c, g, 1.16f);
}

V blanketInk(float x, float y, float g) {
    float r = length2(x, y);
    V c = mix(V{.083f, .135f, .174f}, V{.128f, .223f, .247f}, smooth(-3, 3, y));
    float d = x - (2.04f - 1.68f * std::abs(y - .26f));
    float residue = smooth(-2.84f, -2.82f, d) * (1 - smooth(.07f, .09f, d)) * smooth(2.04f, 2.7f, r);
    c = mix(c, persimmon, residue * (.065f + .32f * smooth(.06f, .47f, g)));
    c = mix(c, skyInk, .55f * (stroke(r - 1.981f, .012f) + stroke(r - 2.065f, .0075f)));
    return c * (1 + .10f * g);
}
V ink(const Scene &s, int mat, int id, float u, float v, const Pulp &pulp) {
    float g = pulp.sample(u, v);
    if (mat == 1) {
        V c = chevron(u, v, g);
        if (s.frame < 243)
            return c;
        // The in-register face is transferred where stock actually meets the
        // seated die. In the last proof the displaced lanes retain a slight drag.
        float cy = v, cut = .18f + .26f * std::sin(cy * 1.3f + .33f) + .068f * cy;
        int side = id % 2 ? -1 : 1;
        float clear = .038f + std::sqrt(std::max(0.f, .49f * .49f - (cy - .1f) * (cy - .1f)));
        float dx = -.16f - side * clear - cut + .11f * std::sin(cy * 1.8f);
        float x = u + dx * .86f, y = v;
        float r = length2(x, y);
        float landed = closure(v, side, s.frame);
        // Pigment reaches the return stock only when the local lane is almost
        // seated on the die. The earlier .80 threshold printed onto raised
        // curls while the blue source remained visible in the open seam.
        float pressure = smooth(.968f, .998f, landed) *
                         smooth(252.f + 5.4f * r, 264.f + 5.4f * r, s.frame);
        float mask = (1 - smooth(1.859f, 1.873f, r + .027f * g)) * pressure;
        c = mix(c, eclipse(x + .026f, y - .013f, g), mask * (.977f - .19f * smooth(.21f, .56f, g)));
        c = mix(c, lapis, pressure * stroke(r - 2.012f, .014f) * .85f);
        return c;
    }
    if (mat == 2) {
        V c = mix(V{.75f, .206f, .113f}, persimmon, .51f * band((u + .15f * v) * 3.27f, .168f));
        float d = u + 1.08f * std::sin(v * .81f) - .29f * v;
        c = mix(c, saffron, stroke(d + 1.22f, .225f));
        c = mix(c, bone, stroke(d + 1.61f, .033f));
        return patina(c, g, .88f);
    }
    if (mat == 3) {
        V cut = mix(V{.70f, .511f, .307f}, bone, .62f + .21f * g);
        return cut * (1 + .115f * g);
    }
    if (mat == 4)
        return eclipse(u, v, g);
    if (mat == 5)
        return patina(mix(navy, lapis, band(v * 3.2f + u * .3f, .13f) * .38f), g);
    if (mat == 7)
        return blanketInk(u, v, g);
    if (mat == 9)
        return mix(navy, skyInk, .08f + .16f * band(v * 6.2f, .11f)) * (1 + .06f * g);
    if (mat == 11) {
        V web = mix(V{.99f, .686f, .278f}, bone, stroke(v, .021f));
        web = mix(web, navy, band((u - .40f * std::abs(v)) * 3.65f, .107f));
        return patina(web, g);
    }
    if (mat == 12) {
        float r = length2(u + 2.66f, v - 1.05f);
        V c = mix(V{.269f, .368f, .410f}, navy, smooth(-.3f, 3.5f, v));
        c = mix(c, lapis, 1 - smooth(1.41f, 1.43f, r));
        c = mix(c, bone, stroke(r - 1.12f, .115f));
        c = mix(c, yellow, stroke(r - .66f, .10f));
        c = mix(c, lamp, 1 - smooth(.33f, .35f, r));
        return patina(mix(V{.191f, .280f, .312f}, c, .20f + .80f * (1 - smooth(128, 161, s.frame))), g);
    }
    float r = length2(u + .22f, v - .13f);
    return patina(mix(V{.154f, .138f, .157f}, persimmon, .83f * (1 - smooth(.85f, 2.45f, r))), g);
}
