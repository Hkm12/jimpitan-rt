import { describe, expect, it } from 'vitest';
import { LABEL_SUMBER, labelSumber } from './types';

describe('label sumber kas', () => {
  it('mengenal sumber denda', () => {
    expect(LABEL_SUMBER.denda).toBe('Denda');
    expect(labelSumber('denda')).toBe('Denda');
    expect(labelSumber('jimpitan')).toBe('Jimpitan');
    expect(labelSumber('lainnya')).toBe('lainnya');
  });
});
