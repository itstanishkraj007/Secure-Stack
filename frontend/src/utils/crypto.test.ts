import { describe, expect, it } from 'vitest';
import { computeAuditHash, generateDeterministicHash } from './crypto';

describe('Cryptographic Audit Hash Helpers', () => {
  it('generates deterministic 64-character lowercase hex digests', () => {
    const h1 = generateDeterministicHash('genesis:SCR-2024-089');
    const h2 = generateDeterministicHash('genesis:SCR-2024-089');
    const h3 = generateDeterministicHash('genesis:SCR-2024-090');

    expect(h1).toMatch(/^[a-f0-9]{64}$/);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });

  it('chains audit blocks cleanly via prevHash and payload', () => {
    const prev = 'a'.repeat(64);
    const blockA = computeAuditHash(prev, {
      sequence: 892,
      action: 'DECISION_RECORDED',
      targetId: 'SCR-2024-089',
    });
    const blockB = computeAuditHash('b'.repeat(64), {
      sequence: 892,
      action: 'DECISION_RECORDED',
      targetId: 'SCR-2024-089',
    });

    expect(blockA).toMatch(/^[a-f0-9]{64}$/);
    expect(blockA).not.toBe(blockB);
  });
});
