(() => {
  'use strict';
  const TL = window.TL = window.TL || {};
  const point = (x, y) => ({ x, y });
  const ground = (x, y, w, h, kind = 'turf') => ({ x, y, w, h, kind });
  const rail = (x, y, w, h, kind, height) => ({ x, y, w, h, kind, height });
  const ternGreen = ground(384, 180, 213, 104);
  const ternElbow = ground(385, 249, 70, 94);
  const wardenGreen = ground(471, 148, 158, 84);
  const leeGreen = ground(144, 297, 170, 65);
  const bellBerth = ground(446, 111, 67, 68, 'quay');

  TL.holes = [
    {
      id: 1, name: 'Bellhouse Bank', par: 4, tee: point(148, 235), cup: point(553, 208),
      stamp: point(475, 142), requirement: 'Bank rail',
      hint: 'Ring the brass rail along the far edge with a putt. Then play around the bellhouse to the flag.',
      land: [ground(78, 150, 205, 154), ground(170, 95, 363, 208), ground(456, 131, 187, 146),
        ground(111, 284, 147, 37, 'quay'), ground(458, 116, 81, 35, 'sand')],
      rails: [rail(202, 100, 298, 10, 'bank', 27), rail(327, 165, 47, 101, 'wall', 60)]
    },
    {
      id: 2, name: 'The Dune Lip', par: 3, tee: point(188, 227), cup: point(540, 223),
      stamp: point(432, 196), requirement: 'Clear the lip',
      hint: 'Chip over the pale dune lip. The far slope feeds the ball toward the green.',
      land: [ground(78, 170, 195, 122), ground(159, 129, 222, 183), ground(306, 147, 218, 156, 'sand'),
        ground(412, 136, 181, 161), ground(516, 162, 132, 116), ground(131, 279, 127, 39, 'quay')],
      rails: [rail(310, 147, 15, 156, 'lip', 10)],
      slope: { x: 333, y: 152, w: 145, h: 144, dx: 0.8, dy: 0.12 }
    },
    {
      id: 3, name: 'Pilot’s Pontoon', par: 4, tee: point(142, 226), cup: point(548, 199),
      stamp: point(385, 186), requirement: 'Work the paddle',
      hint: 'Hit the striped paddle from shore. A ball resting on the pontoon rides with it when the water transfers.',
      land: [ground(75, 170, 211, 128), ground(178, 118, 103, 87), ground(210, 119, 274, 39, 'quay'),
        ground(431, 126, 157, 156), ground(488, 157, 155, 117), ground(412, 248, 87, 45, 'sand')],
      rails: [], paddle: point(250, 226), deck: { x: 266, y: 204, w: 101, h: 45, dx: 76, dy: -37 }
    },
    {
      id: 4, name: 'Ferry Sound', par: 4, tee: point(156, 241), teeOnDeck: true, cup: point(565, 222),
      stamp: point(371, 142), requirement: 'Chart a passage', passageX: 355,
      hint: 'Roll east across a marked crossing on the high quay or low sandbar. The paddle drains a high inner basin to expose the sandbar.',
      land: [ground(75, 174, 174, 123), ground(187, 128, 67, 119), ground(214, 126, 293, 42, 'quay'),
        ground(451, 137, 109, 141), ground(498, 161, 153, 122), ground(453, 257, 71, 42, 'sand')],
      rails: [], paddle: point(206, 182), deck: { x: 133, y: 221, w: 92, h: 46, dx: 71, dy: -38 },
      sandbar: ground(244, 224, 216, 45, 'sand')
    },
    {
      id: 5, island: 'Orchard Steps', name: 'Windfall Return', par: 4,
      tee: point(128, 277), cup: point(506, 139), stamp: point(433, 205),
      requirement: 'Climb the return ramp',
      hint: 'Putt east through the stone ramp. Its curved exit feeds the middle terrace. From there, turn uphill to the flag.',
      land: [ground(66, 232, 192, 104), ground(140, 207, 113, 89),
        ground(238, 241, 146, 57, 'quay'), ground(363, 193, 128, 113),
        ground(406, 148, 108, 91), ground(455, 100, 163, 99),
        ground(466, 240, 42, 38, 'sand')],
      rails: [], ramp: ground(245, 245, 125, 48, 'quay')
    },
    {
      id: 6, island: 'Orchard Steps', name: 'The Cider Lighter', par: 4,
      tee: point(137, 307), cup: point(553, 125), stamp: point(365, 202),
      requirement: 'Land on the raised barge',
      hint: 'Float the fruit barge into the gap with the paddle. When it is high, chip onto its deck and come to rest aboard.',
      land: [ground(65, 255, 179, 102), ground(122, 196, 119, 117),
        ground(201, 261, 49, 54, 'quay'), ground(445, 140, 99, 87),
        ground(481, 87, 151, 95), ground(517, 166, 89, 41, 'sand')],
      rails: [], paddle: point(176, 258), barge: true,
      deck: { x: 224, y: 281, w: 106, h: 56, dx: 86, dy: -97 }
    },
    {
      id: 7, island: 'Orchard Steps', name: 'Twin Spillways', par: 3,
      tee: point(569, 151), cup: point(180, 296), stamp: point(379, 230),
      requirement: 'Stop a backspin chip between chutes',
      hint: 'Use the orchard’s loaner backspin wedge. Chip southwest and stop on the narrow green between the two spillways, then carry the second chute.',
      land: [ground(474, 101, 167, 119), ground(430, 146, 129, 98),
        ground(278, 164, 206, 143), ground(205, 204, 123, 107),
        ground(96, 243, 153, 104), ground(218, 299, 70, 31, 'sand')],
      rails: [], spinGreen: ground(351, 178, 55, 115),
      chutes: [ground(310, 164, 41, 143, 'water'), ground(406, 164, 42, 143, 'water')]
    },
    {
      id: 8, island: 'Orchard Steps', name: 'Pippin Sluice', par: 5,
      tee: point(135, 124), cup: point(575, 271), stamp: point(344, 252),
      requirement: 'Putt from the exposed islet',
      hint: 'Hit the paddle to feed the upper pool. If it arrives full, drain it first. Chip to the exposed lower islet, then putt east to open the landing.',
      land: [ground(65, 86, 193, 98), ground(115, 151, 151, 46),
        ground(170, 171, 78, 38, 'quay'), ground(421, 242, 110, 38, 'quay'),
        ground(489, 212, 159, 111), ground(532, 187, 85, 48),
        ground(493, 297, 61, 34, 'sand')],
      rails: [], paddle: point(184, 155), islet: ground(260, 218, 171, 65)
    },
    {
      id: 9, island: 'Tinwhistle Mill', name: 'Stillwheel Bank', par: 4,
      tee: point(136, 232), cup: point(556, 251), stamp: point(404, 249),
      requirement: 'Bank a putt through the spoke',
      hint: 'Putt northeast into the brass bank. On the same stroke, send the rebound east through the open spoke of the stopped wheel.',
      land: [ground(65, 179, 136, 116), ground(128, 106, 196, 159),
        ground(203, 97, 128, 48, 'quay'), ground(287, 153, 100, 107),
        ground(364, 183, 128, 105), ground(455, 202, 164, 101),
        ground(465, 264, 51, 35, 'sand')],
      rails: [rail(194, 108, 122, 10, 'bank', 24),
        rail(345, 130, 20, 56, 'wheel', 70), rail(345, 230, 20, 55, 'wheel', 70)],
      wheel: { x: 345, y: 186, w: 20, h: 44 }
    },
    {
      id: 10, island: 'Tinwhistle Mill', name: 'The Return Race', par: 4,
      tee: point(132, 274), cup: point(551, 129), stamp: point(512, 171),
      requirement: 'Bring a ball back on the return current',
      hint: 'Strike the paddle to turn the race inland. Roll into the striped flume and let the current deliver the ball to the mill green.',
      land: [ground(69, 228, 158, 100), ground(148, 168, 97, 113),
        ground(206, 184, 43, 57, 'quay'), ground(450, 177, 77, 82, 'quay'),
        ground(486, 120, 99, 102), ground(525, 88, 103, 92),
        ground(560, 171, 45, 42, 'sand')],
      rails: [], paddle: point(177, 240),
      race: { x: 245, y: 180, w: 206, h: 64, outlet: point(482, 215), spill: point(263, 265) }
    },
    {
      id: 11, island: 'Tinwhistle Mill', name: 'Under the Headstock', par: 5,
      tee: point(142, 292), cup: point(557, 156), stamp: point(480, 167),
      requirement: 'Ride under the beam and chip ashore',
      hint: 'Putt over the paddle and stop on the low timber deck. Ride it under the beam, then chip from the raised deck onto the mill green. If it arrives high, lower it first.',
      land: [ground(61, 251, 167, 101), ground(156, 221, 96, 91),
        ground(204, 232, 42, 58, 'quay'), ground(455, 130, 97, 73),
        ground(512, 93, 105, 112), ground(567, 176, 66, 54, 'sand')],
      rails: [], paddle: point(222, 252),
      deck: { x: 209, y: 245, w: 84, h: 48, dx: 143, dy: -106 },
      beam: { x: 270, y: 202, w: 56, h: 30, height: 13 }
    },
    {
      id: 12, island: 'Tinwhistle Mill', name: 'The Cup Hoist', par: 4,
      tee: point(572, 310), cup: point(508, 201), stamp: point(433, 256),
      requirement: 'Power the hoist and reach the cup',
      hint: 'Work the west paddle to fill the mill sluice. Its counterweight lowers the hanging cup to the stone pier. Play across the pier or chip aboard.',
      land: [ground(520, 262, 109, 95), ground(421, 257, 141, 62),
        ground(370, 213, 88, 82), ground(405, 187, 61, 51, 'quay'),
        ground(379, 266, 44, 36, 'sand')],
      rails: [], paddle: point(470, 290),
      hoist: { dx: 0, dy: -108, platform: ground(455, 165, 107, 74, 'deck') }
    },
    {
      id: 13, island: 'Glassbird Flats', name: 'The Sounding Stones', par: 4,
      tee: point(141, 230), cup: point(571, 221), stamp: point(511, 229),
      requirement: 'Putt across the pole-marked causeway',
      hint: 'Line up between the striped depth poles on the west bank. Putt east along the pale stone lane to the far shore. The paddle swaps which lane is shallow enough to play.',
      land: [ground(69, 185, 168, 84), ground(106, 145, 125, 173),
        ground(460, 143, 103, 164), ground(511, 180, 125, 99), ground(528, 270, 49, 33, 'sand')],
      rails: [], paddle: point(101, 230),
      causeway: { lanes: [ground(231, 250, 230, 40, 'quay'), ground(231, 172, 230, 40, 'quay')] }
    },
    {
      id: 14, island: 'Glassbird Flats', name: 'Ternhook Cut', par: 4,
      tee: point(131, 228), cup: point(555, 211), stamp: point(467, 227),
      requirement: 'Skip the pool or putt around the dogleg',
      hint: 'Try the boatman’s skip iron. Bounce a low shot on the pale shallows and land on the far green. For a dry passage, putt through the striped gate on the long southern bend.',
      land: [ground(62, 185, 190, 99), ground(132, 263, 92, 89), ground(188, 309, 239, 49),
        ternElbow, ternGreen, ground(541, 175, 87, 63), ground(508, 267, 63, 32, 'sand')],
      rails: [], shallow: ground(252, 191, 132, 95), farGreen: ternGreen,
      doglegGate: ground(303, 309, 27, 49), doglegElbow: ternElbow
    },
    {
      id: 15, island: 'Glassbird Flats', name: 'Warden’s Raft', par: 5,
      tee: point(142, 300), cup: point(576, 201), stamp: point(346, 246),
      requirement: 'Ride the reed raft and land beyond the nests',
      hint: 'Chip onto the lashed reeds and stop aboard. The raft drifts to the other berth. Chip from there onto the flag green. Give the cordoned nesting spit room, even in flight.',
      land: [ground(67, 253, 156, 94), ground(116, 225, 92, 69), ground(399, 219, 96, 65, 'sand'),
        ground(475, 197, 54, 55), wardenGreen, ground(543, 125, 73, 38)],
      rails: [], reedRaft: true, deck: { x: 252, y: 263, w: 91, h: 49, dx: 98, dy: -82 },
      nest: ground(405, 231, 78, 40), farGreen: wardenGreen
    },
    {
      id: 16, island: 'Glassbird Flats', name: 'Bell on the Ebb', par: 4,
      tee: point(141, 211), cup: point(194, 327), stamp: point(236, 213),
      requirement: 'Ring the buoy and return to the lee green',
      hint: 'Play into the band of cross-current off the east end of the tee. It carries the ball to the bell buoy. Chip back southwest from the buoy onto the sheltered green.',
      land: [ground(74, 170, 146, 81), ground(184, 186, 79, 53, 'quay'),
        bellBerth, leeGreen, ground(116, 316, 69, 54), ground(285, 325, 55, 39, 'sand')],
      rails: [], crossCurrent: { x: 263, y: 185, w: 90, h: 77, berth: bellBerth, outlets: [point(469, 131), point(486, 154)] }, leeGreen
    },
    {
      id: 17, island: 'Homecoming Narrows', name: 'Scissor Gates', par: 4,
      tee: point(119, 280), cup: point(575, 203), stamp: point(488, 211),
      requirement: 'Work both paddles and putt across the eastern sill',
      hint: 'Follow the lower sill east. Putt over its red paddle to raise the first crossing. On the middle island, turn north to work the second paddle and putt east along the upper sill.',
      land: [ground(62, 239, 151, 100), ground(93, 204, 95, 70),
        ground(295, 190, 99, 119), ground(314, 164, 63, 59),
        ground(501, 161, 127, 100), ground(542, 133, 63, 47),
        ground(513, 239, 72, 39, 'sand')],
      rails: [], splitLocks: [point(169, 280), point(350, 222)],
      splitBridges: [ground(208, 259, 92, 42, 'quay'), ground(389, 191, 118, 44, 'quay')]
    },
    {
      id: 18, island: 'Homecoming Narrows', name: 'Careening Yard', par: 4,
      tee: point(124, 177), cup: point(548, 288), stamp: point(516, 272),
      requirement: 'Tip the repair deck and chip from it to the far green',
      hint: 'Chip onto the broad end of the repair deck. Putt across its paddle and stop aboard. As the mooring dries, the deck rolls your ball to the striped toe. Chip from there to the flag green.',
      land: [ground(65, 133, 135, 104), ground(151, 151, 55, 61, 'quay'),
        ground(471, 229, 151, 95), ground(520, 307, 70, 41),
        ground(579, 240, 54, 44, 'sand')],
      rails: [], paddle: point(322, 202),
      tipDeck: { x: 247, y: 167, w: 137, h: 72, runout: point(367, 226) },
      farGreen: ground(471, 229, 151, 95)
    },
    {
      id: 19, island: 'Homecoming Narrows', name: 'Pilot’s Fork', par: 4,
      tee: point(116, 235), cup: point(563, 235), stamp: point(532, 235),
      requirement: 'Drain one pilot dock and stop on its berth',
      hint: 'Putt over a shore paddle to choose the pilot’s approach. North drains Lantern Dock for a direct chip. For Fishmarket Steps, drain the south berth, putt through the striped market gate and chip to the berth.',
      land: [ground(64, 177, 137, 121), ground(108, 132, 89, 82),
        ground(109, 268, 94, 76), ground(178, 300, 139, 46, 'quay'),
        ground(425, 143, 72, 35, 'quay'), ground(420, 312, 75, 35, 'quay'),
        ground(475, 179, 137, 124), ground(515, 155, 80, 44),
        ground(562, 272, 70, 46, 'sand')],
      rails: [], pilotDocks: {
        north: { name: 'Lantern Dock', paddle: point(156, 183), berth: ground(336, 127, 96, 62, 'quay') },
        south: { name: 'Fishmarket Steps', paddle: point(157, 288), gate: ground(248, 300, 26, 46, 'quay'),
          berth: ground(344, 301, 86, 61, 'quay') }
      }
    },
    {
      id: 20, island: 'Homecoming Narrows', name: 'The Homeward Stair', par: 6,
      tee: point(110, 166), cup: point(615, 176), stamp: point(568, 188),
      requirement: 'Play all three lock landings and putt home',
      hint: 'Your pilot meets you at the dock you drained. Stop on each numbered landing in order to lift the ferry through the three locks. From the last landing, putt along the home quay.',
      land: [ground(62, 134, 101, 72), ground(72, 273, 104, 72),
        ground(505, 162, 123, 53, 'quay'), ground(580, 123, 78, 113),
        ground(611, 215, 52, 44, 'sand')],
      rails: [], channelTees: { north: point(110, 166), south: point(123, 309) },
      staircase: [ground(193, 205, 87, 58, 'quay'), ground(319, 275, 97, 62, 'quay'),
        ground(442, 160, 91, 64, 'quay')],
      homeQuay: ground(505, 162, 148, 53, 'quay')
    }
  ];

  // Tilly sets up for a dry opening stroke. Incoming water level and the
  // pilot's channel can change the target, club and speed at the same tee.
  // The golfer can change all three, for example to chase a stamp.
  TL.opening = function opening(h,lie){
    const aim=(target,power,club='putt',spin=false)=>({target,power,club,spin});
    const center=r=>({x:r.x+r.w/2,y:r.y+r.h/2});
    function deck(){
      const p=center(h.deck);
      return {x:p.x+lie.level*h.deck.dx,y:p.y+lie.level*h.deck.dy};
    }
    switch(h.id){
      case 1:return aim({x:298,y:106},54);
      case 2:return aim(h.cup,54,'chip');
      case 3:return aim(h.paddle,lie.level ? 31 : 35);
      case 4:return lie.level ? aim(h.paddle,12) : aim(h.cup,56);
      case 5:return aim(center(h.ramp),70);
      case 6:return lie.level ? aim(deck(),56,'chip') : aim(h.paddle,21);
      case 7:return aim(center(h.spinGreen),53,'chip',true);
      case 8:return aim(h.paddle,19);
      case 9:return aim({x:255,y:114},86);
      case 10:return aim(h.paddle,19);
      case 11:return aim(h.paddle,lie.level ? 25 : 22);
      case 12:return aim(h.paddle,31);
      case 13:return aim({x:179,y:center(h.causeway.lanes[lie.level]).y},14);
      case 14:return aim({x:center(h.shallow).x,y:h.tee.y},81,'skip');
      case 15:{
        const berth=deck();
        // At high tide the raft will settle southwest of the nest. Land
        // towards the north rail to keep a line past the ropes.
        if (lie.level) berth.y-=22;
        return aim(berth,lie.level ? 68 : 45,'chip');
      }
      case 16:return aim({x:center(h.crossCurrent).x,y:h.tee.y},54);
      case 17:return aim(h.splitLocks[0],54);
      case 18:return aim({x:h.tipDeck.x+30,y:h.tipDeck.y+24},40,'chip');
      case 19:return aim(h.pilotDocks.north.paddle,20);
      case 20:return aim(center(h.staircase[0]),34,'chip');
    }
  };
})();
