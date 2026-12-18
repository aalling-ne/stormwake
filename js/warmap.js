'use strict';
// ---------------------------------------------------------------------------
// War map: the Merrow-Kessel theater, drawn from data in the game's palette.
// World units run 200 x 120, north up; from Act IV the Nordmark adds the
// fjord country north of y = 0, up to y = -64. A view picks a window and a scale
// (pixels per unit) for the 400 x 240 scene canvas. The base picture (relief,
// water, roads, rail, the Kessel line, who holds what, labels) is painted
// once per view and front, then scenes draw animated arrows, routes and
// markers over it.
// ---------------------------------------------------------------------------

const SCENE_W = 400, SCENE_H = 240;

const THEATER = {
  land: [
    [200, 93],
    [193, 94], [186, 96], [179, 97], [173, 100], [168, 103], [162, 104], [157, 102], [152, 99], [146, 97], [140, 98],
    [133, 97], [126, 98], [118, 96], [111, 97], [104, 96], [98, 97], [92, 98], [89, 99.5], [87, 98], [83, 96.5],
    [78, 97], [73, 99],
    [70, 103], [67, 107], [64, 111], [61, 112], [58, 109], [56, 104], [54, 99], [51, 95], [47, 91],
    [43, 86], [40, 80], [37, 74], [34, 68], [31, 62], [29, 56], [28, 50], [29, 44], [26, 38], [27, 32], [24, 26],
    [26, 20], [23, 14], [25, 8], [28, 4],
    // the Nordmark: up the west coast, into Skarnfjord and out again
    [27, -2], [29, -8], [27, -14], [29, -19], [31, -23.2],
    [40, -23.8], [48, -24.2], [55, -24.6], [59, -25.1], [63, -24.6], [69, -23.9], [74, -23.4], [77.5, -23.6], [78.6, -24.6],
    [77.5, -25.6], [73, -26], [67, -26.4], [62, -26.4], [59, -25.8], [55, -26.6], [48, -27.6], [40, -28.6], [32, -29.6],
    // the northern coast, and the Tann peninsula
    [30, -34], [33, -39], [38, -43], [45, -46], [54, -48], [64, -49], [76, -50], [88, -50.5], [100, -50], [107, -51],
    [111, -54], [113, -58], [116, -60], [119, -58.5], [120, -54], [123, -51], [134, -50.5], [146, -51.5], [160, -52.5],
    [176, -52], [190, -53], [200, -53],
  ],
  islands: [
    [[41, 103], [45, 101], [48, 104], [47, 108], [43, 110], [40, 107]],
    [[33, 108], [36, 107], [38, 110], [35, 113], [32, 111]],
    [[48, 113], [50, 112], [51.5, 114], [49, 115.5]],
  ],
  lakes: [
    [[112, 26], [117, 23], [123, 24], [126, 28], [122, 31], [118, 34], [114, 33], [111, 30]],
    // Lake Vessa, frozen
    [[112, -16], [118, -14.5], [126, -15], [133, -18], [134, -24], [130, -29], [122, -30], [115, -27], [111, -22]],
  ],
  rivers: [
    [[117, 35], [115, 40], [112, 45], [108, 50], [105, 56], [101, 62], [97, 68], [94, 74], [92, 80], [90, 86], [89, 92], [88.5, 98]],
    [[60, 8], [55, 16], [50, 22], [44, 26], [36, 30], [27, 33]],
    [[160, 52], [156, 62], [150, 72], [146, 82], [144, 90], [145, 97.5]],
    [[190, 30], [182, 22], [176, 14], [170, 6], [166, 0]],
    // the Mittel canal, climbing to Vossberg through its locks
    [[140, 28], [148, 24], [156, 20.5], [163, 17.5], [170, 14.5], [174, 13]],
  ],
  roads: [
    [[60, 106], [61, 100], [64, 95], [70, 91], [78, 89], [86, 87], [90, 86], [98, 87], [108, 88], [120, 89], [132, 90], [144, 91], [150, 91.5], [156, 92]],
    [[86, 87], [83, 81], [80, 76], [75, 70], [71, 65]],
    [[156, 92], [158, 80], [162, 68], [168, 56], [172, 46], [176, 40]],
    [[132, 90], [130, 80], [128, 72], [124, 60], [118, 50], [114, 44]],
    [[64, 95], [52, 86], [44, 76], [40, 66], [38, 56], [38, 48]],
    [[56, 22], [70, 26], [84, 28], [98, 29]],
    [[98, 29], [108, 20], [126, 12], [150, 9], [174, 13]],
    // the Nordmark: to the Grauwald, along the front, north to Ulmen and Tann
    [[174, 13], [168, 4], [164, -4], [162, -12]],
    [[162, -12], [150, -16], [138, -13], [124, -11], [110, -14], [96, -18], [86, -20], [79, -23]],
    [[79, -23], [88, -29], [98, -36], [106, -44], [112, -51], [115, -56]],
    [[98, -36], [120, -38], [150, -40]],
  ],
  rail: [
    [[174, 13], [158, 15], [142, 15], [128, 17], [108, 22], [98, 29], [92, 36], [88, 44]],
    [[157, 93], [166, 84], [176, 74], [190, 66], [200, 62]],
    // the Ashfield spur, from the tunnel at Kessel Deep down to the line
    [[66, 12], [62, 16], [58.5, 21], [58, 28], [60.5, 35], [64, 42]],
    // Vossberg north to Nordheim
    [[174, 13], [170, 0], [165, -12], [158, -26], [150, -40]],
    // Nordheim to the capital, and the ring railway round Hohenwacht
    [[150, -40], [158, -42], [164, -43.4], [170.5, -44]],
    [[176, -49.5], [179.6, -48.3], [181.4, -45.6], [181.4, -42.4], [179.6, -39.7], [176, -38.5], [172.4, -39.7], [170.6, -42.4], [170.6, -45.6], [172.4, -48.3], [176, -49.5]],
    [[179.6, -48.3], [184, -51]],
  ],
  kessel: [[28, 47], [40, 46], [52, 45], [64, 44], [76, 46], [88, 44], [100, 42], [110, 43], [122, 44], [134, 41], [146, 40], [158, 42], [170, 41], [184, 38], [200, 37]],
  // elevation bumps: cx, cy, rx, ry, height
  hills: [[66, 11, 14, 7, 0.42], [110, 26, 52, 17, 0.55], [152, 20, 30, 14, 0.45], [70, 30, 24, 12, 0.32], [186, 14, 18, 12, 0.35], [178, 72, 20, 14, 0.22], [120, 66, 16, 9, 0.12],
    [150, -32, 40, 16, 0.55], [100, -40, 24, 10, 0.4], [168, -10, 16, 8, 0.45], [60, -36, 22, 10, 0.4], [90, -12, 18, 8, 0.3]],
  places: {
    harrow:    { x: 156, y: 92, name: 'Harrow Field', kind: 'airbase', lab: [5, -10, 'left'] },
    merrow:    { x: 62, y: 106, name: 'Cape Merrow', kind: 'cape', lab: [8, 9, 'left'] },
    holloway:  { x: 90, y: 86, name: 'Holloway', kind: 'bridge', lab: [-4, -12, 'right'] },
    cinder:    { x: 80, y: 76, name: 'Cinder Flats', kind: 'depot', lab: [5, -4, 'left'] },
    greywater: { x: 71, y: 65, name: 'Greywater', kind: 'airfield', lab: [6, -4, 'left'] },
    lessing:   { x: 128, y: 72, name: 'Lessing', kind: 'town', lab: [5, -4, 'left'] },
    brennick:  { x: 165, y: 62, name: 'Brennick', kind: 'town', lab: [5, -4, 'left'] },
    ansel:     { x: 186, y: 92, name: 'Port Ansel', kind: 'town', lab: [0, 5, 'center'] },
    ashfield:  { x: 56, y: 22, name: 'Ashfield', kind: 'town', lab: [0, -11, 'center'] },
    corran:    { x: 117, y: 34.5, name: 'Corran dam', kind: 'dam', lab: [5, 0, 'left'] },
    yard:      { x: 98, y: 29, name: 'Kessel yard', kind: 'yard', lab: [-5, -10, 'right'] },
    vossberg:  { x: 174, y: 13, name: 'Vossberg', kind: 'works', lab: [0, 5, 'center'] },
    hagen:     { x: 147, y: 9.4, name: 'Hagen Pass', kind: 'pass', lab: [0, -10, 'center'] },
    deep:      { x: 66, y: 12, name: 'Kessel Deep', kind: 'tunnel', lab: [6, -4, 'left'] },
    velmar:    { x: 58.5, y: 10, name: 'Velmar dam', kind: 'dam', lab: [-5, -4, 'right'] },
    tarn:      { x: 114, y: 40, name: 'Tarn crossing', kind: 'bridge', lab: [5, -4, 'left'], min: 3 },
    halden:    { x: 109, y: 34, name: 'Halden', kind: 'town', lab: [-4, -4, 'right'], min: 3 },
    grau:      { x: 106.5, y: 28, name: 'Grau', kind: 'airfield', lab: [0, -10, 'center'], min: 3 },
    warden:    { x: 114.5, y: 21.5, name: 'The Warden', kind: 'gun', lab: [5, -4, 'left'], min: 3, early: true },
    // Act III, around Vossberg: close-up maps only, and only when a shot lists them (show)
    leuna:     { x: 189, y: 17, name: 'Leuna', kind: 'works', lab: [0, 5, 'center'], min: 3, opt: true },
    eyrie:     { x: 151, y: 3.5, name: 'The Eyrie', kind: 'airfield', lab: [7, -4, 'left'], min: 3, opt: true },
    mittel:    { x: 156, y: 20.5, name: 'Mittel locks', kind: 'dam', lab: [-6, -4, 'right'], min: 3, opt: true },
    orlen:     { x: 125, y: 14, name: 'Orlen plain', kind: 'area', lab: [0, -4, 'center'], min: 3, opt: true },
    ammer:     { x: 135.5, y: 6.5, name: 'Ammer woods', kind: 'area', lab: [-4, -4, 'right'], min: 3, opt: true },
    undercroft:{ x: 164, y: 5, name: 'Undercroft', kind: 'tunnel', lab: [0, 5, 'center'], min: 3, opt: true },
    hohen:     { x: 171.5, y: 8, name: 'Hohenbrücke', kind: 'bridge', lab: [6, -4, 'left'], min: 3, opt: true },
    // Act IV, the Nordmark
    archive:   { x: 162, y: -12, name: 'Black Archive', kind: 'tunnel', lab: [-6, -4, 'right'] },
    vessa:     { x: 122.5, y: -22.5, name: 'Lake Vessa', kind: 'area', lab: [0, -4, 'center'] },
    nordheim:  { x: 150, y: -40, name: 'Nordheim', kind: 'town', lab: [5, -4, 'left'] },
    skarnvik:  { x: 77, y: -24.4, name: 'Skarnvik', kind: 'town', lab: [5, -9, 'left'], min: 2.5 },
    skarn:     { x: 81, y: -21, name: 'Skarn line', kind: 'gun', lab: [5, -2, 'left'], min: 2.5 },
    narrows:   { x: 59.5, y: -25.4, name: 'The narrows', kind: 'light', lab: [0, 6, 'center'], min: 3.5 },
    northlight:{ x: 41, y: -42, name: 'Northlight chain', kind: 'radar', lab: [6, -4, 'left'], min: 2.5 },
    ulmen:     { x: 98, y: -36, name: 'Ulmen', kind: 'works', lab: [6, -4, 'left'] },
    tann:      { x: 116, y: -57, name: 'Tann', kind: 'works', lab: [7, -4, 'left'] },
    // Act V: the road to the capital
    hohenwacht:{ x: 176, y: -44, name: 'Hohenwacht', kind: 'capital', lab: [7, -4, 'left'] },
    falkenhorst:{ x: 158, y: -45, name: 'Falkenhorst', kind: 'airfield', lab: [-7, -4, 'right'], min: 3, opt: true },
    sturmhaven:{ x: 184, y: -51, name: 'Sturmhaven', kind: 'town', lab: [-5, -4, 'right'], min: 3 },
    vorn:      { x: 165, y: -37, name: 'Vorn dams', kind: 'dam', lab: [-6, -4, 'right'], min: 3, opt: true },
    wacht:     { x: 176.5, y: -44.5, name: 'The Wacht', kind: 'works', lab: [0, 6, 'center'], min: 3, opt: true },
  },
  // big lettering: x, y (world), text, colour, minimum scale, maximum scale
  regions: [
    [120, 4, 'THE DIRECTORATE', '#c75b26', 0, 2, 'south'],
    [176, 79, 'THE REPUBLIC', '#b9b3a0', 0, 2],
    [150, 24, 'KESSEL HIGHLANDS', '#977650', 0, 5],
    [118, 108, 'GULF OF HARROW', '#5f7c79', 0, 9],
    [70, 113.6, 'SALTLINE CHANNEL', '#5f7c79', 4, 9],
    [40, 99, 'SALT ISLES', '#4a6769', 4, 9],
    [66, -40, 'THE NORDMARK', '#c75b26', 0, 4],
    [72, -58, 'NORTHERN SEA', '#5f7c79', 0, 5],
    [42, -32, 'SKARNFJORD', '#5f7c79', 3.5, 9],
  ],
};

// Ground the Directorate holds, per stage of the war. Each zone is a list of
// polygons; the north side stops at the Kessel line.
const DIR_NORTH = [[0, -64], [200, -64], ...THEATER.kessel.slice().reverse(), [0, 47]];
// Act IV: the north (the Nordmark line, from the head of Skarnfjord past Lake
// Vessa) and the western group's ground along the coast
const NORTH_WEST_END = [[82, -18], [70, -17], [60, -16], [52, -16], [0, -16]];
const NORTH_A = [[0, -64], [200, -64], [200, -2], [190, -3], [180, 1], [170, -1], [160, -3], [150, -4], [140, -8], [134, -12],
  [126, -12.5], [114, -12.5], [104, -14], [92, -16], ...NORTH_WEST_END];
const NORTH_B = [[0, -64], [200, -64], [200, -8], [190, -10], [178, -12], [170, -18], [160, -19], [148, -16], [134, -14.5],
  [126, -14], [114, -14], [104, -15], [92, -16], ...NORTH_WEST_END];
const NORTH_C = [[0, -64], [200, -64], [200, -8], [190, -10], [178, -12], [170, -18], [160, -19], [148, -17], [140, -22],
  [137, -30], [127, -34.5], [115, -33.5], [108, -26], [104, -17], [92, -16], ...NORTH_WEST_END];
const NORTH_D = [[0, -64], [200, -64], [200, -8], [190, -11], [178, -15], [168, -22], [156, -26], [146, -27], [138, -33],
  [126, -38.5], [112, -38.5], [104, -32], [94, -31], [86, -30], [80, -28], [74, -27.5], [62, -27.6], [52, -28.6], [40, -30], [0, -30]];
const WEST_A = [[0, -16.5], [52, -16.5], [52, -8], [47, 0], [45, 10], [47, 20], [45, 30], [38, 36], [0, 38]];
const WEST_B = [[0, -16.5], [52, -16.5], [52, -8], [47, 0], [45, 10], [47, 20], [45, 30], [48, 40], [54, 50], [64, 56], [74, 58],
  [80, 63], [78, 70], [70, 73], [58, 72], [46, 68], [38, 62], [0, 62]];
const WEST_C = [[0, -16.5], [52, -16.5], [52, -8], [47, 0], [45, 10], [47, 20], [45, 30], [47, 40], [56, 44.5], [66, 44.5], [76, 46.5],
  [88, 44.5], [96, 43], [98, 48], [90, 56], [82, 60], [80, 66], [78, 70], [70, 73], [58, 72], [46, 68], [38, 62], [0, 62]];
// Act V. The top edge (north of the coast, so only the land it crosses shows)
// with the Sturmhaven beachhead cut out of it; the line south of the capital;
// and, late on, the pocket round Hohenwacht.
const CAP_LINE_A = [[200, -30], [192, -33], [184, -36.5], [176, -39], [168, -42.5], [162, -46.5], [155, -48],
  [147, -46.5], [138, -43], [128, -41.5], [116, -41], [106, -43], [96, -45], [84, -45.5], [70, -44.5], [58, -42], [48, -38.5], [40, -35], [0, -35]];
const CAP_A = [[0, -64], [200, -64], ...CAP_LINE_A];
const CAP_A_SH = [[0, -64], [178, -64], [178, -53], [179.5, -50.5], [183, -49.2], [187, -49.6], [189.5, -51.2], [190, -53], [190, -64], [200, -64], ...CAP_LINE_A];
const CAP_B = [[0, -64], [176.5, -64], [176.5, -53], [178, -48.6], [183, -47.2], [189, -47.8], [192.5, -50.5], [193, -53], [193, -64], [200, -64],
  [200, -40], [192, -41.5], [186, -41], [180, -38.6], [174, -38.2], [168, -41], [164, -45.5], [160, -49], [152, -50], [140, -48],
  [128, -46], [116, -45], [104, -46.5], [92, -48], [80, -48], [68, -47], [56, -45], [46, -41], [38, -37], [0, -37]];
const CAP_POCKET = [[167.5, -44], [168.5, -48], [171.5, -51], [176, -51.5], [180.5, -50.5], [183.5, -47.5], [184.5, -43.5], [182.5, -39.8],
  [178, -37.8], [173, -38.2], [169.5, -40.5]];
const CAP_WEST = [[0, -64], [120, -64], [118, -56], [112, -52], [104, -50.5], [92, -50], [80, -49.5], [66, -48.5], [54, -46.5],
  [45, -43], [38, -38], [0, -38]];
const CAP_POCKET2 = [[170, -44.5], [171.5, -48], [175.5, -49.6], [179.5, -48.6], [181.8, -45.5], [181.2, -41.8], [178, -39.8], [173.5, -40], [170.8, -42]];
const FRONTS = {
  stalemate: [DIR_NORTH],
  invasion: [DIR_NORTH, [[36, 60], [52, 57], [70, 58], [82, 63], [88, 72], [88, 82], [85, 90], [76, 94], [70, 99], [68, 112], [52, 112], [44, 92], [34, 74]]],
  // after Greywater: the beachhead squeezed back onto the cape
  pocket: [DIR_NORTH, [[42, 88], [50, 86], [58, 88], [66, 92], [72, 97], [70, 103], [67, 107], [64, 111], [61, 112], [52, 112], [46, 100]]],
  kessel: [DIR_NORTH],
  vossberg: [[[0, -64], [200, -64], [200, 30], [180, 30], [160, 24], [140, 24], [124, 20], [100, 18], [80, 22], [60, 30], [40, 34], [0, 34]]],
  // Iron Tide: their last offensive bulging south across the Orlen plain for Halden
  irontide: [[[0, -64], [200, -64], [200, 30], [180, 30], [160, 24], [140, 24], [128, 23], [121, 22.5], [114, 24], [110, 29.5], [106, 28.5], [103, 22], [100, 18], [80, 22], [60, 30], [40, 34], [0, 34]]],
  // Vossberg Falls: the city cut off in a pocket, the 3rd Airborne on the bridge north of it
  ring: [
    [[0, -64], [200, -64], [200, 4], [184, 3.5], [168, 2], [150, 2], [130, 4], [110, 9], [96, 12], [80, 18], [60, 26], [40, 32], [0, 32]],
    [[168.5, 10.5], [171.5, 9.2], [176, 9.2], [179, 11], [179.5, 14.5], [177, 17.5], [172, 18], [168.5, 15.5]],
  ],
  // Act IV. The Directorate holds the Nordmark behind its line from the head of
  // Skarnfjord to Lake Vessa and on east; the western group holds the coast
  // west of Ashfield, and in the middle of the act strikes south for Greywater
  // and then north-east for the Kessel yard.
  north0: [NORTH_A, WEST_A],
  north1: [NORTH_B, WEST_B],    // the Archive taken; Greywater fallen
  north2: [NORTH_C, WEST_B],    // the 2nd Armored across Lake Vessa
  north3: [NORTH_C, WEST_C],    // the western group on the old Kessel line
  north4: [NORTH_D, WEST_C],    // the Skarn line broken; the road to Ulmen open
  // Act V: the road to Hohenwacht
  cap1: [CAP_A, WEST_C],                        // Nordheim and Falkenhorst taken
  cap2: [CAP_A_SH, WEST_C],                     // the Marines ashore at Sturmhaven
  cap3: [CAP_B, WEST_C],                        // the ring railway cut
  cap4: [CAP_POCKET, CAP_WEST, WEST_C],         // the capital all but surrounded
  cap5: [CAP_POCKET2, WEST_C],                  // the last of the city
  cap6: [],                                     // the war is over
};
// fronts after the Kessel line broke: no trench line drawn
const LATE_FRONTS = ['vossberg', 'irontide', 'ring', 'north0', 'north1', 'north2', 'north3', 'north4', 'cap1', 'cap2', 'cap3', 'cap4', 'cap5', 'cap6'];
const NORTH_FRONTS = ['north0', 'north1', 'north2', 'north3', 'north4', 'cap1', 'cap2', 'cap3', 'cap4', 'cap5', 'cap6'];

const MAP_VIEWS = {
  theater: { x: 0, y: 0, s: 2 },
  south: { x: 33, y: 57, s: 4 },
  kessel: { x: 68, y: 4, s: 4 },
  vossberg: { x: 100, y: 0, s: 4 },
  highlands: { x: 133, y: 0, s: 6 },
  city: { x: 154, y: 0, s: 10 },
  ashfield: { x: 26, y: 0, s: 4 },
  // Act IV
  north: { x: 0, y: -62, s: 2 },
  grauwald: { x: 100, y: -36, s: 4 },
  nordmark: { x: 48, y: -62, s: 3.5 },
  fjord: { x: 26, y: -50, s: 5 },
  // Act V
  capital: { x: 100, y: -58, s: 4 },
  hohen: { x: 134, y: -62, s: 6 },     // the capital close up, the coast at the top
  ring: { x: 159, y: -54.5, s: 12 },   // the ring railway round Hohenwacht
  vorn: { x: 144, y: -51, s: 10 },     // the Vorn valley, south-west of the capital
};

const WarMap = (() => {
  const cache = new Map();

  // 2D value noise
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  function vnoise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(h2(ix, iy), h2(ix + 1, iy), u), lerp(h2(ix, iy + 1), h2(ix + 1, iy + 1), u), v);
  }
  const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;

  function height(x, y) {
    let h = 0.12 + fbm(x * 0.07, y * 0.07) * 0.22, hill = 0;
    for (const [cx, cy, rx, ry, a] of THEATER.hills) {
      const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      hill += a * Math.exp(-d * 1.8);
    }
    const ridge = 1 - Math.abs(vnoise(x * 0.16, y * 0.16) * 2 - 1);
    return h + hill * (0.65 + ridge * 0.7);
  }

  // colour ramp by height: lowland olive, upland mud, high ground ash
  const RAMP = [[0.0, [66, 79, 46]], [0.3, [82, 94, 54]], [0.48, [102, 76, 52]], [0.68, [125, 95, 63]], [0.9, [151, 118, 80]], [1.2, [160, 156, 141]]];
  function ramp(h) {
    for (let i = 1; i < RAMP.length; i++) {
      if (h <= RAMP[i][0]) {
        const [a, ca] = RAMP[i - 1], [b, cb] = RAMP[i], t = (h - a) / (b - a);
        return [lerp(ca[0], cb[0], t), lerp(ca[1], cb[1], t), lerp(ca[2], cb[2], t)];
      }
    }
    return RAMP[RAMP.length - 1][1].slice();
  }

  // fill a polygon into a mask, a scanline at a time
  function fillMask(mask, poly, view, val = 1) {
    const n = poly.length;
    for (let py = 0; py < SCENE_H; py++) {
      const wy = view.y + (py + 0.5) / view.s, xs = [];
      for (let i = 0; i < n; i++) {
        const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % n];
        if ((y1 <= wy) !== (y2 <= wy)) xs.push(x1 + (wy - y1) / (y2 - y1) * (x2 - x1));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const a = Math.max(0, Math.ceil((xs[k] - view.x) * view.s - 0.5));
        const b = Math.min(SCENE_W - 1, Math.floor((xs[k + 1] - view.x) * view.s - 0.5));
        for (let px = a; px <= b; px++) mask[py * SCENE_W + px] = val;
      }
    }
  }

  // city-block distance (in pixels) from every pixel to the nearest land pixel
  function distance(land) {
    const W = SCENE_W, Hh = SCENE_H, d = new Float32Array(W * Hh);
    for (let i = 0; i < d.length; i++) d[i] = land[i] ? 0 : 1e6;
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (x > 0) d[i] = Math.min(d[i], d[i - 1] + 1);
      if (y > 0) d[i] = Math.min(d[i], d[i - W] + 1);
    }
    for (let y = Hh - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
      const i = y * W + x;
      if (x < W - 1) d[i] = Math.min(d[i], d[i + 1] + 1);
      if (y < Hh - 1) d[i] = Math.min(d[i], d[i + W] + 1);
    }
    return d;
  }

  const P = (view, x, y) => [Math.round((x - view.x) * view.s), Math.round((y - view.y) * view.s)];

  // 1px Bresenham line with an optional dash pattern [on, off]
  function line(g, x0, y0, x1, y1, col, w = 1, dash, phase = 0) {
    g.fillStyle = col;
    let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy, n = phase;
    for (;;) {
      if (!dash || (n % (dash[0] + dash[1])) < dash[0]) g.fillRect(x0 - (w >> 1), y0 - (w >> 1), w, w);
      n++;
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
    return n;
  }
  function polyline(g, view, pts, col, w = 1, dash, phase = 0) {
    let n = phase;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = P(view, ...pts[i - 1]), [x1, y1] = P(view, ...pts[i]);
      n = line(g, x0, y0, x1, y1, col, w, dash, n);
    }
  }

  function render(viewId, front, show) {
    // opt: only when the shot lists it; early: gone once the Kessel line broke
    const shown = (id, p) => (!p.opt || (show && show.includes(id))) && !(p.early && LATE_FRONTS.includes(front));
    const view = MAP_VIEWS[viewId], s = view.s;
    const c = document.createElement('canvas');
    c.width = SCENE_W; c.height = SCENE_H;
    const g = c.getContext('2d', { willReadFrequently: true });
    const N = SCENE_W * SCENE_H;
    const land = new Uint8Array(N), zone = new Uint8Array(N);
    fillMask(land, THEATER.land, view);
    for (const p of THEATER.islands) fillMask(land, p, view);
    for (const p of THEATER.lakes) fillMask(land, p, view, 0);
    for (const p of FRONTS[front] || []) fillMask(zone, p, view);
    const dist = distance(land);
    const lake = new Uint8Array(N);
    for (const p of THEATER.lakes) fillMask(lake, p, view);

    const img = g.createImageData(SCENE_W, SCENE_H), px = img.data;
    const e = 0.6;
    for (let y = 0; y < SCENE_H; y++) {
      for (let x = 0; x < SCENE_W; x++) {
        const i = y * SCENE_W + x, wx = view.x + (x + 0.5) / s, wy = view.y + (y + 0.5) / s;
        let r, gg, b;
        if (land[i]) {
          const h = height(wx, wy);
          [r, gg, b] = ramp(h);
          // hillshade, light from the north-west
          const sh = clamp(1 + (height(wx - e, wy - e) - height(wx + e, wy + e)) * 5.5, 0.55, 1.5);
          // farm fields across the southern lowlands
          if (wy > 60 && h < 0.42) {
            const cx = Math.floor(wx / 2.6 + Math.floor(wy / 1.7) * 0.37), cy = Math.floor(wy / 1.7);
            const f = h2(cx, cy);
            if (f < 0.3) { r += 18; gg += 14; b += 4; } else if (f < 0.5) { r += 10; gg -= 4; b -= 6; } else if (f > 0.85) { r -= 8; gg -= 8; b -= 6; }
          }
          // the Nordmark lies under snow, deeper and whiter the further north
          if (wy < 0) {
            const t = Math.min(0.92, clamp(-wy / 12, 0, 1) * (0.62 + clamp(h, 0, 1) * 0.4));
            r = lerp(r, 192, t); gg = lerp(gg, 196, t); b = lerp(b, 190, t);
          }
          // woods (dark pine on the snow up north)
          const wood = fbm(wx * 0.18 + 40, wy * 0.18);
          if (wood > (wy < 0 ? 0.67 : 0.62) && h < 0.55) {
            if (wy < 0) { r = lerp(r, 52, 0.5); gg = lerp(gg, 66, 0.5); b = lerp(b, 56, 0.5); }
            else { r = r * 0.62; gg = gg * 0.72; b = b * 0.6; }
          }
          // the cinder flats: grey, burnt ground
          const cf = Math.hypot(wx - 80, (wy - 77) * 1.3);
          if (cf < 6) { const t = 1 - cf / 6; r = lerp(r, 92, t * 0.8); gg = lerp(gg, 93, t * 0.8); b = lerp(b, 85, t * 0.8); }
          r *= sh; gg *= sh; b *= sh;
          // land next to the sea gets a pale beach edge
          if (!lake[i] && ((x > 0 && !land[i - 1]) || (x < SCENE_W - 1 && !land[i + 1]) || (y > 0 && !land[i - SCENE_W]) || (y < SCENE_H - 1 && !land[i + SCENE_W]))) { r = 176; gg = 145; b = 95; }
          // Directorate ground: diagonal hatching
          if (zone[i] && (x + y) % 4 === 0) { r = 126; gg = 47; b = 27; }
        } else {
          const dd = dist[i] / s;
          if (lake[i] && wy < 0) {
            // frozen: pale ice with dark cracks
            r = 132; gg = 152; b = 156;
            const k = vnoise(wx * 1.3, wy * 1.3);
            if (Math.abs(k - 0.5) < 0.03) { r = 88; gg = 108; b = 116; } else if (h2(x >> 1, y >> 1) < 0.08) { r += 16; gg += 16; b += 14; }
          } else if (lake[i]) { r = 44; gg = 68; b = 76; }
          else if (dd <= 0.6) { r = 95; gg = 124; b = 121; }
          else if (dd < 3) { r = 56; gg = 84; b = 90; }
          else if (dd < 7) { r = 44; gg = 68; b = 76; }
          else if (dd < 14) { r = 34; gg = 53; b = 62; }
          else { r = 26; gg = 40; b = 48; }
          // wave flecks in open water
          if (dd > 3 && h2(x >> 2, y) < 0.035 && (x & 3) < 2) { r += 14; gg += 18; b += 18; }
        }
        const o = i * 4;
        px[o] = clamp(r, 0, 255); px[o + 1] = clamp(gg, 0, 255); px[o + 2] = clamp(b, 0, 255); px[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    pixelize(g, SCENE_W, SCENE_H, { dither: 16 });

    // edge of the Directorate's ground: a dotted rust line
    g.fillStyle = '#a3421f';
    for (let y = 1; y < SCENE_H - 1; y++) for (let x = 1; x < SCENE_W - 1; x++) {
      const i = y * SCENE_W + x;
      if (zone[i] && land[i] && (!zone[i + 1] || !zone[i - 1] || !zone[i + SCENE_W] || !zone[i - SCENE_W]) && (x + y) % 3) g.fillRect(x, y, 1, 1);
    }

    // grid
    const step = 20;
    g.fillStyle = '#1b1d1a';
    for (let gx = Math.ceil(view.x / step) * step; (gx - view.x) * s < SCENE_W; gx += step) {
      const x = Math.round((gx - view.x) * s);
      for (let y = 0; y < SCENE_H; y += 4) g.fillRect(x, y, 1, 1);
    }
    for (let gy = Math.ceil(view.y / step) * step; (gy - view.y) * s < SCENE_H; gy += step) {
      const y = Math.round((gy - view.y) * s);
      for (let x = 0; x < SCENE_W; x += 4) g.fillRect(x, y, 1, 1);
    }

    // rivers, roads, rail
    const rw = s >= 4 ? 2 : 1;
    for (const r of THEATER.rivers) polyline(g, view, r, '#4a6769', rw);
    for (const r of THEATER.roads) polyline(g, view, r, '#b9b3a0', 1, s >= 4 ? [3, 1] : [2, 1]);
    for (const r of THEATER.rail) {
      polyline(g, view, r, '#1b1d1a', 1);
      if (s >= 4) {
        for (let i = 1; i < r.length; i++) {
          const [x0, y0] = P(view, ...r[i - 1]), [x1, y1] = P(view, ...r[i]);
          const len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
          for (let t = 0; t < len; t += 4) {
            const x = x0 + (x1 - x0) * t / len, y = y0 + (y1 - y0) * t / len;
            line(g, Math.round(x - nx * 1.5), Math.round(y - ny * 1.5), Math.round(x + nx * 1.5), Math.round(y + ny * 1.5), '#1b1d1a');
          }
        }
      }
    }
    // the Kessel line: trench line with teeth facing south
    if (!LATE_FRONTS.includes(front)) {
      polyline(g, view, THEATER.kessel, '#0e0f0d', s >= 4 ? 3 : 2);
      const k = THEATER.kessel;
      for (let i = 1; i < k.length; i++) {
        const [x0, y0] = P(view, ...k[i - 1]), [x1, y1] = P(view, ...k[i]);
        const len = Math.hypot(x1 - x0, y1 - y0);
        for (let t = 2; t < len; t += 6) {
          const x = Math.round(x0 + (x1 - x0) * t / len), y = Math.round(y0 + (y1 - y0) * t / len);
          g.fillStyle = '#0e0f0d'; g.fillRect(x, y, 1, s >= 4 ? 4 : 3);
        }
      }
    } else {
      // broken: only stretches of it remain
      THEATER.kessel.forEach((p, i, k) => { if (i && i % 3 !== 0) polyline(g, view, [k[i - 1], p], '#292b27', 2, [2, 3]); });
    }

    // place markers
    for (const [id, p] of Object.entries(THEATER.places)) {
      if ((p.min && s < p.min) || !shown(id, p)) continue;   // small places only show on the close-up maps
      const [x, y] = P(view, p.x, p.y);
      if (x < -20 || y < -20 || x > SCENE_W + 20 || y > SCENE_H + 20) continue;
      const theirs = zoneAt(front, p.x, p.y);
      drawPlace(g, p.kind, x, y, theirs);
    }
    // labels
    for (const [id, p] of Object.entries(THEATER.places)) {
      if ((p.kind === 'cape' && s < 3) || (p.min && s < p.min) || !shown(id, p)) continue;
      const [x, y] = P(view, p.x, p.y);
      if (x < -60 || y < -20 || x > SCENE_W + 60 || y > SCENE_H + 20) continue;
      const theirs = zoneAt(front, p.x, p.y);
      const col = id === 'harrow' ? '#e3c24e' : theirs ? '#e08236' : '#d3cbb4';
      const text = p.name.toUpperCase(), w = Font.width(text);
      const lx = x + p.lab[0] - (p.lab[2] === 'center' ? w / 2 : p.lab[2] === 'right' ? w : 0);
      if (lx < 2 || lx + w > SCENE_W - 2 || y + p.lab[1] < 2 || y + p.lab[1] > SCENE_H - 10) continue;
      Font.draw(g, text, x + p.lab[0], y + p.lab[1], col, { align: p.lab[2] });
    }
    for (const [wx, wy, text, col, min, max, only] of THEATER.regions) {
      if (s < min || s > max || (only === 'south' && NORTH_FRONTS.includes(front))) continue;
      const [x, y] = P(view, wx, wy);
      if (x < -80 || y < -10 || x > SCENE_W + 80 || y > SCENE_H) continue;
      Font.draw(g, text, x, y, col, { align: 'center' });
    }
    if (!LATE_FRONTS.includes(front)) {
      const [kx, ky] = P(view, 66, 49);
      if (kx > 0 && kx < SCENE_W - 30 && ky > 0 && ky < SCENE_H - 10) Font.draw(g, 'KESSEL LINE', kx, ky, '#a09c8d');
    }

    // frame, north arrow, scale bar
    g.fillStyle = '#0e0f0d'; g.fillRect(0, 0, SCENE_W, 1); g.fillRect(0, SCENE_H - 1, SCENE_W, 1); g.fillRect(0, 0, 1, SCENE_H); g.fillRect(SCENE_W - 1, 0, 1, SCENE_H);
    const nx = SCENE_W - 14, ny = SCENE_H - 30;
    g.fillStyle = '#d3cbb4';
    for (let i = 0; i < 6; i++) g.fillRect(nx - (i >> 1), ny + i, 1 + (i >> 1) * 2, 1);
    g.fillStyle = '#88867b'; g.fillRect(nx, ny + 6, 1, 8);
    Font.draw(g, 'N', nx, ny - 10, '#d3cbb4', { align: 'center' });
    // one world unit is 2.5 km: the bar is 40 px either way
    const km = s >= 4 ? 25 : 50, bar = km / 2.5 * s, bx = SCENE_W - 30 - bar;
    g.fillStyle = '#0e0f0d'; g.fillRect(bx - 1, SCENE_H - 11, bar + 2, 4);
    g.fillStyle = '#d3cbb4'; g.fillRect(bx, SCENE_H - 10, bar / 2, 2);
    g.fillStyle = '#88867b'; g.fillRect(bx + bar / 2, SCENE_H - 10, bar / 2, 2);
    Font.draw(g, km + ' KM', bx, SCENE_H - 21, '#a09c8d');
    return c;
  }

  function zoneAt(front, x, y) {
    for (const p of FRONTS[front] || []) {
      let inside = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [xi, yi] = p[i], [xj, yj] = p[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  }

  function drawPlace(g, kind, x, y, theirs) {
    const ink = '#0e0f0d', col = theirs ? '#c75b26' : '#d3cbb4';
    const box = (bx, by, w, h, c) => { g.fillStyle = ink; g.fillRect(bx - 1, by - 1, w + 2, h + 2); g.fillStyle = c; g.fillRect(bx, by, w, h); };
    switch (kind) {
      case 'airbase':
      case 'airfield': {
        const c = kind === 'airbase' ? '#e3c24e' : col;
        g.fillStyle = ink; g.fillRect(x - 5, y - 2, 11, 5); g.fillRect(x - 2, y - 5, 5, 11);
        g.fillStyle = c; g.fillRect(x - 4, y - 1, 9, 3); g.fillRect(x - 1, y - 4, 3, 9);
        break;
      }
      case 'town': box(x - 1, y - 1, 3, 3, col); break;
      case 'depot': box(x - 2, y - 2, 2, 2, col); box(x + 1, y - 1, 2, 2, col); box(x - 1, y + 1, 2, 2, col); break;
      case 'bridge': g.fillStyle = ink; g.fillRect(x - 3, y - 2, 7, 5); g.fillStyle = col; g.fillRect(x - 2, y - 1, 5, 1); g.fillRect(x - 2, y + 1, 5, 1); break;
      case 'dam': box(x - 3, y - 1, 7, 2, '#a09c8d'); break;
      case 'pass': box(x - 4, y - 2, 3, 4, '#88867b'); box(x + 2, y - 2, 3, 4, '#88867b'); g.fillStyle = col; g.fillRect(x - 1, y, 3, 1); break;
      case 'yard': box(x - 3, y - 2, 7, 4, '#88867b'); g.fillStyle = ink; g.fillRect(x - 3, y - 1, 7, 1); g.fillRect(x - 3, y + 1, 7, 1); break;
      case 'tunnel': box(x - 3, y - 2, 7, 5, '#88867b'); g.fillStyle = ink; g.fillRect(x - 1, y - 1, 3, 4); break;
      case 'gun':
        box(x - 3, y - 1, 6, 4, col);
        g.fillStyle = ink; g.fillRect(x - 1, y - 6, 3, 6); g.fillStyle = col; g.fillRect(x, y - 5, 1, 5);
        break;
      case 'radar':
        box(x - 1, y - 1, 3, 4, col);
        g.fillStyle = ink; g.fillRect(x - 4, y - 5, 9, 3); g.fillStyle = col; g.fillRect(x - 3, y - 4, 7, 1);
        break;
      case 'light':
        box(x - 1, y - 3, 3, 6, col);
        g.fillStyle = '#efb055'; g.fillRect(x, y - 2, 1, 1);
        break;
      case 'capital':
        // a walled square with the seat of government in it
        box(x - 4, y - 4, 9, 9, col);
        g.fillStyle = ink; g.fillRect(x - 2, y - 2, 5, 5);
        g.fillStyle = '#e3c24e'; g.fillRect(x - 1, y - 1, 3, 3);
        break;
      case 'works':
        box(x - 4, y - 2, 9, 4, col);
        g.fillStyle = ink; for (let i = 0; i < 3; i++) g.fillRect(x - 4 + i * 3, y - 4, 1, 2);
        g.fillStyle = col; for (let i = 0; i < 3; i++) g.fillRect(x - 3 + i * 3, y - 3, 2, 1);
        break;
    }
  }

  return {
    P, line, polyline, zoneAt,
    base(viewId, front, show) {
      const key = viewId + '|' + front + '|' + (show || []).join(',');
      if (!cache.has(key)) cache.set(key, render(viewId, front, show));
      return cache.get(key);
    },
    // world point of a named place
    at(id) { const p = THEATER.places[id]; return [p.x, p.y]; },
  };
})();
