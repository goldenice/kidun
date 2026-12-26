// Placeholder sprites, drawn as text. Each is a list of frames. A PNG with the
// same name in ./png replaces one without touching this file (see images.ts).

import { grid, Pix } from './pix';

const heroTop = `
....uuuuuu....
...uuuuuuuu...
..uuuuuuuuuu..
..fuuaaaaaau..
..fuaaaaaaaa..
..fuaakaaka...
..fuaakaaka...
..fuapaaaap...
...fuaaaaa....
...fuuuuuu....
..fuuuuuuuu...
.ffuuuuuuuua..
.afuuuuuuuu...
..ffffffffu...
`;
const legs = {
  stand: '...nn..nn.....\n...rrr.rrr....',
  walk1: '..nn....nn....\n..rrr...rrr...',
  walk2: '....nnnn......\n....rrrr......',
};

const flame = (tip: string) => `
${tip}
.....ff.......
....fff..f....
...ffuff.ff...
..fffuufffff..
..ffuuuuufff..
.fffuuwuuuff..
.ffuuwwwuuff..
..fuuwwwuuf...
.bbfuuwuufbb..
bcbbbbbbbbbcb.
.bbccbbbccbb..
`;

const dragon = (face: string) => `
....u.u.............
...ululu............
..llllllll..........
.llllllllll.........
.lkkllllllll........
.lkwlllllllm........
${face}
....yyllllm.vvpv....
...yyyylllllmvv....u
..yyyyylllllllm...ul
..yyyyyllllllllm.mll
.lyyyyylllllllllmll.
.lyyyyyllllllllllm..
.llyyylllllllllmm...
..lll.llmmmlllm.....
..www.www..wwww.....
`;
const sad = `
.lkklllllllm...vv...
lllolllllllm..vppv..
lllooollllmm.vppppv.
.lkkkllllmm..vpppv..
.kyyyyllmm..vvppv...`;
const happy = `
.lkklllllllm...vv...
llllpplllllm..vppv..
klllllklllmm.vppppv.
.krrrkllmm...vpppv..
..kkkyllmm..vvppv...`;

const gem = (dark: string, mid: string, light: string) => `
..${mid}${mid}${mid}${mid}..
.${mid}${light}${light}${mid}${mid}${mid}.
${mid}${light}w${light}${mid}${mid}${dark}${dark}
${mid}${light}${light}${mid}${mid}${mid}${dark}${dark}
.${mid}${mid}${mid}${mid}${dark}${dark}.
..${mid}${mid}${dark}${dark}..
...${mid}${dark}...
`;

function bush(berries: boolean): Pix {
  const p = new Pix(30, 22);
  const lumps = [[8, 14, 8, 7], [21, 14, 8, 7], [15, 9, 9, 8]];
  for (const [x, y, rx, ry] of lumps) p.oval(x, y, rx, ry, 'M');
  for (const [x, y, rx, ry] of lumps) p.oval(x - 0.5, y - 1.5, rx - 1.5, ry - 1.5, 'm');
  for (const [x, y, rx, ry] of lumps) p.dither('l', (i, j) => 1.1 - Math.hypot((i - x + 2) / rx, (j - y + 4) / ry) * 1.3, x - rx, y - ry, x + rx, y + ry);
  p.rect(0, 20, 30, 2, '.');
  p.rect(13, 20, 4, 2, 'B');
  if (berries) for (const [x, y] of [[6, 11], [11, 6], [18, 4], [21, 10], [14, 12], [25, 14], [8, 16], [19, 16]]) p.rect(x, y, 2, 2, 'r').set(x, y, 'p');
  return p;
}

function chest(open: boolean): Pix {
  const p = new Pix(24, open ? 21 : 17);
  const y = open ? 4 : 0;
  if (open) p.rect(2, 0, 20, 6, 'b').rect(3, 1, 18, 4, 'B').rect(2, 6, 20, 3, 'B');
  else p.rect(2, 0, 20, 2, 'c').rect(1, 1, 22, 6, 'b').rect(3, 1, 18, 1, 'a');
  p.rect(1, y + 7, 22, 10, 'b').rect(1, y + 7, 22, 1, 'c').rect(1, y + 15, 22, 2, 'B').rect(2, y + 11, 20, 1, 'B');
  p.rect(4, open ? 11 : 1, 2, open ? 10 : 16, 'u').rect(18, open ? 11 : 1, 2, open ? 10 : 16, 'u');
  if (!open) p.rect(10, 5, 5, 6, 'u').rect(12, 7, 1, 2, 'k');
  return p;
}

function door(open: boolean): Pix {
  const p = new Pix(34, 42);
  p.oval(16.5, 17, 17, 17, '2').rect(0, 17, 34, 25, '2');
  p.oval(16.5, 17, 12, 12, open ? 'k' : '3').rect(5, 17, 24, 25, open ? 'k' : '3');
  for (const [x, y] of [[1, 20], [30, 20], [1, 31], [30, 31], [5, 6], [26, 6]]) p.rect(x, y, 3, 1, '1');
  if (open) p.dither('f', (_, y) => (y - 14) / 40, 6, 14, 28, 42).dither('u', (_, y) => (y - 28) / 30, 8, 28, 26, 42);
  else {
    p.rect(16, 6, 1, 36, '2').dither('4', (x, y) => 0.8 - Math.hypot(x - 10, y - 12) / 14, 6, 6, 28, 30);
    p.rect(8, 21, 5, 5, 'r').rect(9, 22, 1, 1, 'p').rect(14, 21, 5, 5, 't').rect(15, 22, 1, 1, 'o').rect(20, 21, 5, 5, 'l').rect(21, 22, 1, 1, 'y');
  }
  return p;
}

const art: Record<string, (string | Pix)[]> = {
  hero: [heroTop + legs.stand],
  'hero-walk': [heroTop + legs.walk1, heroTop + legs.stand, heroTop + legs.walk2, heroTop + legs.stand],

  fire: [flame('......f.......'), flame('....f.........'), flame('.......f..f...')],
  bush: [bush(false)],
  'bush-berries': [bush(true)],
  sign: [`
.cccccccccccc..
ccacaacacaaccc.
cbbbbcbbbcbbccc
ccccccccccccccc
cbbbcbbbbcbbcc.
.cccccccccccc..
......bb.......
......bb.......
......bb.......
......bb.......
......bB.......
.....mbBm......`],
  frog: [`
....ll......ll....
...lwwl....lwwl...
...lwkl....lwkl...
..lllllllllllllll.
..lllllllllllllll.
..lkllllllllllkll.
..mlkkkkkkkkkkllm.
.mlllyyyyyyyylllm.
.mlllyyyyyyyylllm.
mmmllyyyyyyyyllmmm
mlmm.llllllll.mmlm
MMMMMMMMMMMMMMMMMMMM
.MmmmmmmmmmmmmmmmM..`, `
..................
....ll......ll....
...llll....llll...
..lkklllllllkklll.
..lllllllllllllll.
..lkllllllllllkll.
..mlkkkkkkkkkkllm.
.mlllyyyyyyyylllm.
.mlllyyyyyyyylllm.
mmmllyyyyyyyyllmmm
mlmm.llllllll.mmlm
MMMMMMMMMMMMMMMMMMMM
.MmmmmmmmmmmmmmmmM..`],
  eyes: ['.uu...uu.\nuuuu.uuuu\nukku.ukku\n.uu...uu.', '.........\n.........\nuuuu.uuuu\n.........'],
  bat: [`
....2...2....
....2...2....
...vvvvvvv...
.vvvvvvvvvvv.
vvvpvvvvvpvvv
vv.vvvvvvv.vv
vv.vkkvkkv.vv
v..vvvwvvv..v
...vv.v.vv...
...v.....v...`],
  chest: [chest(false)],
  'chest-open': [chest(true)],
  door: [door(false)],
  'door-open': [door(true)],
  'dragon-sad': [dragon(sad)],
  // The second frame has an empty row underneath: a little hop.
  'dragon-happy': [dragon(happy), dragon(happy) + '.'],

  berries: ['....mm....\n..lmm.ll..\n.rr.rr.rr.\nrprrprrprr\nrrrrrrrrrr\n.rrrrrrrr.\n.rprrprrr.\n..rrrrrr..\n...rrrr...'],
  berry: ['...mm.\n..ml..\n.rrrr.\nrpprrr\nrprrrr\nrrrrrr\n.rrrr.'],
  lamp: ['....22....\n...2..2...\n..222222..\n...uuuu...\n..uuwwuu..\n..uwwwwu..\n..uwwwwu..\n..uuffuu..\n..222222..\n.22222222.'],
  ball: ['...rrrr...\n..rrrrww..\n.rrrrwwww.\nrrrrwwwwtt\nrrrwwwwttt\nuuwwwwtttt\nuuuwwttttt\n.uuuutttt.\n..uuuttt..\n...uutt...'],

  cat: [`
.ff......ff.
.fpf....fpf.
.ffffffffff.
ffffffffffff
ffkkffffkkff
ffkkffffkkff
fffffppfffff
ffwwwkkwwwff
.fwkwwwwkwf.
.ffwkkkkwff.
..ffffffff..`],
  sun: [`
.....u......
.u...u...u..
..u.....u...
....uuu.....
...uuwuu....
uu.uwuuu.uu.
...uuuuu....
....uuu.....
..u.....u...
.u...u...u..
.....u......`],
  hat: [`
....vvvv....
...vvvvvv...
...vpvvvv...
...vpvvvv...
...vvvvvv...
...uuuuuu...
...uuuuuu...
.vvvvvvvvvv.
vvvvvvvvvvvv`],
  cup: [`
oooooooo...
tttttttt...
owttttttttt
owtttttt.tt
owtttttt.tt
owttttttttt
otttttttt..
.tttttttt..
..tttttt...`],
  fish: [`
.....ff.......
...ffffff...f.
..ffffffff.ff.
.fkkfuffuffff.
.fkkffuffufff.
.ffffuffuffff.
..ffffffff.ff.
...ffffff...f.
.....ff.......`],
  star: [`
.....uu.....
.....uu.....
....uuuu....
uuuuuwuuuuuu
.uuuwuuuuuu.
..uuuuuuuu..
...uuuuuu...
..uuuuuuuu..
..uuuffuuu..
.uuff..ffuu.
.uf......fu.`],

  'gem-red': [gem('v', 'r', 'p')],
  'gem-blue': [gem('d', 't', 'o')],
  'gem-green': [gem('M', 'l', 'y')],

  'arrow-right': [`
......uu....
......uuu...
uuuuuuuuuu..
uuuuuuuuuuu.
uuuuuuuuuuuu
fffffffffff.
ffffffffff..
......fff...
......ff....`],
  'arrow-left': [`
....uu......
...uuu......
..uuuuuuuuuu
.uuuuuuuuuuu
uuuuuuuuuuuu
.fffffffffff
..ffffffffff
...fff......
....ff......`],
  'arrow-up': [`
....uu....
...uuuu...
..uuuuuu..
.uuuuuuuu.
uuuuuuuuuu
...uuuu...
...uuuu...
...uuuu...
...ffff...
...ffff...`],

  // Verb pictures, one colour so they read on the red verb tiles.
  look: ['...wwwwww...\n.wwwwwwwwww.\nwwwwkkkkwwww\nwwwkkwkkkwww\nwwwkkkkkkwww\nwwwwkkkkwwww\n.wwwwwwwwww.\n...wwwwww...'],
  take: ['...ww.ww....\n...ww.ww.ww.\nww.ww.ww.ww.\nww.ww.ww.ww.\nwwwwwwwwwww.\nwwwwwwwwwww.\n.wwwwwwwwww.\n..wwwwwwww..\n...wwwwww...'],
  open: ['wwwwwwwww...\nwkkkkkkww...\nwkkkkkwwww..\nwkkkkkwwww..\nwkkkkkwwww..\nwkkkkkwuww..\nwkkkkkwwww..\nwkkkkkwwww..\nwwwwwwwwww..\n......ww....'],
  talk: ['.wwwwwwwwww.\nwwwwwwwwwwww\nwwkkwkkwkkww\nwwkkwkkwkkww\nwwwwwwwwwwww\n.wwwwwwwwww.\n..www.......\n..ww........\n..w.........'],
  give: ['..www..www..\n..wuwwwwuw..\n...wwuuww...\nwwwwwuuwwwww\nwwwwwuuwwwww\n.uuuuuuuuuu.\n.wwwwuuwwww.\n.wwwwuuwwww.\n.wwwwuuwwww.\n.wwwwuuwwww.'],
  go: ['.wwwww......\n.wwwww......\n.wwwww......\n.wwwww......\n.wwwwwww....\n.wwwwwwwwww.\n.wwwwwwwwwww\n.wwwwwwwwwww\n.uuuuuuuuuuu'],

  // Tool buttons.
  hint: ['...uuuu...\n..uuuuuu..\n.uuwuuuuu.\n.uwuuuuuu.\n.uuuuuuuu.\n..uuuuuu..\n...uuuu...\n...2332...\n...2332...\n....22....'],
  'voice-on': ['....n...n.\n...nn....n\nnnnnn..n.n\nnnnnn..n.n\nnnnnn..n.n\nnnnnn..n.n\n...nn....n\n....n...n.'],
  'voice-off': ['....n.....\n...nn.....\nnnnnn.r.r.\nnnnnn.rrr.\nnnnnn..r..\nnnnnn.rrr.\n...nn.r.r.\n....n.....'],
  keys: ['nnnnnnnnnnnn\nnwnwnwnwnwnn\nnnnnnnnnnnnn\nnnwnwnwnwnwn\nnnnnnnnnnnnn\nnnnwwwwwwnnn\nnnnnnnnnnnnn'],
  tiles: ['rrrrr.nnnnn\nrwwwr.nwwwn\nrrrrr.nnnnn\nrrrrr.nnnnn\n...........\nttttt.lllll\ntwwwt.lwwwl\nttttt.lllll\nttttt.lllll'],
  bag: ['....bb....\n...b..b...\n..bbbbbb..\n.bccccccb.\nbccccccccb\nbccbuubccb\nbccccccccb\nbccccccccb\n.bbbbbbbb.'],
};

export const FRAMES: Record<string, Pix[]> = Object.fromEntries(
  Object.entries(art).map(([name, frames]) => [name, frames.map((f) => (typeof f === 'string' ? grid(f) : f))]),
);
