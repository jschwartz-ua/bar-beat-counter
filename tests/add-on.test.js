// Runs against Luna.MockEngine: no LUNA needed. `npm test`.
import { describe, expect, it } from 'vitest';
import { Luna } from '@uaudio/luna-builder-sdk';

globalThis.Luna = Luna; // logic.js is a classic script that reads the Luna global
await import('../logic.js');
const logic = globalThis.AddOnLogic;

async function connected() {
  const engine = new Luna.MockEngine();
  engine.addSession('abc', { name: 'Demo', tracks: ['Vocal', 'Bass', 'Drums'] });
  await engine.settled();
  const luna = await Luna.connect({ port_: engine.port() });
  const session = await luna.session();
  return { engine, luna, session };
}

describe('Bar Beat Counter', () => {
  it('starts at bar 1, beat 1', async () => {
    const { session } = await connected();
    expect(logic.position(session)).toMatchObject({ bar: '1', beat: '1', ticks: '000', text: '1|1|000' });
    expect(logic.timeText(session.transport.seconds)).toBe('00:00.0');
  });

  it('follows the playhead when LUNA moves it', async () => {
    const { engine, luna, session } = await connected();
    // Bar 2, beat 2 in 4/4 is five beats in.
    engine.setValue('/sessions/abc', 'location', {
      tick: Luna.TICKS_PER_BEAT * 5,
      bar_beat: { bar: 2, beat: 2, tick: 0 },
      tempo: 120,
      time_signature: { numerator: 4, denominator: 4 },
    });
    await engine.settled();
    await luna.settled();
    expect(logic.position(session).text).toBe('2|2|000');
    expect(logic.timeText(session.transport.seconds)).toBe('00:02.5'); // 5 beats at 120 BPM
  });

  it('moves smoothly between playhead updates', async () => {
    const { session } = await connected();
    const t = session.transport;
    // Half a second past the last update at 120 BPM is one beat later.
    expect(logic.position(session, t.seconds + 0.5).text).toBe('1|2|000');
    // Two seconds later is the next bar.
    expect(logic.position(session, t.seconds + 2).text).toBe('2|1|000');
  });

  it('shows tempo and time signature', async () => {
    const { session } = await connected();
    expect(logic.tempoText(session)).toBe('120 BPM');
    expect(logic.meterText(session.transport)).toBe('4/4');
  });

  it('follows a tempo change', async () => {
    const { engine, luna, session } = await connected();
    await session.musical.setTempo(90);
    await engine.settled();
    await luna.settled();
    expect(logic.tempoText(session)).toBe('90 BPM');
    // At 90 BPM one beat lasts 2/3 of a second.
    expect(logic.position(session, session.transport.seconds + 2 / 3).text).toBe('1|2|000');
  });

  it('goes to the start of bar 1', async () => {
    const { engine, luna, session } = await connected();
    await session.transport.seek({ bar: 5 });
    await engine.settled();
    await luna.settled();
    expect(logic.position(session).text).toBe('5|1|000');
    await logic.goToStart(session);
    await engine.settled();
    await luna.settled();
    expect(logic.position(session).text).toBe('1|1|000');
  });
});
