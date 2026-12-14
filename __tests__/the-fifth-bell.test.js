const fs = require('fs'), path = require('path'), vm = require('vm');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../the-fifth-bell/assets/js/logic.js'), 'utf8'), { window });
const B = window.Bell;
test('all six seating permutations have exactly one proof, with different views of one entrance', () => {
  const accepted = [];
  for (const a of B.names) for (const b of B.names.filter(n => n !== a)) {
    const s = B.fresh();
    s.view = 0; B.seat(s, a);
    s.view = 1; B.seat(s, b);
    expect(new Set(s.seats).size).toBe(3);
    if (B.proof(s).ok) accepted.push(s.seats);
    expect([0,1,2].map(view => B.frame(s, view).mask)).toEqual([1,3,2]);
  }
  expect(accepted).toEqual([B.names]);
});
test('each crossing admits a different tree mark and verifies opposite witness accounts', () => {
  const s = B.fresh(1), wins = [];
  for (s.swap of [1,2]) for (s.tree of [0,1,2]) {
    const result = B.proof(s);
    if (result.ok) {
      wins.push([s.tree, s.swap]);
      expect(B.frame(s, 0, s.swap).mask).toBe(0);
      expect(B.frame(s, 2, s.swap).mask).toBe(3);
      expect(B.frame(s, 0, 3).mask & 1).toBe(1);
      expect(B.frame(s, 0, 3).people[1].blue).toBe(true);
    } else {
      expect(result.view).toBe(0);
      expect(result.beat).toBe(s.swap);
    }
  }
  expect(wins).toEqual([[0,1],[1,2]]);
});
test('a failed filing changes no scores and bonuses belong to a single proof', () => {
  const book = B.restore();
  expect(B.file(book).ok).toBe(false);
  expect(B.total(book)).toBe(0);
  Object.assign(book.scene, { seats:B.names.slice(), tracing:true });
  expect(B.file(book).points).toBe(600);
  book.scene.answer = 2;
  expect(B.file(book).points).toBe(850);
  Object.assign(book.scene, { tracing:false, answer:1 });
  expect(B.file(book).points).toBe(750);
  expect(B.total(book)).toBe(850);
  book.scene.answer = 2;
  B.file(book);
  book.scene = B.fresh(1);
  Object.assign(book.scene, { tree:0, answer:2 });
  B.file(book);
  expect(B.total(book)).toBe(2000);
  Object.assign(book.scene, { tree:1, swap:2 });
  expect(B.file(book).points).toBe(750);
  expect(B.total(book)).toBe(2000);
  book.scene.answer = 3;
  expect(B.file(book).points).toBe(1000);
});
test('replay, malformed saves and resume cannot change proven seating for case two', () => {
  expect(B.restore({scene:{index:1, seats:[0,1,2]},best:[-1,1000]})).toEqual(B.restore());
  const scene = { ...B.fresh(1), beat:3, tree:0, tracing:true, answer:2 };
  const book = { scene, best:[600,0] };
  expect(B.restore(JSON.parse(JSON.stringify(book)))).toEqual(book);
  scene.seats.reverse();
  B.seat(scene,'Kit');
  expect(B.restore(book).scene.seats).toEqual(B.names);
  Object.assign(scene,{tree:77, view:-1, beat:null, swap:0, answer:'2'});
  expect(B.restore(book).scene).toEqual({...B.fresh(1), tracing:true});
});
