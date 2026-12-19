import { z } from 'zod';
import { internalCall, ServiceError } from '@vianoor/service-runtime';

export const publicSearchInput = z
  .object({
    q: z.string().trim().max(300).default(''),
    language: z
      .string()
      .regex(/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/)
      .default('en'),
    spoken_language: z
      .string()
      .regex(/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/)
      .optional(),
    specialty: z.string().uuid().optional(),
    offset: z.coerce.number().int().min(0).max(3000).default(0),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  })
  .strict();
export type PublicExpert = {
  code: string;
  slug: string;
  profile: Record<string, string>;
  specialties: { id: string; label: Record<string, string> }[];
  languages: { code: string; level: string }[];
  services: { fields: Record<string, string> }[];
};
export function normalizePublicText(value: string) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[\u200c\u200d]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
export function matchesPublicExpert(item: PublicExpert, input: z.infer<typeof publicSearchInput>) {
  if (input.spoken_language && !item.languages.some((l) => l.code === input.spoken_language))
    return false;
  if (input.specialty && !item.specialties.some((s) => s.id === input.specialty)) return false;
  const text = normalizePublicText(
    [
      ...Object.values(item.profile),
      ...item.specialties.flatMap((s) => Object.values(s.label)),
      ...item.services.flatMap((s) => Object.values(s.fields)),
    ].join(' '),
  );
  return normalizePublicText(input.q)
    .split(' ')
    .filter(Boolean)
    .every((term) => text.includes(term));
}

// Read exclusively from the owner: its projection rechecks publication, expiry and active accounts.
// A temporary index failure must never turn into synthetic profiles or stale cached permissions.
export async function publicDirectorySearch(query: unknown) {
  const input = publicSearchInput.parse(query);
  await internalCall('taxonomy-service', '/api/v2/languages/' + input.language);
  if (input.spoken_language)
    await internalCall('taxonomy-service', '/api/v2/languages/' + input.spoken_language);
  const matches: PublicExpert[] = [];
  for (let offset = 0; offset <= 3000; offset += 100) {
    const page = await internalCall<{ items: PublicExpert[]; next_offset: number | null }>(
      'scholar-service',
      '/internal/discovery/projection?' +
        new URLSearchParams({
          offset: String(offset),
          locale: input.language,
        }),
    );
    if (!Array.isArray(page.items)) throw new ServiceError(503, 'UNAVAILABLE');
    matches.push(...page.items.filter((item) => matchesPublicExpert(item, input)));
    if (matches.length > input.offset + input.limit || page.next_offset === null) break;
  }
  return {
    items: matches.slice(input.offset, input.offset + input.limit),
    next_offset: matches.length > input.offset + input.limit ? input.offset + input.limit : null,
  };
}
