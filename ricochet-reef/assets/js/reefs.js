// Authored on a 900 by 640 table. Portrait rotates the table, keeping all routes intact.
// Each coordinate pair is a center. The first fish also sets the opening aim.
const Reefs = (() => {
  const regions = [
    { name: 'Sunbeam Shoals', art: 'reef' },
    { name: 'Galleon Grove', art: 'kelp' },
    { name: 'Midnight Crown', art: 'deep' }
  ];
  const levels = [
    {
      name: 'First Splash', shots: 3, start: [120, 480],
      tip: 'Aim through the bubbles. Release to launch!',
      fish: [[320,380], [520,280], [720,180]],
      pearls: [[220,430], [420,330], [620,230], [810,250], [795,345], [710,420], [610,460]],
      star: [612,105]
    },
    {
      name: 'Bubble Bouquet', shots: 3, start: [110, 320],
      tip: 'Tap again in flight to puff. Catch a whole cluster!',
      fish: [[405,320], [645,220], [645,420], [775,320]],
      pearls: [[205,320], [270,320], [335,320], [495,320], [565,320], [645,320]],
      star: [745,115]
    },
    {
      name: 'Spring Shells', shots: 4, start: [120, 530],
      tip: 'Blue shells bounce you farther. Follow the dots.',
      fish: [[285,365], [535,110], [695,305], [740,490]],
      shells: [[450,200], [460,465]],
      pearls: [[207,443], [357,293], [620,180], [722,397], [630,535], [555,505]],
      star: [185,145]
    },
    {
      name: 'Prickle Pass', shots: 4, start: [110, 320],
      tip: 'Urchins stop a shot. Puff just before impact to pop them.',
      fish: [[245,320], [540,225], [540,415], [800,320]],
      spikes: [[430,320], [675,320]], shells: [[360,115], [360,525]],
      pearls: [[240,140], [180,215], [180,425], [240,500], [610,320], [700,165], [700,475]],
      star: [342,320]
    },
    {
      name: 'King Ink', shots: 4, start: [125, 320],
      tip: 'Free all the fish and hit King Ink twice. Puffs count!',
      fish: [[275,235], [275,405], [735,160], [735,480]],
      king: [530,320,2], shells: [[500,105], [500,535]],
      pearls: [[350,320], [410,320], [640,250], [640,390], [800,240], [800,400]],
      star: [802,320]
    },
    {
      name: 'Powder Kegs', shots: 3, start: [115,510],
      tip: 'Hit a red bomb to set off a chain reaction.',
      fish: [[285,365], [545,130], [725,120], [810,345], [565,480]],
      bombs: [[450,235], [610,210], [725,315]],
      pearls: [[200,440], [365,295], [485,365], [565,375], [660,415], [740,495]],
      star: [382,525]
    },
    {
      name: 'Hull Breach', shots: 4, start: [115,105],
      tip: 'Bank off a wall to sneak past the urchins.',
      fish: [[290,245], [200,495], [710,130], [690,430], [780,505]],
      shells: [[430,335], [560,115]], spikes: [[395,125], [508,493], [700,281]],
      bombs: [[575,365]], pearls: [[200,175], [97,340], [135,422], [325,555], [440,570], [580,557], [801,344]],
      star: [792,209]
    },
    {
      name: 'Slipstream', shots: 3, start: [120,480],
      tip: 'Swirls are paired. Swim into one and fly out the other.',
      fish: [[260,410], [665,165], [800,300], [600,485], [385,530]],
      gates: [[400,340], [535,230]], spikes: [[485,420], [690,345]],
      shells: [[320,142]], bombs: [[760,184]],
      pearls: [[193,444], [327,376], [607,194], [795,407], [690,486], [490,557], [209,206]],
      star: [117,310]
    },
    {
      name: 'Broadside', shots: 4, start: [448,532],
      tip: 'A bomb can clear the spikes guarding your way.',
      fish: [[450,350], [100,245], [235,450], [678,480], [803,203], [450,95]],
      spikes: [[450,220], [185,343], [700,340]],
      bombs: [[255,265], [635,270]], shells: [[295,115], [603,115]],
      pearls: [[145,150], [333,395], [556,402], [450,445], [775,463], [680,184]],
      star: [115,520]
    },
    {
      name: 'The Ambush', shots: 4, start: [100,320],
      tip: 'King Ink changes sides after each shot. Watch his crown.',
      fish: [[212,320], [370,128], [532,510], [782,142], [780,495]],
      king: [610,320,3], patrol: [[313,320]],
      shells: [[448,240], [448,400]], bombs: [[644,162], [240,460]],
      spikes: [[238,180], [662,465]],
      pearls: [[102,180], [125,450], [360,515], [539,132], [765,260], [765,384]],
      star: [794,320]
    },
    {
      name: 'Crystal Nursery', shots: 4, start: [110,320],
      tip: 'Ice needs two hits. Try a puff right after you crack it.',
      fish: [[255,320], [705,175], [705,465]],
      ice: [[490,320], [800,320]], shells: [[360,148], [360,492]],
      bombs: [[602,320]], pearls: [[190,195], [190,445], [365,320], [520,150], [520,490], [780,105], [780,535]],
      star: [614,105]
    },
    {
      name: 'The Keyhole', shots: 4, start: [115,525],
      tip: 'The swirls keep your direction. Look for a second pass.',
      fish: [[222,415], [681,220], [720,505], [210,146]],
      ice: [[793,106], [450,315]], gates: [[325,310], [570,335]],
      spikes: [[410,150], [500,515]], bombs: [[593,172]],
      pearls: [[167,472], [270,365], [628,277], [739,160], [780,385], [610,460], [255,535]],
      star: [115,260]
    },
    {
      name: 'Spine Garden', shots: 3, start: [450,543],
      tip: 'Puff between two bombs to clear both wings.',
      fish: [[450,405], [155,425], [750,425], [450,95]],
      ice: [[260,170], [640,170]],
      spikes: [[335,385], [565,385], [450,212], [108,262], [792,262]],
      bombs: [[330,275], [570,275], [208,295], [692,295]],
      shells: [[293,524], [607,524]],
      pearls: [[156,118], [745,120], [183,525], [716,525], [360,115], [540,115]],
      star: [450,303]
    },
    {
      name: 'Twisted Tides', shots: 4, start: [110,107],
      tip: 'Bank off shells to reach the far corners in fewer shots.',
      fish: [[206,201], [680,420], [744,125], [122,456]],
      ice: [[362,515], [551,130], [777,502]], gates: [[306,300], [583,325]],
      spikes: [[385,160], [502,481], [744,302]], shells: [[215,516], [652,205]],
      bombs: [[470,310], [802,406]],
      pearls: [[160,152], [259,255], [635,376], [727,213], [353,415], [110,330], [605,535]],
      star: [258,107]
    },
    {
      name: 'Crown Breaker', shots: 5, start: [125,320],
      tip: 'Break the crown with four hits and free the last school!',
      fish: [[255,320], [245,122], [245,518], [794,325]],
      ice: [[706,132], [706,512]], king: [555,320,4], patrol: [[350,320], [665,320]],
      spikes: [[345,198], [345,442], [789,217], [789,420]],
      bombs: [[562,170], [562,470]], shells: [[440,105], [440,535]],
      pearls: [[110,169], [110,471], [435,235], [435,405], [667,225], [667,415]],
      star: [440,320]
    }
  ];
  return { levels, regions };
})();
if (typeof module !== 'undefined') module.exports = Reefs;
