// The Clockmaker's Last Hour: a point-and-click escape room in one frame.
// Three locks hold the workshop door: a chained padlock (find the brass key),
// a four-digit keypad (the stopped clock knows the code) and three symbol
// dials (the painting and the rug agree on the order). Search the room,
// carry what you find in the inventory bar, select an item, then use it.
import { W, H, rr, drawRoom, drawSymbol, drawItemIcon } from './art.js';
import { sfx, setSound, soundOn } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const KEYPAD_CODE = '0817';
const DIAL_ANSWER = ['moon', 'star', 'sun'];
const DIAL_FACES = ['sun', 'moon', 'star', 'gear', 'key'];
const ITEM_NAMES = {
  screwdriver: 'Screwdriver',
  'brass-key': 'Brass key',
  'pocket-watch': 'Pocket watch',
  note: "Maker's note",
};

function freshState() {
  return {
    screen: 'title', // title | play | escaped
    inventory: [],
    selected: null,
    screwdriverTaken: false,
    watchTaken: false,
    drawerOpen: false,
    keyTaken: false,
    padlockOpen: false,
    keypadOpen: false,
    dialOpen: false,
    dials: ['gear', 'key', 'sun'],
    paintingTilted: false,
    noteRead: false,
    clockSeen: false,
    escaped: false,
    overlay: null, // keypad | dial | note | painting | clock | help
    keypadEntry: '',
    message: 'The door is chained, coded and dialled shut. Three locks. One room. Start searching.',
    clicks: 0,
    hintsUsed: 0,
    startedAt: null,
    finishedIn: null,
    shake: 0,
    toast: null,
  };
}
let state = freshState();
let mouse = { x: -100, y: -100 };
let hoverId = null;

function say(text) {
  state.message = text;
  statusEl.textContent = text;
}
function toast(text) { state.toast = { text, until: performance.now() + 2600 }; }
function locksOpen() {
  return (state.padlockOpen ? 1 : 0) + (state.keypadOpen ? 1 : 0) + (state.dialOpen ? 1 : 0);
}
function give(item) {
  if (!state.inventory.includes(item)) state.inventory.push(item);
  state.selected = item;
}
function elapsed() {
  if (!state.startedAt) return 0;
  if (state.finishedIn != null) return state.finishedIn;
  return (performance.now() - state.startedAt) / 1000;
}
function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---- hotspots -------------------------------------------------------------
// Rectangles in the 1280x720 scene. Order matters: first match wins, so the
// small lock plates sit above the big door.
const HOTSPOTS = [
  { id: 'padlock', label: 'Chained padlock', x: 1030, y: 288, w: 120, h: 84 },
  { id: 'keypad', label: 'Keypad lock', x: 1112, y: 382, w: 70, h: 90 },
  { id: 'dials', label: 'Symbol dials', x: 1018, y: 132, w: 144, h: 84 },
  { id: 'door', label: 'Workshop door', x: 992, y: 108, w: 196, h: 402 },
  { id: 'drawer', label: 'Desk drawer', x: 572, y: 418, w: 124, h: 58 },
  { id: 'note', label: 'Note on the desk', x: 462, y: 372, w: 96, h: 38 },
  { id: 'desk', label: 'Work desk', x: 444, y: 356, w: 278, h: 120 },
  { id: 'plant', label: 'Potted fern', x: 836, y: 380, w: 104, h: 132 },
  { id: 'clock', label: 'Grandfather clock', x: 726, y: 92, w: 104, h: 418 },
  { id: 'painting', label: 'Lighthouse painting', x: 487, y: 95, w: 214, h: 164 },
  { id: 'calendar', label: 'Calendar', x: 866, y: 118, w: 84, h: 104 },
  { id: 'window', label: 'Rainy window', x: 276, y: 86, w: 192, h: 252 },
  { id: 'bookshelf', label: 'Bookshelf', x: 84, y: 118, w: 168, h: 392 },
  { id: 'rug', label: 'Patterned rug', x: 420, y: 528, w: 500, h: 84 },
];
const BUTTONS = [
  { id: 'hint', label: 'Hint', x: 1012, y: 10, w: 76, h: 34 },
  { id: 'sound', label: 'Sound', x: 1096, y: 10, w: 84, h: 34 },
  { id: 'restart', label: 'Restart', x: 1188, y: 10, w: 82, h: 34 },
];

function inventorySlot(i) { return { x: 356 + i * 86, y: 642, w: 76, h: 68 }; }
function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }

// ---- puzzle logic ---------------------------------------------------------
function objectiveHint() {
  if (!state.screwdriverTaken) return 'Something red is poking out of the fern pot. Take a closer look at the plant.';
  if (!state.drawerOpen) return 'Select the screwdriver in your inventory, then click the screwed-shut desk drawer.';
  if (!state.keyTaken) return 'The drawer is open. Take what is inside.';
  if (!state.padlockOpen) return 'Select the brass key, then click the chained padlock on the door.';
  if (!state.keypadOpen) return 'The grandfather clock stopped at a very specific time. Four digits, hour then minute — try them on the keypad.';
  if (!state.dialOpen) return 'The painting stacks a moon over a star over a sun, and the rug repeats it. Set the three dials in that order, then pull the lever.';
  return 'All three locks are open. Click the door and walk out into the dawn.';
}

function useHotspot(id) {
  state.clicks++;
  switch (id) {
    case 'plant':
      if (!state.screwdriverTaken) {
        state.screwdriverTaken = true;
        give('screwdriver');
        sfx.pickup();
        toast('Picked up: Screwdriver');
        say('Buried in the fern soil: a red-handled screwdriver. Someone hid their tools well. It is selected in your inventory.');
      } else { sfx.examine(); say('Just a fern now, enjoying the rain on the window.'); }
      break;
    case 'drawer':
      if (state.drawerOpen) {
        if (!state.keyTaken) {
          state.keyTaken = true;
          give('brass-key');
          sfx.pickup();
          toast('Picked up: Brass key');
          say('Inside the drawer, on green felt: a heavy brass key. That shape matches the padlock chain.');
        } else { sfx.examine(); say('The drawer holds green felt, a smell of machine oil, and nothing else.'); }
      } else if (state.selected === 'screwdriver') {
        state.drawerOpen = true;
        sfx.unlock();
        toast('Drawer open');
        say('Four screws out, and the drawer sighs open. Something brass glints inside — click the drawer again to take it.');
      } else if (state.inventory.includes('screwdriver')) {
        sfx.denied();
        say('The drawer front is held by four screws. Select the screwdriver in your inventory first, then click the drawer.');
      } else {
        sfx.denied();
        state.shake = 6;
        say('Locked tight — actually screwed shut, four screws in the corners. You need a screwdriver.');
      }
      break;
    case 'note':
      state.noteRead = true;
      if (!state.inventory.includes('note')) give('note');
      state.overlay = 'note';
      sfx.examine();
      break;
    case 'desk':
      sfx.examine();
      say('Gear blanks, tweezers, a cold cup of tea. The note and the drawer are the interesting parts.');
      break;
    case 'clock':
      state.clockSeen = true;
      state.overlay = 'clock';
      sfx.examine();
      break;
    case 'painting':
      state.paintingTilted = true;
      state.overlay = 'painting';
      sfx.examine();
      break;
    case 'calendar':
      sfx.examine();
      say('December. The 17th is circled three times in red. Whatever happened here, it happened on the 17th.');
      break;
    case 'window':
      sfx.examine();
      say('Rain, rooftops, one lit window far away. The glass is thick and the latch is painted shut. The door is the way out.');
      break;
    case 'bookshelf':
      if (!state.watchTaken) {
        state.watchTaken = true;
        give('pocket-watch');
        sfx.pickup();
        toast('Picked up: Pocket watch');
        say('Between Horology and Gear Cutting: a silver pocket watch, still ticking. A keepsake — and proof you searched properly.');
      } else {
        sfx.examine();
        say('Horology, gear cutting, escapements. The clockmaker read about time the way sailors read about weather.');
      }
      break;
    case 'rug':
      sfx.examine();
      say('The rug border repeats a little sky, over and over: moon, star, sun. Moon, star, sun. It feels deliberate.');
      break;
    case 'padlock':
      if (state.padlockOpen) { sfx.examine(); say('The chain hangs loose. One lock down.'); }
      else if (state.selected === 'brass-key') {
        state.padlockOpen = true;
        sfx.unlock();
        toast(`Lock open — ${locksOpen()} of 3`);
        say('The brass key turns with a deep, satisfying clunk. The chain slides off the door. ' +
          (locksOpen() === 3 ? 'That was the last lock — click the door!' : `${3 - locksOpen()} lock${locksOpen() === 2 ? '' : 's'} to go.`));
      } else if (state.inventory.includes('brass-key')) {
        sfx.denied();
        say('That padlock wants the brass key. Select it in your inventory, then click the padlock.');
      } else {
        sfx.denied();
        state.shake = 6;
        say('A heavy brass padlock on a chain. The key must be somewhere in this room.');
      }
      break;
    case 'keypad':
      if (state.keypadOpen) { sfx.examine(); say('The keypad glows green: OPEN.'); }
      else { state.overlay = 'keypad'; state.keypadEntry = ''; sfx.click(); }
      break;
    case 'dials':
      if (state.dialOpen) { sfx.examine(); say('Moon, star, sun — the dials sit still and satisfied.'); }
      else { state.overlay = 'dial'; sfx.click(); }
      break;
    case 'door':
      if (locksOpen() === 3) escape();
      else {
        sfx.denied();
        state.shake = 8;
        const missing = [
          !state.padlockOpen && 'the chained padlock',
          !state.keypadOpen && 'the keypad',
          !state.dialOpen && 'the symbol dials',
        ].filter(Boolean).join(', ');
        say(`The door does not move. Still holding it: ${missing}.`);
      }
      break;
  }
}

function escape() {
  state.escaped = true;
  state.screen = 'escaped';
  state.finishedIn = elapsed();
  state.overlay = null;
  sfx.creak();
  setTimeout(() => sfx.win(), 450);
  say('Dawn, wet rooftops, and the whole city waking up. You are out.');
}

function pressKeypadDigit(d) {
  if (state.keypadEntry.length >= 4) return;
  state.keypadEntry += d;
  sfx.keyBeep(Number(d));
  if (state.keypadEntry.length === 4) {
    if (state.keypadEntry === KEYPAD_CODE) {
      state.keypadOpen = true;
      state.overlay = null;
      sfx.unlock();
      toast(`Keypad open — ${locksOpen()} of 3 locks`);
      say('0-8-1-7. The hour the clock stopped, on the day the calendar circled. The keypad chirps green. ' +
        (locksOpen() === 3 ? 'That was the last lock — click the door!' : ''));
    } else {
      sfx.denied();
      state.shake = 8;
      state.keypadEntry = '';
      say('Four red blinks. Wrong code. The clock and the calendar are both trying to tell you something.');
    }
  }
}

function turnDial(i) {
  const at = DIAL_FACES.indexOf(state.dials[i]);
  state.dials[i] = DIAL_FACES[(at + 1) % DIAL_FACES.length];
  sfx.dialTick();
}
function pullLever() {
  if (state.dials.join() === DIAL_ANSWER.join()) {
    state.dialOpen = true;
    state.overlay = null;
    sfx.unlock();
    toast(`Dials open — ${locksOpen()} of 3 locks`);
    say('Moon, star, sun. Inside the door, three bolts slide home with a sound like a sigh. ' +
      (locksOpen() === 3 ? 'That was the last lock — click the door!' : ''));
  } else {
    sfx.denied();
    state.shake = 8;
    say('The lever moves a finger-width and stops. The dials are in the wrong order. The painting knows; so does the rug.');
  }
}

function startGame() {
  const keepSound = soundOn();
  state = freshState();
  state.screen = 'play';
  state.startedAt = performance.now();
  setSound(keepSound);
  say(state.message);
  sfx.click();
}

// ---- overlays -------------------------------------------------------------
// Each overlay returns its clickable regions so input and drawing agree.
function overlayRegions() {
  if (!state.overlay) return [];
  const regions = [{ id: 'close', x: 884, y: 128, w: 44, h: 44, label: 'Close' }];
  if (state.overlay === 'keypad') {
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
    keys.forEach((k, i) => {
      regions.push({ id: `key:${k}`, label: k, x: 548 + (i % 3) * 68, y: 330 + Math.floor(i / 3) * 62, w: 58, h: 52 });
    });
  }
  if (state.overlay === 'dial') {
    for (let i = 0; i < 3; i++) {
      regions.push({ id: `dial:${i}`, label: `Dial ${i + 1}`, x: 500 + i * 104, y: 268, w: 92, h: 92 });
    }
    regions.push({ id: 'lever', label: 'Pull the lever', x: 540, y: 452, w: 200, h: 54 });
  }
  return regions;
}

function handleOverlayClick(id) {
  if (id === 'close') { state.overlay = null; sfx.click(); return; }
  if (id.startsWith('key:')) {
    const k = id.slice(4);
    if (k === 'C') { state.keypadEntry = ''; sfx.click(); }
    else if (k === '⌫') { state.keypadEntry = state.keypadEntry.slice(0, -1); sfx.click(); }
    else pressKeypadDigit(k);
    return;
  }
  if (id.startsWith('dial:')) { turnDial(Number(id.slice(5))); return; }
  if (id === 'lever') pullLever();
}

// ---- input ----------------------------------------------------------------
function toScene(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) / rect.width * W,
    y: (ev.clientY - rect.top) / rect.height * H,
  };
}

canvas.addEventListener('pointermove', (ev) => {
  mouse = toScene(ev);
  hoverId = null;
  if (state.screen === 'play' && !state.overlay) {
    const hit = HOTSPOTS.find((h) => inRect(mouse.x, mouse.y, h));
    hoverId = hit ? hit.id : null;
  }
  canvas.style.cursor = hoverId || state.overlay || state.screen !== 'play' ? 'pointer' : 'default';
});

canvas.addEventListener('pointerdown', (ev) => {
  const p = toScene(ev);
  mouse = p;
  if (state.screen === 'title') { startGame(); return; }
  if (state.screen === 'escaped') {
    if (inRect(p.x, p.y, { x: 520, y: 548, w: 240, h: 56 })) startGame();
    return;
  }
  const button = BUTTONS.find((b) => inRect(p.x, p.y, b));
  if (button) {
    if (button.id === 'hint') {
      state.hintsUsed++;
      say(`Hint: ${objectiveHint()}`);
      sfx.examine();
    } else if (button.id === 'sound') {
      setSound(!soundOn());
      toast(soundOn() ? 'Sound on' : 'Sound off');
      sfx.click();
    } else if (button.id === 'restart') startGame();
    return;
  }
  if (state.overlay) {
    const region = overlayRegions().find((r) => inRect(p.x, p.y, r));
    if (region) handleOverlayClick(region.id);
    else if (!inRect(p.x, p.y, { x: 352, y: 112, w: 576, h: 440 })) state.overlay = null;
    return;
  }
  // Inventory slots select (or examine) an item.
  for (let i = 0; i < state.inventory.length; i++) {
    if (inRect(p.x, p.y, inventorySlot(i))) {
      const item = state.inventory[i];
      if (item === 'note') { state.overlay = 'note'; sfx.examine(); }
      else if (item === 'pocket-watch') {
        sfx.examine();
        say('The pocket watch ticks on, indifferent. Inside the case, engraved: "For E. — mind the hour."');
      } else {
        state.selected = state.selected === item ? null : item;
        sfx.click();
        say(state.selected ? `${ITEM_NAMES[item]} selected. Now click where it belongs.` : `${ITEM_NAMES[item]} put away.`);
      }
      return;
    }
  }
  const hit = HOTSPOTS.find((h) => inRect(p.x, p.y, h));
  if (hit) useHotspot(hit.id);
});

window.addEventListener('keydown', (ev) => {
  if (state.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { startGame(); return; }
  if (state.screen !== 'play') return;
  if (ev.key === 'Escape') state.overlay = null;
  else if (ev.key.toLowerCase() === 'h') { state.hintsUsed++; say(`Hint: ${objectiveHint()}`); }
  else if (state.overlay === 'keypad' && /^[0-9]$/.test(ev.key)) pressKeypadDigit(ev.key);
  else if (state.overlay === 'keypad' && ev.key === 'Backspace') {
    state.keypadEntry = state.keypadEntry.slice(0, -1);
  }
});

// ---- drawing the interface ------------------------------------------------
function panel(x, y, w, h, fill = 'rgba(18,16,28,0.92)', stroke = 'rgba(232,200,122,0.55)') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
}

function drawTopBar() {
  ctx.fillStyle = 'rgba(13,12,22,0.94)';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = '#f0d9a8';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText("The Clockmaker's Last Hour", 22, 28);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#b9b3cc';
  ctx.fillText(`⏱ ${fmtTime(elapsed())}`, 408, 28);
  // Three lock pips.
  const locks = [
    ['Padlock', state.padlockOpen], ['Keypad', state.keypadOpen], ['Dials', state.dialOpen],
  ];
  locks.forEach(([name, open], i) => {
    const x = 540 + i * 148;
    ctx.fillStyle = open ? 'rgba(70,160,105,0.28)' : 'rgba(255,255,255,0.07)';
    rr(ctx, x, 11, 136, 32, 16); ctx.fill();
    ctx.strokeStyle = open ? '#57c785' : 'rgba(232,200,122,0.4)';
    ctx.lineWidth = 1.6;
    rr(ctx, x, 11, 136, 32, 16); ctx.stroke();
    ctx.fillStyle = open ? '#9fe8bb' : '#d8d2c2';
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${open ? '✓' : '🔒'} ${name}`, x + 68, 28);
  });
  for (const b of BUTTONS) {
    const label = b.id === 'sound' ? (soundOn() ? 'Sound on' : 'Sound off') : b.label;
    ctx.fillStyle = inRect(mouse.x, mouse.y, b) ? 'rgba(232,200,122,0.28)' : 'rgba(255,255,255,0.08)';
    rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(232,200,122,0.5)';
    ctx.lineWidth = 1.6;
    rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.stroke();
    ctx.fillStyle = '#f0d9a8';
    ctx.font = '15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
}

function wrapText(text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
  return Math.min(lines.length, maxLines);
}

function drawBottomBar() {
  ctx.fillStyle = 'rgba(13,12,22,0.96)';
  ctx.fillRect(0, 620, W, 100);
  ctx.strokeStyle = 'rgba(232,200,122,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 620); ctx.lineTo(W, 620); ctx.stroke();
  // Narration.
  ctx.fillStyle = '#e8e2d2';
  ctx.font = '17px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  wrapText(state.message, 24, 636, 316, 22, 3);
  // Inventory.
  ctx.fillStyle = '#b9b3cc';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('INVENTORY — click an item to select it', 356, 626);
  for (let i = 0; i < 5; i++) {
    const slot = inventorySlot(i);
    const item = state.inventory[i];
    ctx.fillStyle = item && state.selected === item ? 'rgba(232,200,122,0.30)' : 'rgba(255,255,255,0.06)';
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 10); ctx.fill();
    ctx.strokeStyle = item && state.selected === item ? '#e8c87a' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = item && state.selected === item ? 2.6 : 1.4;
    rr(ctx, slot.x, slot.y, slot.w, slot.h, 10); ctx.stroke();
    if (item) {
      drawItemIcon(ctx, item, slot.x + slot.w / 2, slot.y + 30, 44);
      ctx.fillStyle = '#f0d9a8';
      ctx.font = '12.5px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(ITEM_NAMES[item], slot.x + slot.w / 2, slot.y + slot.h - 15);
      ctx.textAlign = 'left';
    }
  }
  // Objective reminder on the right.
  ctx.fillStyle = '#b9b3cc';
  ctx.font = 'italic 15.5px Georgia, serif';
  const goal = state.screen === 'escaped'
    ? 'You escaped. The workshop keeps its secrets.'
    : locksOpen() === 3
      ? 'All three locks are open — click the door.'
      : `Goal: open ${3 - locksOpen()} more lock${locksOpen() === 2 ? '' : 's'} and leave by the door.`;
  wrapText(goal, 812, 640, 444, 21, 3);
}

function drawHover() {
  if (!hoverId || state.overlay || state.screen !== 'play') return;
  const h = HOTSPOTS.find((s) => s.id === hoverId);
  if (!h) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,138,0.95)';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([8, 6]);
  rr(ctx, h.x, h.y, h.w, h.h, 10); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = 'bold 15px Georgia, serif';
  const tw = ctx.measureText(h.label).width + 22;
  const lx = Math.min(Math.max(mouse.x - tw / 2, 8), W - tw - 8);
  const ly = Math.max(h.y - 40, 62);
  ctx.fillStyle = 'rgba(13,12,22,0.92)';
  rr(ctx, lx, ly, tw, 30, 15); ctx.fill();
  ctx.strokeStyle = 'rgba(232,200,122,0.7)';
  ctx.lineWidth = 1.6;
  rr(ctx, lx, ly, tw, 30, 15); ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(h.label, lx + tw / 2, ly + 16);
  ctx.restore();
}

function drawOverlay() {
  if (!state.overlay) return;
  ctx.fillStyle = 'rgba(6,6,12,0.62)';
  ctx.fillRect(0, 54, W, 566);
  panel(352, 112, 576, 440);
  ctx.fillStyle = '#f0d9a8';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const titles = {
    keypad: 'Keypad lock', dial: 'Symbol dials', note: "The clockmaker's note",
    painting: 'The lighthouse painting', clock: 'The grandfather clock', help: 'How to play',
  };
  ctx.fillText(titles[state.overlay], 640, 152);
  // Close button.
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  rr(ctx, 884, 128, 44, 44, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(232,200,122,0.6)';
  ctx.lineWidth = 1.8;
  rr(ctx, 884, 128, 44, 44, 10); ctx.stroke();
  ctx.fillStyle = '#f0d9a8';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('✕', 906, 151);

  ctx.textAlign = 'left';
  if (state.overlay === 'note') {
    ctx.fillStyle = '#e9dfc8';
    rr(ctx, 452, 196, 376, 286, 6); ctx.fill();
    ctx.fillStyle = '#43392c';
    ctx.font = 'italic 19px Georgia, serif';
    const lines = [
      'If you are reading this, the door',
      'has done its job and kept you in.',
      '',
      'Three locks, three habits of mine:',
      'I hide tools where green things grow,',
      'I set codes by the hour I stopped,',
      'and I paint the sky in the order',
      'it keeps. Mind the hour. — E.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, 486, 238 + i * 30));
  } else if (state.overlay === 'clock') {
    const cx = 520, cy = 330;
    ctx.fillStyle = '#f2e7cd';
    ctx.beginPath(); ctx.arc(cx, cy, 118, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a652c';
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(cx, cy, 118, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#33303a';
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('XII', cx, cy - 88);
    ctx.fillText('III', cx + 88, cy);
    ctx.fillText('VI', cx, cy + 92);
    ctx.fillText('IX', cx - 88, cy);
    const hourA = ((8 + 17 / 60) / 12) * Math.PI * 2;
    const minA = (17 / 60) * Math.PI * 2;
    ctx.strokeStyle = '#26242e';
    ctx.lineCap = 'round';
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(hourA) * 64, cy - Math.cos(hourA) * 64); ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(minA) * 94, cy - Math.cos(minA) * 94); ctx.stroke();
    ctx.fillStyle = '#8a652c';
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8e2d2';
    ctx.font = '18px Georgia, serif';
    ctx.textAlign = 'left';
    wrapText('The hands stopped at eight-seventeen and never moved again. The pendulum still swings, as if the clock is only pretending. 8:17 — four digits, if a keypad ever asked.', 672, 252, 222, 25, 7);
  } else if (state.overlay === 'painting') {
    // The stacked sky, enlarged.
    const sky = ctx.createLinearGradient(0, 196, 0, 482);
    sky.addColorStop(0, '#1a2b52'); sky.addColorStop(0.6, '#31507e'); sky.addColorStop(1, '#274b63');
    ctx.fillStyle = sky;
    rr(ctx, 430, 196, 420, 286, 6); ctx.fill();
    ctx.strokeStyle = '#c9a254';
    ctx.lineWidth = 5;
    rr(ctx, 430, 196, 420, 286, 6); ctx.stroke();
    drawSymbol(ctx, 'moon', 540, 258, 44, '#f4ead2');
    drawSymbol(ctx, 'star', 540, 340, 38, '#ffe9a8');
    drawSymbol(ctx, 'sun', 540, 424, 40, '#ffb45e');
    ctx.fillStyle = '#e8e2d2';
    ctx.font = '19px Georgia, serif';
    ctx.fillText('moon', 612, 258);
    ctx.fillText('star', 612, 340);
    ctx.fillText('sun', 612, 424);
    ctx.font = 'italic 16.5px Georgia, serif';
    ctx.fillStyle = '#b9b3cc';
    ctx.fillText('Top to bottom, the order the sky keeps.', 478, 512);
  } else if (state.overlay === 'keypad') {
    ctx.fillStyle = '#b9b3cc';
    ctx.font = '17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Four digits. The room remembers them.', 640, 196);
    // Display.
    ctx.fillStyle = '#101018';
    rr(ctx, 548, 222, 184, 64, 10); ctx.fill();
    ctx.strokeStyle = '#c9a254';
    ctx.lineWidth = 2.4;
    rr(ctx, 548, 222, 184, 64, 10); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#ffd98a';
      ctx.font = 'bold 40px monospace';
      ctx.fillText(state.keypadEntry[i] ?? '·', 584 + i * 38, 256);
    }
    for (const r of overlayRegions().filter((x) => x.id.startsWith('key:'))) {
      const hot = inRect(mouse.x, mouse.y, r);
      ctx.fillStyle = hot ? 'rgba(232,200,122,0.35)' : 'rgba(255,255,255,0.09)';
      rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(232,200,122,0.55)';
      ctx.lineWidth = 1.8;
      rr(ctx, r.x, r.y, r.w, r.h, 10); ctx.stroke();
      ctx.fillStyle = '#f0d9a8';
      ctx.font = 'bold 23px Georgia, serif';
      ctx.fillText(r.label, r.x + r.w / 2, r.y + r.h / 2 + 1);
    }
  } else if (state.overlay === 'dial') {
    ctx.fillStyle = '#b9b3cc';
    ctx.font = '17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click a dial to turn it. Then pull the lever.', 640, 200);
    for (let i = 0; i < 3; i++) {
      const cx = 546 + i * 104, cy = 314;
      ctx.fillStyle = '#17141f';
      ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9a254';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        ctx.strokeStyle = 'rgba(232,200,122,0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 39, cy + Math.sin(a) * 39);
        ctx.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
        ctx.stroke();
      }
      drawSymbol(ctx, state.dials[i], cx, cy, 34, '#f0cd72');
      ctx.fillStyle = '#b9b3cc';
      ctx.font = '15px Georgia, serif';
      ctx.fillText(state.dials[i], cx, cy + 68);
    }
    const lever = overlayRegions().find((r) => r.id === 'lever');
    ctx.fillStyle = inRect(mouse.x, mouse.y, lever) ? 'rgba(87,199,133,0.4)' : 'rgba(87,199,133,0.22)';
    rr(ctx, lever.x, lever.y, lever.w, lever.h, 12); ctx.fill();
    ctx.strokeStyle = '#57c785';
    ctx.lineWidth = 2.4;
    rr(ctx, lever.x, lever.y, lever.w, lever.h, 12); ctx.stroke();
    ctx.fillStyle = '#c9f4da';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('Pull the lever', 640, lever.y + lever.h / 2 + 1);
  }
  ctx.textAlign = 'left';
}

function drawTitle() {
  ctx.fillStyle = 'rgba(8,8,16,0.55)';
  ctx.fillRect(0, 54, W, 566);
  panel(290, 150, 700, 392);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#b9b3cc';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('A POINT-AND-CLICK ESCAPE ROOM', 640, 198);
  ctx.fillStyle = '#f7e3b0';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText("The Clockmaker's", 640, 252);
  ctx.fillText('Last Hour', 640, 312);
  ctx.fillStyle = '#e8e2d2';
  ctx.font = '18.5px Georgia, serif';
  wrapTextCentered('You woke in a locked workshop at night. The door has three locks — a chain, a keypad and three symbol dials — and every answer is hidden in plain sight in this one room.', 640, 362, 596, 27);
  ctx.fillStyle = '#b9b3cc';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('Search with the mouse · select an item, then use it · H for a hint', 640, 452);
  ctx.fillStyle = 'rgba(232,200,122,0.9)';
  rr(ctx, 500, 478, 280, 46, 23); ctx.fill();
  ctx.fillStyle = '#2c2117';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Click anywhere to begin', 640, 502);
  ctx.textAlign = 'left';
}
function wrapTextCentered(text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, cx, y + i * lineHeight));
}

function drawEscaped() {
  panel(360, 150, 560, 452);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9fe8bb';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('You escaped!', 640, 216);
  ctx.fillStyle = '#e8e2d2';
  ctx.font = '18.5px Georgia, serif';
  wrapTextCentered('The chain, the code and the little painted sky all gave way. Behind you, the grandfather clock ticks once — approvingly — and stops for good.', 640, 272, 476, 27);
  const secs = state.finishedIn ?? 0;
  const rating = secs < 180 && state.hintsUsed === 0 ? 'Master of the hour ★★★'
    : secs < 420 ? 'Sharp-eyed escapee ★★' : 'Out before breakfast ★';
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#f0d9a8';
  ctx.fillText(`Time ${fmtTime(secs)}   ·   Clicks ${state.clicks}   ·   Hints ${state.hintsUsed}`, 640, 392);
  ctx.fillText(state.watchTaken ? 'Bonus: you found the pocket watch ✓' : 'Bonus missed: a pocket watch hides in the bookshelf', 640, 432);
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(rating, 640, 482);
  ctx.fillStyle = 'rgba(232,200,122,0.9)';
  rr(ctx, 520, 548, 240, 56, 28); ctx.fill();
  ctx.fillStyle = '#2c2117';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('Play again', 640, 577);
  ctx.textAlign = 'left';
}

function drawToast() {
  if (!state.toast || performance.now() > state.toast.until) return;
  ctx.font = 'bold 17px Georgia, serif';
  const tw = ctx.measureText(state.toast.text).width + 36;
  ctx.fillStyle = 'rgba(20,40,28,0.94)';
  rr(ctx, W / 2 - tw / 2, 66, tw, 38, 19); ctx.fill();
  ctx.strokeStyle = '#57c785';
  ctx.lineWidth = 2;
  rr(ctx, W / 2 - tw / 2, 66, tw, 38, 19); ctx.stroke();
  ctx.fillStyle = '#c9f4da';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.toast.text, W / 2, 86);
  ctx.textAlign = 'left';
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function frame(now) {
  requestAnimationFrame(frame);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d0f16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake * 0.6);
    state.shake *= 0.82;
    if (state.shake < 0.4) state.shake = 0;
  }
  drawRoom(ctx, state, now / 1000);
  drawHover();
  drawTopBar();
  drawBottomBar();
  if (state.screen === 'title') drawTitle();
  if (state.screen === 'escaped') drawEscaped();
  drawOverlay();
  drawToast();
}

// ---- screenshot staging ---------------------------------------------------
// ?shot=start|room|dial|end stages a real state of the game for the entry
// screenshots: the title, a searched room, the dial puzzle, and the escape.
function stageShot(name) {
  state = freshState();
  state.startedAt = performance.now() - 154000;
  if (name === 'start') {
    state.screen = 'title';
  } else if (name === 'room') {
    state.screen = 'play';
    state.screwdriverTaken = true;
    state.drawerOpen = true;
    state.keyTaken = true;
    state.noteRead = true;
    state.paintingTilted = true;
    state.inventory = ['screwdriver', 'brass-key', 'note'];
    state.selected = 'brass-key';
    say('Inside the drawer, on green felt: a heavy brass key. That shape matches the padlock chain.');
    mouse = { x: 1090, y: 330 };
    hoverId = 'padlock';
  } else if (name === 'dial') {
    state.screen = 'play';
    state.screwdriverTaken = true;
    state.drawerOpen = true;
    state.keyTaken = true;
    state.watchTaken = true;
    state.padlockOpen = true;
    state.keypadOpen = true;
    state.paintingTilted = true;
    state.dials = ['moon', 'star', 'gear'];
    state.inventory = ['screwdriver', 'brass-key', 'pocket-watch', 'note'];
    state.overlay = 'dial';
    say('Two locks open. The painting stacks a moon over a star over a sun — one dial still to turn.');
  } else if (name === 'end') {
    state.screen = 'escaped';
    state.escaped = true;
    state.screwdriverTaken = true;
    state.drawerOpen = true;
    state.keyTaken = true;
    state.watchTaken = true;
    state.padlockOpen = true;
    state.keypadOpen = true;
    state.dialOpen = true;
    state.dials = [...DIAL_ANSWER];
    state.inventory = ['screwdriver', 'brass-key', 'pocket-watch', 'note'];
    state.clicks = 23;
    state.hintsUsed = 0;
    state.finishedIn = 154;
    say('Dawn, wet rooftops, and the whole city waking up. You are out.');
  }
  let painted = 0;
  function paint(now) {
    frameOnce(now);
    painted++;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}
function frameOnce(now) {
  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d0f16';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  drawRoom(ctx, state, 12.4);
  drawHover();
  drawTopBar();
  drawBottomBar();
  if (state.screen === 'title') drawTitle();
  if (state.screen === 'escaped') drawEscaped();
  drawOverlay();
  void now;
}

if (shot) stageShot(shot);
else {
  say(state.message);
  requestAnimationFrame(frame);
}
