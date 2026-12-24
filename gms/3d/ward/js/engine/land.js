// How high the ground is in the place the player is in. stage.js sets it from the place; indoors it is 0 everywhere.
// Rules, light on corners and everything that is worked out stay flat: heights there count from the ground. Only what is drawn is lifted by land.at(x, z).
const zero = () => 0;
export const land = { at: zero, get flat() { return land.at === zero; }, set(f) { land.at = f || zero; } };
