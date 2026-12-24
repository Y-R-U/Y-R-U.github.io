let s = 1234567;
export const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
export const reseed = (n) => { s = (n | 0) || 1; };
export const range = (a) => a[0] + (a[1] - a[0]) * rnd();
