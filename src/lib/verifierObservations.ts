import {
  FilterState,
  ListingVerificationRecord,
  VerificationProofImage,
} from '../types';
import { isWhatsAppReplyProof } from './verifierActions';

export const VERIFIER_OBSERVATIONS_MAX_LEN = 1000;

export interface VerifierObservationPreset {
  id: string;
  label: string;
  text: string;
}

export const VERIFIER_OBSERVATION_PRESETS: ReadonlyArray<VerifierObservationPreset> = [
  {
    id: 'student_male',
    label: 'Solo estudiante chico',
    text: 'Solo estudiante chico.',
  },
  {
    id: 'student_female',
    label: 'Solo estudiante chica',
    text: 'Solo estudiante chica.',
  },
  {
    id: 'worker_male',
    label: 'Solo trabajador chico',
    text: 'Solo trabajador chico.',
  },
  {
    id: 'worker_female',
    label: 'Solo trabajadora chica',
    text: 'Solo trabajadora chica.',
  },
  {
    id: 'freelancers',
    label: 'Admite autónomos',
    text: 'Admite autónomos.',
  },
];

/**
 * Formats an ISO YYYY-MM-DD date string into Spanish DD/MM/YYYY for the
 * "Se puede visitar a partir del ..." editable observation preset.
 */
export function formatIsoDateToSpanishShort(isoDate?: string): string {
  const trimmed = (isoDate || '').trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return 'X día';
  const [, yyyy, mm, dd] = match;
  return `${dd}/${mm}/${yyyy}`;
}

export function buildVisitFromPresetText(isoDate?: string): string {
  const dayLabel = formatIsoDateToSpanishShort(isoDate);
  return `Se puede visitar a partir del ${dayLabel}.`;
}

/**
 * Appends a preset observation line cleanly into the editable textarea without
 * duplicating an identical line. Users can freely modify the resulting text.
 */
export function appendObservationPreset(
  currentText: string,
  presetText: string
): string {
  const cleanPreset = presetText.trim();
  if (!cleanPreset) return currentText;

  const lines = currentText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const normalizedPreset = cleanPreset.toLowerCase().replace(/[.]+$/, '');
  const alreadyPresent = lines.some(
    (line) => line.toLowerCase().replace(/[.]+$/, '') === normalizedPreset
  );

  if (alreadyPresent) {
    return lines.join('\n').slice(0, VERIFIER_OBSERVATIONS_MAX_LEN);
  }

  return [...lines, cleanPreset]
    .join('\n')
    .slice(0, VERIFIER_OBSERVATIONS_MAX_LEN);
}

/**
 * Removes duplicate blank lines and clamps observation length to stay aligned
 * with Firestore security rules.
 */
export function sanitizeVerifierObservations(raw?: string): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n')
    .slice(0, VERIFIER_OBSERVATIONS_MAX_LEN);
}

export function splitObservationLines(raw?: string): string[] {
  const clean = sanitizeVerifierObservations(raw);
  if (!clean) return [];
  return clean.split('\n').filter(Boolean);
}

/**
 * Returns true if the given phone string looks like a Spanish mobile phone
 * (9 digits starting with 6 or 7, optionally prefixed with +34 / 0034).
 */
export function isLikelyWhatsAppMobile(phone?: string): boolean {
  let digits = (phone || '').replace(/\D/g, '');
  if (!digits) return false;
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('34') && digits.length === 11) {
    digits = digits.slice(2);
  }
  return digits.length === 9 && /^[67]/.test(digits);
}

export function hasOwnerReplied(
  verification?: Pick<ListingVerificationRecord, 'ownerReplied'> | null,
  proofs?: ReadonlyArray<Pick<VerificationProofImage, 'kind' | 'caption'>>
): boolean {
  if (verification?.ownerReplied === true) return true;
  if (proofs?.some((p) => isWhatsAppReplyProof(p))) return true;
  return false;
}

export function canContactViaWhatsApp(
  listing: { phoneFull?: string },
  verification?: Pick<
    ListingVerificationRecord,
    'whatsappContactable' | 'whatsappChecked' | 'templateSent'
  > | null,
  proofs?: ReadonlyArray<Pick<VerificationProofImage, 'kind'>>
): boolean {
  if (verification) {
    if (verification.whatsappContactable === false) return false;
    if (
      verification.whatsappContactable === true ||
      verification.whatsappChecked === true ||
      verification.templateSent === true
    ) {
      return true;
    }
  }
  if (proofs?.some((p) => p.kind === 'whatsapp_conversacion')) return true;
  return isLikelyWhatsAppMobile(listing.phoneFull);
}

export function matchesVerificationFilters(
  listing: { phoneFull?: string },
  verification: ListingVerificationRecord | null | undefined,
  proofs: ReadonlyArray<Pick<VerificationProofImage, 'kind' | 'caption'>> | undefined,
  filters: Pick<
    FilterState,
    'onlyVerified' | 'onlyWhatsAppContactable' | 'onlyOwnerReplies'
  >
): boolean {
  if (filters.onlyVerified && !verification) {
    return false;
  }
  if (
    filters.onlyWhatsAppContactable &&
    !canContactViaWhatsApp(listing, verification, proofs)
  ) {
    return false;
  }
  if (
    filters.onlyOwnerReplies &&
    !hasOwnerReplied(verification, proofs)
  ) {
    return false;
  }
  return true;
}
