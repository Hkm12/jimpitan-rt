import { describe, expect, it } from 'vitest';
import { bunyikanSukses } from './bunyi';

describe('bunyikanSukses', () => {
  it('tidak pernah melempar galat di lingkungan tanpa WebAudio/getar', () => {
    // Lingkungan uji node: tidak ada window/navigator peramban — harus diam saja.
    expect(() => bunyikanSukses()).not.toThrow();
  });
});
