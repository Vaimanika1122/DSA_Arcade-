// Unified DSA Runner: one endless arcade game with live Binary Search & Bubble Sort decision gates.
const rnd = n => Math.random() * n | 0;

function makeSearchPhase(){
  let v = 0;
  const arr = Array.from({length: 13}, () => v += 1 + rnd(6));
  const lo = 0, hi = arr.length - 1, t = arr[rnd(arr.length)];
  return {
    id: 'search',
    ds: 'Binary Search',
    big: 'O(log n) — cut the array in half at every gate',
    gates: ['<', '=', '>'],
    code: [
      'mid = (lo + hi) / 2;',
      'if (target < a[mid]) hi = mid - 1;',
      'else if (target > a[mid]) lo = mid + 1;',
      'else return mid;  // found!'
    ],
    arr, lo, hi, t,
    mid(){ return (this.lo + this.hi) >> 1; },
    ask(){ return `Find ${this.t} — compare with a[mid] = ${this.arr[this.mid()]}`; },
    gate(lane){
      const m = this.mid(), val = this.arr[m];
      const correct = this.t < val ? 0 : this.t === val ? 1 : 2;
      if (lane !== correct) return {op: 'Wrong gate! Lost a life', line: 0, bad: true};
      if (correct === 1) return {op: `Found ${val} at index ${m}!`, line: 3, good: 1, solved: true};
      if (correct === 2) this.lo = m + 1;
      else this.hi = m - 1;
      return {op: correct === 2 ? `lo = ${this.lo}` : `hi = ${this.hi}`, line: correct === 2 ? 2 : 1};
    },
    view(){
      return this.arr.map((val, i) => [val, i < this.lo || i > this.hi ? 'dim' : i === this.mid() ? 'hot' : '', i]);
    }
  };
}

function makeSortPhase(){
  const a = Array.from({length: 5}, () => 1 + rnd(99));
  if (a.every((v, k) => !k || a[k - 1] <= v)) [a[0], a[1]] = [a[1], a[0]];
  return {
    id: 'sort',
    ds: 'Bubble Sort',
    big: 'O(n²) — compare neighbours: SWAP or KEEP',
    gates: ['SWAP', '', 'KEEP'],
    code: [
      'for (end = n - 1; end > 0; end--)',
      '  for (i = 0; i < end; i++)',
      '    if (a[i] > a[i+1]) swap(i, i+1);'
    ],
    a, i: 0, end: a.length - 1,
    ask(){ return `Is ${this.a[this.i]} > ${this.a[this.i + 1]}? Take SWAP or KEEP.`; },
    gate(lane){
      if (lane === 1) return {op: 'Missed both gates', line: 1};
      const shouldSwap = this.a[this.i] > this.a[this.i + 1];
      if (shouldSwap !== (lane === 0)) return {op: 'Wrong choice! Lost a life', line: 2, bad: true};
      if (shouldSwap) [this.a[this.i], this.a[this.i + 1]] = [this.a[this.i + 1], this.a[this.i]];
      if (++this.i >= this.end){ this.i = 0; this.end--; }
      if (this.a.every((v, k) => !k || this.a[k - 1] <= v)){
        return {op: 'Array sorted!', line: 0, good: 1, solved: true};
      }
      return {op: shouldSwap ? 'SWAP!' : 'KEEP!', line: 2};
    },
    view(){
      return this.a.map((v, i) => [v, i > this.end ? 'ok' : (i === this.i || i === this.i + 1) ? 'hot' : '', i]);
    }
  };
}

const WORLDS = [
  { id: 'search', make: makeSearchPhase },
  { id: 'sort', make: makeSortPhase }
];
