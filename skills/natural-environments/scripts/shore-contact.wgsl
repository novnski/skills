// Y up. Positive signed distance in connected water, increasing offshore.
// Host supplies the actual arrival and receiver. This is a visual response.
fn shorePulse(distanceM: f32, gradientXZ: vec2f, velocityXZ: vec2f,
              reachM: f32, referenceMps: f32, exposure: f32, connected: bool) -> f32 {
  let len = length(gradientXZ);
  if (!connected || len < 0.00001 || reachM <= 0.0 || referenceMps <= 0.0) {
    return 0.0;
  }
  let inward = max(0.0, -dot(velocityXZ, gradientXZ / len));
  let strength = smoothstep(0.0, referenceMps, inward);
  let contact = 1.0 - smoothstep(0.0, reachM, abs(distanceM));
  return strength * contact * clamp(exposure, 0.0, 1.0);
}

// Pass an upstream foam history sample or a stationary rock wetness sample.
// A source is a peak coverage observed this step, not a per-frame increment.
fn shoreRetain(previous: f32, source: f32, elapsedS: f32, halfLifeS: f32) -> f32 {
  var retained = 0.0;
  if (halfLifeS > 0.0) {
    retained = previous * exp2(-max(elapsedS, 0.0) / halfLifeS);
  }
  return clamp(max(source, retained), 0.0, 1.0);
}
