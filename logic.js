// Bar Beat Counter: logic that does not touch the DOM, so tests can exercise it against Luna.MockEngine.
//
// Everything here takes SDK objects (a Luna.Session) and returns plain data or performs an
// engine action. main.js turns the data into DOM. Keep it that way and the tests stay fast
// and LUNA-free.

const AddOnLogic = {
  /**
   * The playhead tick for an estimated wall-clock time. LUNA sends the playhead only several
   * times a second; Luna.bindClock estimates the seconds in between, and this turns that
   * estimate back into a tick so the bar and beat move as smoothly as the clock.
   */
  tickAt(session, seconds) {
    const t = session.transport;
    if (seconds === undefined) return t.tick;
    const timeline = session.musical.timeline;
    const bpm = timeline.tempoLoaded ? timeline.tempoAt(t.tick) : t.tempo.value;
    if (!bpm) return t.tick;
    return t.tick + Luna.secondsToTicks(seconds - t.seconds, bpm);
  },

  /** Bar, beat and ticks as display strings, e.g. { bar: '5', beat: '3', ticks: '240' }. */
  position(session, seconds) {
    const tick = AddOnLogic.tickAt(session, seconds);
    const text = session.musical.timeline.formatBarBeat(tick); // "5|3|240", LUNA's counter
    const [bar = '-', beat = '-', ticks = '---'] = text.split('|');
    return { bar, beat, ticks, text };
  },

  /** Clock text, e.g. "01:30.5". */
  timeText(seconds) {
    return Luna.formatMinSec(seconds, { fraction: 1 });
  },

  /**
   * Tempo at the playhead, e.g. "120 BPM", or "-- BPM" until LUNA reports it. Read from the
   * session's tempo map, so a tempo edit shows even while the transport is stopped.
   */
  tempoText(session) {
    const t = session.transport;
    const timeline = session.musical.timeline;
    const bpm = timeline.tempoLoaded ? timeline.tempoAt(t.tick) : t.tempo.value;
    if (typeof bpm !== 'number') return '-- BPM';
    return `${Math.round(bpm * 100) / 100} BPM`;
  },

  /** Time signature text, e.g. "4/4". */
  meterText(transport) {
    return Luna.formatTimeSignature(transport.timeSignature.value);
  },

  /** Move the playhead to the downbeat of bar 1. */
  async goToStart(session) {
    await session.transport.seek({ bar: 1 });
  },
};

globalThis.AddOnLogic = AddOnLogic;
