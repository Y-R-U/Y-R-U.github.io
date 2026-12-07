// Sandbox property + investing (docs/SANDBOX.md §3, S10). Tuned in tools/sim/property.mjs.

// Letting: keep a room you moved out of and sublet it. You keep paying its rent; tenants pay rate × rent a night,
// less the agency fee. setup = re-lease + furnish for letting, paid once each time you list it.
export const LET = {
  rate: 2.7, fee: 0.15, find: 0.5, stay: [4, 10], issue: 0.07, bill: [1, 3], skip: 0.03, level: 8,
  setup: { studio: 600, apartment: 1300, loft: 2800, penthouse: 5600, skysuite: 10000, observatory: 17000 },
};
export const LET_TENANTS = ['Mira Sund', 'the Okafor twins', 'Dex Halloway', 'a night-shift medic', 'Juno Kask', 'a visiting courier crew', 'Priya Lenz',
  'Old Tamsin', 'a student from the Terraces', 'Rafe Corvin', 'the Ng family', 'a touring band', 'Lio Varga', 'a frame racer', 'Wen Ito'];
export const LET_ISSUES = ['The shower flooded the floor below', 'A tenant\'s frame scuffed the walls', 'The window seal needed a fix', 'The link rig blew a fuse',
  'Neighbours complained about the music', 'A broken door panel', 'The heater ran all night', 'The tenant lost the key card'];

// Venue shares: 10% steps up to 30%. Each step you already own adds `prem` to the next step's price; selling pays `sell` of the
// current price. profit = cr a day for the whole venue at an average day; the day's trade factor moves it.
export const SHARE = { step: 0.1, max: 0.3, prem: 0.08, sell: 0.85, event: 0.12, eventMul: 1.5, sd: 0.25 };
export const SHARE_VENUES = {
  socket: { name: 'The Socket', where: 'Aurum Plaza', value: 36000, profit: 1300, level: 10, perk: 0.1, perkWhat: 'taste-feeds and booth charging',
    events: ['Rain on Tin live night', 'a courier league meet-up', 'Booth Three\'s birthday'] },
  salon: { name: 'Lacquer frame salon', where: 'Brightline', value: 24000, profit: 860, level: 12, perk: 0.1, perkWhat: 'paint, decals and face plates',
    events: ['a colour drop', 'a racing-livery weekend', 'a stylist showcase'] },
  showroom: { name: 'Nexus Frames showroom', where: 'Aurum Plaza', value: 60000, profit: 2100, level: 15, perk: 0.05, perkWhat: 'frames, kits and parts',
    events: ['a new frame launch', 'a trade-in fair', 'a parts clearance'] },
};

// The Exchange: fictional tickers. Hourly log-step = drift (only on lived hours, see property.js) + vol·z; news is a rare jump.
export const EX = { fee: 0.01, feeMin: 2, driftDay: 0.002, news: 0.012, jump: [0.06, 0.16], hist: 72, level: 6, maxSteps: 24 * 14, floor: 0.15, ceil: 6 };
export const TICKERS = [
  { id: 'HLT', name: 'Halcyon Transit', sector: 'Monorail and relays', p0: 48, vol: 0.006,
    news: ['Monorail ridership hits a record', 'A relay outage strands the Boulevard'] },
  { id: 'LRG', name: 'Lullaby Rest Group', sector: 'Capsule hotels', p0: 22, vol: 0.009,
    news: ['Linkday bookings beat forecasts', 'Rent caps proposed for capsule hotels'] },
  { id: 'KSF', name: 'Kessler Frameworks', sector: 'Frame makers', p0: 126, vol: 0.014,
    news: ['Kessler lands a big fleet order', 'A recall on Kessler servo packs'] },
  { id: 'NWS', name: 'Neonwell Signs', sector: 'Neon and holo signage', p0: 14, vol: 0.016,
    news: ['Neonwell wins the Boulevard relight', 'A rival undercuts Neonwell on holo panels'] },
  { id: 'PFL', name: 'Pell Freight Lines', sector: 'Cargo and couriers', p0: 67, vol: 0.011,
    news: ['Pell Freight opens new Portside lanes', 'Courier strike slows Pell Freight'] },
  { id: 'TGW', name: 'Terrace Greenworks', sector: 'Vertical farms', p0: 35, vol: 0.008,
    news: ['Bumper harvest on the Terraces', 'Blight hits a Greenworks tower'] },
];
export const TICKER = Object.fromEntries(TICKERS.map((t) => [t.id, t]));

// lived-time budget for property income while Unlinked or asleep, like bots and the kiosk
export const PROP_AWAY_CAP = 360;
