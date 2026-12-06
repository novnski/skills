// The slat with the three under-sheet tendons unloads first. Neighbouring
// paper lanes inherit this same stroke with a propagation delay down the cut.
constexpr int driver = 11;
float downstroke(float slat, float frame) {
    float start = 227.f + std::abs(slat - driver) * 1.23f;
    return smooth(start, start + 21.f, frame);
}
float closure(float y, int side, float frame) {
    float distance = std::abs(y + .65f);
    float lag = 1.7f + 3.3f * distance + (side > 0 ? 9.f : 0.f) + 5.f * smooth(.4f, 1.9f, distance);
    float local = frame - lag;
    return .71f * downstroke(driver, local) + .29f * downstroke(driver, local - 10.f);
}
