import { describe, expect, it } from 'vitest';
import { enWav, zip } from '../src/studio.ts';
describe('le studio', () => {
  it('coupe les silences et égalise le volume', async () => {
    const hz = 44100, x = new Float32Array(hz * 2); for (let i = hz * 0.8; i < hz * 1.2; i++) x[i] = 0.2 * Math.sin(i / 20);
    const d = new DataView(await enWav(x, hz).arrayBuffer()), n = (d.byteLength - 44) / 2; expect(n / hz).toBeGreaterThan(0.45); expect(n / hz).toBeLessThan(0.65);
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d.getInt16(44 + i * 2, true))); expect(m / 32767).toBeCloseTo(0.89, 1);
  });
  it("fait une archive que l'ordinateur sait ouvrir", async () => {
    const { writeFileSync, mkdtempSync } = await import('node:fs'), { execFileSync } = await import('node:child_process'), { tmpdir } = await import('node:os');
    const f = `${mkdtempSync(`${tmpdir()}/pp-`)}/v.zip`; writeFileSync(f, new Uint8Array(await (await zip([{ nom: '01-son.wav', b: new Blob(['abc']) }, { nom: '02-mot.wav', b: new Blob(['é']) }])).arrayBuffer()));
    expect(execFileSync('unzip', ['-t', f]).toString()).toContain('No errors');
  });
});
