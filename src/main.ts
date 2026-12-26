import '@fontsource/andika/latin.css';
import '@fontsource/pixelify-sans/latin-600.css';
import './style.css';
import { loadArt, picture, scene } from './art/images';
import { demo } from './content/demo';
import { nouns } from './core/engine';
import { parse } from './core/parser';
import { LocalSession, loadSave, type Session } from './core/session';
import { LANGS, type Command, type GameEvent, type Lang, type State } from './core/types';
import { LANGUAGE_NAME, SPOKEN, UI } from './core/words';
import { el } from './view/dom';
import { ambience, effect, sound } from './view/sound';
import { Stage } from './view/stage';
import { Story, type Line } from './view/story';
import { Tray } from './view/tray';
import { voice } from './view/voice';

const world = demo;
const $ = (id: string) => document.getElementById(id)!;

await loadArt();
title();

function firstLang(): Lang {
  const stored = localStorage.getItem('kidun.lang');
  return LANGS.find((l) => l === stored) ?? LANGS.find((l) => navigator.language.startsWith(l)) ?? 'en';
}

function title(lang = firstLang()) {
  const screen = $('title');
  const saved = loadSave(world);
  voice.lang = document.documentElement.lang = lang;
  const begin = (state?: State) => {
    screen.remove();
    $('game').hidden = false;
    play(new LocalSession(world, lang, state));
  };
  const start = el('button', { className: 'tile verb big', type: 'button', onclick: () => begin(saved) },
    picture('go', 3), (saved ? UI.resume : UI.play)[lang]);
  screen.style.backgroundImage = `url(${scene('camp').toDataURL()})`;
  const languages = el('div', { className: 'languages' }, ...LANGS.map((l) => {
    const button = el('button', { type: 'button', lang: l, onclick: () => { localStorage.setItem('kidun.lang', l); title(l); } }, LANGUAGE_NAME[l]);
    button.ariaPressed = String(l === lang);
    return button;
  }));
  screen.replaceChildren(
    languages,
    el('h1', {}, 'Kidun'),
    el('div', { className: 'start' }, start,
      saved && el('button', { className: 'plain', type: 'button', onclick: () => begin() }, UI.restart[lang])),
    el('div', { className: 'cast' }, picture('frog', 5), picture('hero', 5), picture('dragon-happy', 5)),
  );
  start.focus();
}

function play(session: Session) {
  const { lang } = voice;
  const story = new Story($('story'));
  const me = () => session.state.players[session.who];
  const here = () => nouns(world, session.state, session.who);
  let busy = false;

  const tray = new Tray($('tray'), {
    move: (move) => act(move),
    typed(text) {
      const move = parse(text, here(), lang);
      if ('problem' in move) story.tell([{ text: move.problem }]);
      else void act(move);
    },
    answer: (tile) => act({ answer: tile }),
    help: () => act({ help: true }),
    leave: () => act({ leave: true }),
    mark: (ids) => stage.mark(ids),
  });
  const stage = new Stage($('stage') as HTMLCanvasElement, world, session.who, (id) => {
    if (!busy && !me().challenge) tray.pickNoun(id);
  });

  function refresh() {
    const { challenge } = me();
    if (challenge) tray.challenge(challenge);
    else tray.words(here());
  }

  async function act(command: Command) {
    if (busy) return;
    busy = true;
    $('tray').inert = true;
    const asked = me().challenge?.prompt.en;
    const { events } = await session.send(command);
    tray.clear();
    await perform(events);
    const { challenge } = me();
    const lines = events.filter((e) => e.type === 'say').map((e): Line => ({ text: e.text, who: e.by, face: faceOf(e) }));
    const wrong = events.some((e) => e.type === 'wrong');
    if (wrong) lines.push({ text: SPOKEN.wrong });
    // Keep the question in view while it is being worked on.
    if (challenge && (wrong || lines.length || challenge.prompt.en !== asked)) lines.push({ text: challenge.prompt });
    if ('leave' in command) lines.push({ text: SPOKEN.later });
    if (lines.length) story.tell(lines, challenge?.word);
    busy = false;
    refresh();
  }

  function faceOf(e: GameEvent & { type: 'say' }) {
    return e.by && here().find((n) => n.id === e.by)?.sprite;
  }

  /** Act the events out on stage, in order. */
  async function perform(events: GameEvent[]) {
    const walk = events.find((e) => e.type === 'walk');
    if (walk) await stage.walkTo(walk.to);
    const enter = events.find((e) => e.type === 'enter');
    if (enter) {
      void effect('steps');
      void ambience(world.rooms[enter.room].ambience);
      await stage.wipe(() => stage.show(session.state, { from: enter.from }));
    } else stage.show(session.state);
    for (const e of events) {
      // Let an effect land before the voice comes in, without holding up the game.
      if (e.type === 'sound') await Promise.race([effect(e.name), new Promise((r) => setTimeout(r, 900))]);
      if (e.type === 'gain') { sound('gain'); stage.burst(null, ['#ffd046', '#f7f4ec']); }
      if (e.type === 'right') sound('right');
      if (e.type === 'wrong') sound('wrong');
      if (e.type === 'win') {
        sound('win');
        stage.burst(null, ['#ffd046', '#d63a4f', '#7fd6d8', '#62b04d'], 60);
      }
    }
  }

  async function hint() {
    if (busy) return;
    if (me().challenge) return act({ help: true });
    const move = await session.hint();
    if (!move) return story.tell([{ text: SPOKEN.explore }]);
    tray.clear();
    tray.suggest(move);
    story.tell([{ text: SPOKEN.tryThese }]);
    tools();
  }

  function tools() {
    const button = (art: string, label: string, onclick: () => void) => {
      const b = el('button', { className: 'tool', type: 'button', title: label, onclick }, picture(art, 2));
      b.ariaLabel = label;
      return b;
    };
    $('tools').replaceChildren(
      button('hint', UI.hint[lang], () => void hint()),
      button(voice.on ? 'voice-on' : 'voice-off', (voice.on ? UI.soundOff : UI.soundOn)[lang], () => {
        voice.toggle();
        if (voice.on) story.read();
        tools();
      }),
      button(tray.typing ? 'tiles' : 'keys', (tray.typing ? UI.tiles : UI.keyboard)[lang], () => {
        if (busy) return;
        tray.typing = !tray.typing;
        tray.clear();
        refresh();
        tools();
      }),
    );
  }

  stage.show(session.state, world.start.x);
  void ambience(world.rooms[me().room].ambience);
  tools();
  if (me().challenge) {
    story.tell([{ text: me().challenge!.prompt }], me().challenge!.word);
    refresh();
  } else void act({ verb: 'look' });
}
