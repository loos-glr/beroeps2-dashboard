import { formatRelative } from './format.js';

/** Twee letters voor het stoelcirkeltje: eerste letter van voor- en achternaam. */
export function initials(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : parts[0][1] ?? '';
  return `${first}${last}`.toUpperCase();
}

export const firstName = name => String(name ?? '').trim().split(/\s+/)[0] || '?';

/** Korte uitleg in gewone taal bij de status van een student (de docent hoeft de regels niet te kennen). */
export function statusHint(m) {
  if (m.isExpectedOnly) return 'Verwacht teamlid, nog geen activiteit.';
  switch (m.status.reason) {
    case 'no_code': return 'Nog geen commits of pull requests.';
    case 'inactive': return m.daysInactive == null ? 'Nog geen activiteit.' : `${m.daysInactive} dagen niet actief.`;
    case 'no_prs': return "Maakt commits, maar nog geen pull requests.";
    default: return m.lastActive ? `Laatst actief ${formatRelative(m.lastActive)}.` : '';
  }
}
