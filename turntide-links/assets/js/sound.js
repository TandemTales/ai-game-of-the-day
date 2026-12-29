// The top of the fairway projects 1:1 onto Links' yard chart. Positive y on
// that chart points towards the camera. Heights are measured from the turf.
(() => {
  'use strict';
  const elevation = .969, sin = Math.sin(elevation), cos = Math.cos(elevation);
  const horizon = [
    [67, 68], [654, 65], [83, 73], [638, 71],
    [122, 101], [99, 87], [133, 98], [588, 83],
    [620, 91], [81, 93], [90, 98], [155, 165],
    [374, 81], [136, 83], [102, 101], [618, 89],
    [108, 95], [571, 98], [643, 72], [355, 94]
  ];
  const mooring = { post: [237,590,590], orchard: [238,792,688], mill: [235,724,628],
    flats: [242,662,610], station: [261,678,621], chapel: [225,684,615],
    paddle: [231,704,592], buoy: [234,645,586], lighter: [0,790,900],
    pontoon: [0,780,850], raft: [0,765,746] };
  const landmarkNames = Object.keys(mooring).slice(0, 5);
  function placement(hole) {
    const id = hole.id, zone = (id - 1) >> 2;
    const [x,y] = horizon[id - 1];
    const name = landmarkNames[zone];
    const scale = [.202,.176,.191,.201,.221][zone] * (id === 12 ? 1.4 : 1);
    const lot = {name, x, y, scale, angle: .48};
    const chapel = id === 1 ? {name: 'chapel', x:350.5, y:215.5, scale:.163, angle:0} : null;
    return { zone, lot, chapel };
  }
  window.TL.Sound = {elevation, sin, cos, mooring, placement, landmarkNames};
})();
