// A stand-in story: four rooms that use every engine feature once. Swap it out
// when the real story is ready. Everything here is data, so no code to change.

import type { World } from '../core/types';

export const demo: World = {
  start: { room: 'camp', x: 76 },
  goal: { flag: 'dragon-happy' },

  items: {
    berries: {
      noun: { en: 'berries', nl: 'de bessen' }, also: { en: ['berry'], nl: ['bes'] }, sprite: 'berries',
      look: { en: 'Red and round. They smell sweet.', nl: 'Rood en rond. Ze ruiken lekker zoet.' },
    },
    lamp: {
      noun: { en: 'lamp', nl: 'de lamp' }, also: { en: ['light', 'lantern'], nl: ['licht', 'lantaarn'] }, sprite: 'lamp',
      look: { en: 'It glows. Now you can see in the dark.', nl: 'Hij geeft licht. Nu kun je zien in het donker.' },
    },
    ball: {
      noun: { en: 'ball', nl: 'de bal' }, sprite: 'ball',
      look: { en: 'A bouncy ball. Someone has bitten it!', nl: 'Een stuiterbal. Iemand heeft erin gebeten!' },
    },
  },

  rooms: {
    camp: {
      name: { en: 'Camp', nl: 'Kamp' },
      scene: 'camp',
      ambience: 'at-camp',
      look: { en: 'You are at the camp. The fire is warm.', nl: 'Je bent in het kamp. Het vuur is lekker warm.' },
      things: {
        fire: {
          noun: { en: 'fire', nl: 'het vuur' }, sprite: 'fire', at: [98, 86],
          look: { en: 'The fire pops and cracks. It is nice and warm.', nl: 'Het vuur knettert. Het is lekker warm.' },
          on: { take: [{ do: [{ say: { en: 'No, that is hot!', nl: 'Nee, dat is heet!' } }] }] },
        },
        bush: {
          noun: { en: 'bush', nl: 'de struik' }, also: { en: ['berries', 'berry'], nl: ['bessen', 'bes'] }, at: [48, 80],
          sprite: [{ if: { flag: 'picked' }, then: 'bush' }, { then: 'bush-berries' }],
          look: [
            { if: { flag: 'picked' }, then: { en: 'A green bush. All the berries are gone.', nl: 'Een groene struik. Alle bessen zijn op.' } },
            { then: { en: 'A green bush. It is full of red berries.', nl: 'Een groene struik. Hij zit vol rode bessen.' } },
          ],
          on: {
            take: [
              { if: { flag: 'picked' }, do: [{ say: { en: 'There are no berries left.', nl: 'Er zijn geen bessen meer.' } }] },
              {
                do: [{
                  challenge: 'count', sprite: 'berry',
                  then: [
                    { sound: 'rustle' }, { set: 'picked' }, { gain: 'berries' },
                    { say: { en: 'You put the berries in your bag.', nl: 'Je stopt de bessen in je tas.' } },
                  ],
                }],
              },
            ],
          },
        },
        sign: {
          noun: { en: 'sign', nl: 'het bord' }, sprite: 'sign', at: [138, 80],
          look: { en: 'The sign says: Cave left, frog right.', nl: 'Op het bord staat: Links de grot, rechts de kikker.' },
        },
      },
      exits: {
        cave: { noun: { en: 'cave', nl: 'de grot' }, to: 'cave', at: [12, 82], arrow: 'left' },
        pond: { noun: { en: 'pond', nl: 'de vijver' }, also: { en: ['water'], nl: ['water'] }, to: 'pond', at: [180, 82], arrow: 'right' },
      },
    },

    pond: {
      name: { en: 'Pond', nl: 'Vijver' },
      scene: 'pond',
      ambience: 'at-pond',
      look: { en: 'You are at the pond. A frog sits on a leaf.', nl: 'Je bent bij de vijver. Er zit een kikker op een blad.' },
      things: {
        frog: {
          noun: { en: 'frog', nl: 'de kikker' }, sprite: 'frog', at: [122, 72],
          look: [
            { if: { flag: 'fed' }, then: { en: 'The frog has a big, round belly.', nl: 'De kikker heeft een dikke, ronde buik.' } },
            { then: { en: 'A green frog. Its belly rumbles.', nl: 'Een groene kikker. Zijn buik knort.' } },
          ],
          on: {
            talk: [
              {
                if: { flag: 'fed' },
                do: [{ sound: 'croak' }, { by: 'frog', say: { en: 'Take my lamp to the cave. A friend there is sad.', nl: 'Neem mijn lamp mee naar de grot. Daar is iemand verdrietig.' } }],
              },
              { if: { has: 'berries' }, do: [{ sound: 'croak' }, { by: 'frog', say: { en: 'Ooh, berries! Can I have them?', nl: 'Ooo, bessen! Mag ik die hebben?' } }] },
              { do: [{ sound: 'croak' }, { by: 'frog', say: { en: 'I am so hungry. I would love some berries.', nl: 'Ik heb zo\'n honger. Ik lust wel wat bessen.' } }] },
            ],
          },
          given: {
            berries: [{
              do: [{
                challenge: 'add', sprite: 'berry',
                then: [
                  { sound: 'munch' }, { lose: 'berries' }, { set: 'fed' }, { gain: 'lamp' },
                  { by: 'frog', say: { en: 'Yum! Here, take my lamp. The cave is very dark.', nl: 'Mmm, lekker! Hier, neem mijn lamp. De grot is heel donker.' } },
                ],
              }],
            }],
          },
        },
      },
      exits: {
        camp: { noun: { en: 'camp', nl: 'het kamp' }, to: 'camp', at: [12, 82], arrow: 'left' },
      },
    },

    cave: {
      name: { en: 'Cave', nl: 'Grot' },
      scene: 'cave',
      ambience: 'in-cave',
      dark: { not: { has: 'lamp' } },
      dim: true,
      look: [
        { if: { not: { has: 'lamp' } }, then: { en: 'It is too dark to see. You need a light.', nl: 'Het is te donker. Je hebt licht nodig.' } },
        { if: { flag: 'door-open' }, then: { en: 'You are in the cave. The door is open.', nl: 'Je bent in de grot. De deur is open.' } },
        { then: { en: 'Your lamp lights up the cave. There is a chest and a big door.', nl: 'Je lamp verlicht de grot. Je ziet een kist en een grote deur.' } },
      ],
      things: {
        bat: {
          noun: [{ if: { has: 'lamp' }, then: { en: 'bat', nl: 'de vleermuis' } }, { then: { en: 'eyes', nl: 'de ogen' } }],
          sprite: [{ if: { has: 'lamp' }, then: 'bat' }, { then: 'eyes' }],
          at: [96, 38],
          look: [
            { if: { has: 'lamp' }, then: { en: 'A tiny bat. It hangs by its toes.', nl: 'Een kleine vleermuis. Hij hangt aan zijn tenen.' } },
            { then: { en: 'Two eyes blink at you. They look friendly.', nl: 'Twee ogen knipperen naar je. Ze kijken lief.' } },
          ],
          on: {
            talk: [
              { if: { has: 'lamp' }, do: [{ sound: 'flutter' }, { by: 'bat', say: { en: 'Shh. I am sleeping.', nl: 'Sst. Ik slaap.' } }] },
              { do: [{ sound: 'flutter' }, { by: 'bat', say: { en: 'The frog has a lamp. Ask the frog!', nl: 'De kikker heeft een lamp. Vraag het maar aan de kikker!' } }] },
            ],
          },
        },
        chest: {
          noun: { en: 'chest', nl: 'de kist' }, also: { en: ['box'], nl: ['doos', 'schatkist'] }, at: [62, 84], showIf: { has: 'lamp' },
          sprite: [{ if: { flag: 'chest-open' }, then: 'chest-open' }, { then: 'chest' }],
          look: [
            { if: { flag: 'chest-open' }, then: { en: 'The chest is empty now.', nl: 'De kist is nu leeg.' } },
            { then: { en: 'An old chest. The lock has letters on it.', nl: 'Een oude kist. Op het slot staan letters.' } },
          ],
          on: {
            open: [
              { if: { flag: 'chest-open' }, do: [{ say: { en: 'It is open. You took the ball.', nl: 'Hij is al open. Jij hebt de bal gepakt.' } }] },
              {
                do: [{
                  challenge: 'spell',
                  then: [
                    { sound: 'chest' }, { set: 'chest-open' }, { gain: 'ball' },
                    { say: { en: 'Click! There is a ball in the chest.', nl: 'Klik! Er zit een bal in de kist.' } },
                  ],
                }],
              },
            ],
          },
        },
        door: {
          noun: { en: 'door', nl: 'de deur' }, sprite: 'door', at: [132, 74], showIf: { all: [{ has: 'lamp' }, { not: { flag: 'door-open' } }] },
          look: { en: 'A big stone door. It has gems on it.', nl: 'Een grote deur van steen. Er zitten edelstenen op.' },
          on: {
            open: [{
              do: [{
                challenge: 'pattern',
                then: [{ sound: 'door' }, { set: 'door-open' }, { say: { en: 'The gems glow. The door slides open!', nl: 'De stenen lichten op. De deur schuift open!' } }],
              }],
            }],
          },
        },
      },
      exits: {
        nest: { noun: { en: 'nest', nl: 'het nest' }, also: { en: ['door'], nl: ['deur'] }, to: 'nest', at: [132, 74], arrow: 'up', showIf: { all: [{ has: 'lamp' }, { flag: 'door-open' }] } },
        camp: { noun: { en: 'camp', nl: 'het kamp' }, to: 'camp', at: [180, 82], arrow: 'right' },
      },
    },

    nest: {
      name: { en: 'Nest', nl: 'Nest' },
      scene: 'nest',
      ambience: 'in-nest',
      look: [
        { if: { flag: 'dragon-happy' }, then: { en: 'The little dragon plays with its ball.', nl: 'Het draakje speelt met zijn bal.' } },
        { then: { en: 'You find a nest. A little dragon sits in it. It looks sad.', nl: 'Je vindt een nest. Er zit een draakje in. Het kijkt verdrietig.' } },
      ],
      things: {
        dragon: {
          noun: { en: 'dragon', nl: 'de draak' }, also: { nl: ['draakje'] }, at: [118, 82],
          sprite: [{ if: { flag: 'dragon-happy' }, then: 'dragon-happy' }, { then: 'dragon-sad' }],
          look: [
            { if: { flag: 'dragon-happy' }, then: { en: 'The dragon wags its tail.', nl: 'De draak kwispelt met zijn staart.' } },
            { then: { en: 'A little dragon. A tear rolls down its nose.', nl: 'Een kleine draak. Er rolt een traan over zijn neus.' } },
          ],
          on: {
            talk: [
              { if: { flag: 'dragon-happy' }, do: [{ by: 'dragon', mood: 'happy, giggling', say: { en: 'We are friends forever!', nl: 'Wij zijn vrienden voor altijd!' } }] },
              { do: [{ by: 'dragon', mood: 'sad, sniffling', say: { en: 'I lost my ball. I miss it so much.', nl: 'Ik ben mijn bal kwijt. Ik mis hem zo.' } }] },
            ],
          },
          given: {
            ball: [{
              do: [
                { lose: 'ball' }, { set: 'dragon-happy' },
                { by: 'dragon', mood: 'excited, so happy', say: { en: 'My ball! You found it! Thank you!', nl: 'Mijn bal! Je hebt hem gevonden! Dank je wel!' } },
                { say: { en: 'You did it! The dragon is happy again.', nl: 'Het is je gelukt! De draak is weer blij.' } },
              ],
            }],
          },
        },
      },
      exits: {
        cave: { noun: { en: 'cave', nl: 'de grot' }, to: 'cave', at: [12, 82], arrow: 'left' },
      },
    },
  },
};
