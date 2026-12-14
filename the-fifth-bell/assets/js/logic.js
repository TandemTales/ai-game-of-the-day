(function (B) {
  'use strict';
  const names = ['Iris', 'Oren', 'Kit'];
  const marks = [330, 390, 450];
  const paths = [[300, 600], [420, 480], [480, 540], [290, 630]];
  const beats = ['Entrance', 'First crossing', 'Second crossing', 'Bow'];
  const cases = [
    {
      title: 'The torn tickets',
      brief: 'Four bells call the bow. Last night a fifth rang and Vale vanished. As understudy, rebuild the front row in your model theatre.',
      clues: [['Iris, harpist', '“At the entrance I saw the blue coat alone.”'],
        ['Torn stubs', 'Iris had an aisle seat. Kit sat immediately to Oren’s right.']],
      task: 'Look through a seat, then choose who sat there. The other guest will swap places.',
      question: 'The dresser asks who Kit could see at the entrance.',
      solved: 'Iris saw blue. Kit saw the other player. Both tickets were genuine. But who wore the coat at the bow?'
    },
    {
      title: 'Behind the elm',
      brief: 'The wardrobe book says the coat passed between players during one of two crossings. Where was the painted elm?',
      clues: [['Iris, harpist', '“I saw blue at the entrance and bow. Both players vanished during the exchange.”'],
        ['Kit, tailor', '“I could see both of them when the coat changed hands.”']],
      task: 'Move the tree and set the exchange. Compare the same beat from different seats.',
      question: 'The dresser asks who Oren could see at the entrance.',
      solved: 'The handoff fits both accounts. The blue hem picked up fresh mud. Only one set of steps leads in from the rain.'
    }
  ];
  function fresh(index = 0) {
    return { index, seats: index ? names.slice() : ['Kit', 'Iris', 'Oren'], view: index ? 0 : 1,
      beat: index ? 1 : 0, tree: 2, swap: 1, tracing: false, answer: -1 };
  }
  function restore(data) {
    const best = cases.map((_, i) => {
      const score = data?.best?.[i];
      return [600, 750, 850, 1000].includes(score) ? score : 0;
    });
    if (!best[0]) best[1] = 0;
    const raw = data?.scene;
    const scene = fresh(best[0] && raw?.index === 1 ? 1 : 0);
    const valid = (key, low, high) => Number.isInteger(raw?.[key]) && raw[key] >= low && raw[key] <= high;
    if (valid('view', 0, 2)) scene.view = raw.view;
    if (valid('answer', 0, 3)) scene.answer = raw.answer;
    scene.tracing = raw?.tracing === true;
    if (scene.index) {
      if (valid('beat', 0, 3)) scene.beat = raw.beat;
      if (valid('tree', 0, 2)) scene.tree = raw.tree;
      if (valid('swap', 1, 2)) scene.swap = raw.swap;
    } else if (Array.isArray(raw?.seats) && raw.seats.length === 3 &&
        names.every(name => raw.seats.includes(name))) scene.seats = raw.seats.slice();
    return { scene, best };
  }
  function seat(s, name) {
    const from = s.seats.indexOf(name);
    if (!s.index && from !== -1) [s.seats[from], s.seats[s.view]] = [s.seats[s.view], name];
  }
  // The flat is downstage of both figures. Its apparent position crosses the
  // back wall in the opposite direction from the spectator's movement.
  function frame(s, view = s.view, beat = s.beat) {
    const tree = marks[s.tree] + (1 - view) * 125;
    const blue = beat >= s.swap ? 1 : 0;
    const people = paths[beat].map((x, i) => ({
      x, blue: i === blue, visible: Math.abs(x - tree) > 76, bow: beat === 3, id: i
    }));
    const mask = people.reduce((m, p) => m | (p.visible ? (p.blue ? 1 : 2) : 0), 0);
    return { tree, people, mask, beat, view, tracing: s.tracing, swap: beat === s.swap };
  }
  function proof(s) {
    const fail = (view, beat, message) => ({ ok: false, view, beat, message });
    const iris = s.seats.indexOf('Iris'), kit = s.seats.indexOf('Kit');
    if (!s.index) {
      if (iris === 1) return fail(iris, 0, 'The centre ticket has no aisle tear. Iris sat at one end.');
      if (frame(s, iris, 0).mask !== 1) return fail(iris, 0, 'From here Iris cannot see the blue coat. Check the opposite aisle.');
      if (kit !== s.seats.indexOf('Oren') + 1) return fail(kit, 0, 'These torn edges do not meet. Kit needs Oren directly on the left.');
    } else {
      if (!(frame(s, iris, 0).mask & 1)) return fail(iris, 0, 'Iris needs the blue coat in sight at the entrance.');
      if (frame(s, iris, s.swap).mask !== 0) return fail(iris, s.swap, 'Iris can still see a player during the exchange. Align both with the elm.');
      if (frame(s, kit, s.swap).mask !== 3) return fail(kit, s.swap, 'The exchange must be in full view of Kit.');
      if (!(frame(s, iris, 3).mask & 1)) return fail(iris, 3, 'The tree hides the blue coat from Iris at the bow.');
    }
    const witness = s.answer === frame(s, s.index ? 1 : kit, 0).mask;
    return { ok: true, witness, budget: !s.tracing, points: 600 + (witness ? 250 : 0) + (s.tracing ? 0 : 150) };
  }
  function file(book) {
    const r = proof(book.scene), i = book.scene.index;
    if (r.ok) book.best[i] = Math.max(book.best[i], r.points);
    return r;
  }
  Object.assign(B, { names, beats, cases, fresh, restore, seat, frame, proof, file,
    total: book => book.best.reduce((sum, n) => sum + n, 0) });
})(window.Bell = {});
