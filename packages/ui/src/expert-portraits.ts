// Explicit mappings for the already seeded D21 demo identities; never infer a person's photo from list order or name.
const demoPortraits: Readonly<Record<string, number>> = {
  D21E000000001: 2,
  D21E000000002: 1,
  D21E000000003: 4,
  D21E000000004: 12,
  D21E000000005: 6,
  D21E000000006: 5,
  D21E000000007: 9,
  D21E000000008: 14,
  D21E000000009: 11,
  D21E000000010: 16,
  D21E000000011: 13,
  D21E000000012: 3,
  D21E000000013: 15,
  D21E000000014: 10,
  D21E000000015: 2,
  D21E000000016: 7,
  D21E000000017: 4,
  D21E000000018: 8,
  D21E000000019: 6,
  D21E000000020: 1,
};
export const portraitForExpert = (code: string): number | null => demoPortraits[code] ?? null;
