// Bar Beat Counter: DOM wiring. Connects to LUNA, follows the focused session, and renders
// what logic.js computes. Every listener is kept so it can be released when the session
// changes.

const $ = (id) => document.getElementById(id);
let luna;
let session;
let releases = [];
const keep = (u) => releases.push(u);
const release = () => {
  for (const u of releases) u();
  releases = [];
};

// How many digits each LED field always shows (unlit digits stay faintly visible).
const DIGITS = { bar: 3, beat: 1, ticks: 3, time: 0, tempo: 3, meter: 0 };
const shown = {};
const led = (id, text) => {
  if (shown[id] !== text) Seg.set($(id), (shown[id] = text), DIGITS[id]);
};

function showEmpty(message) {
  $('status').textContent = message;
  led('bar', '');
  led('beat', '');
  led('ticks', '');
  led('time', '  :  . ');
  led('tempo', '');
  led('meter', ' / ');
}

async function bindSession() {
  release();
  session = luna.sessions.current();
  if (!session) {
    showEmpty('No session open');
    return;
  }
  await session.ready();
  $('status').textContent = session.name.value ?? session.uid;
  keep(session.name.onChange(() => ($('status').textContent = session.name.value ?? session.uid)));

  const t = session.transport;

  // Bar, beat and time. bindClock calls render on every playhead push and on every frame
  // while playing, so the counter moves smoothly even though LUNA reports the playhead only a
  // few times a second. Only text that changed is written, to keep repaints cheap.
  keep(
    Luna.bindClock($('time'), t, {
      render: (seconds) => {
        const pos = AddOnLogic.position(session, seconds);
        led('bar', pos.bar);
        led('beat', pos.beat);
        led('ticks', pos.ticks);
        led('time', AddOnLogic.timeText(seconds));
      },
    }),
  );

  const paintInfo = () => {
    led('tempo', AddOnLogic.tempoText(session).replace(' BPM', ''));
    led('meter', AddOnLogic.meterText(t));
  };
  const paintPlaying = () => document.body.classList.toggle('playing', t.playing.value === true);
  paintInfo();
  paintPlaying();
  keep(t.tempo.onChange(paintInfo));
  keep(t.timeSignature.onChange(paintInfo));
  keep(session.musical.timeline.onChange(paintInfo));
  keep(t.playing.onChange(paintPlaying));

  $('play').onclick = () => t.toggle();
  $('stop').onclick = () => t.stop();
  $('start').onclick = () => AddOnLogic.goToStart(session);
}

async function connect() {
  for (;;) {
    try {
      // Inside LUNA the page URL carries ?port=; in a browser this falls back to LUNA on
      // localhost.
      luna = await Luna.connect();
      break;
    } catch (e) {
      showEmpty(e instanceof Luna.NotRunning ? 'Waiting for LUNA…' : e.message);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  // LUNA's standard undo, redo, play and record keys, for any key this page does not handle.
  Luna.bindShortcuts(luna);
  await luna.sessions.ready();
  luna.sessions.focused.onChange(bindSession);
  luna.sessions.items.onChange(bindSession);
  luna.status.onChange(() => {
    if (luna.status.value === 'disconnected') $('status').textContent = 'Reconnecting…';
  });
  await bindSession();
}

connect();
