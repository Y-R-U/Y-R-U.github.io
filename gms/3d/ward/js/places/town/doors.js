// While the town can be walked, the street door of every place leads into it, and only there. Gates between two places that touch stay as they are.
const OUT = { home: ['frontDoor', 'home'], ward: ['entrance', 'hospital'], station: ['entrance', 'station'], unit: ['front', 'unit'], road: ['home', 'road'], park: ['street', 'park'], bush: ['road', 'bush'] }, DROP = { home: ['street', 'works'] }, BOTH = { bush: 'Home, by the garden gate' };
export function outside(place) {
  const o = OUT[place.id]; if (!o) return place; const doors = []; for (const d of place.doors) { if (DROP[place.id]?.includes(d.id)) continue; if (d.id !== o[0]) { doors.push(d); continue; } if (BOTH[place.id]) doors.push({ ...d, way: BOTH[place.id] }); doors.push({ ...d, id: BOTH[place.id] ? d.id + '2' : d.id, to: 'town', at: o[1], text: 'Out to the street', way: 'Out to the street' }); }
  return { ...place, doors, sealed: true };
}
