import { html } from '../lib/vue.js';
import { levelOf } from '../util/status.js';
import { initials, firstName } from '../util/people.js';
import Icon from './ui/Icon.js';

const SEAT_MAX = 8;

function seat(m) {
  const lv = levelOf(m.status.level);
  return html`<span key=${m.key} class="seat"><span class="seat-name">${firstName(m.displayName)}</span>
    <span class=${`seat-dot ${lv.cls}`}>${initials(m.displayName)}<span class="seat-badge"><${Icon} name=${lv.icon} /></span></span></span>`;
}

/** Eén tafel op de plattegrond: teamnaam in het midden, elke student een stoel met een statusring. */
export default {
  name: 'TeamTable',
  props: { team: { type: Object, required: true }, selected: Boolean },
  emits: ['pick'],
  setup(props, { emit }) {
    return () => {
      const t = props.team;
      const failed = t.cacheStatus === 'error' && !t.totals;
      const members = t.members;
      const ok = t.statusCounts.green;

      const shown = members.length > SEAT_MAX ? members.slice(0, SEAT_MAX - 1) : members;
      const extra = members.length - shown.length;
      const seats = shown.map(seat);
      if (extra) seats.push(html`<span key="more" class="seat"><span class="seat-name">en nog ${extra}</span><span class="seat-dot more">+${extra}</span></span>`);
      const top = Math.ceil(seats.length / 2);

      const attention = members.filter(m => m.status.level !== 'green')
        .map(m => `${m.displayName} (${m.status.level === 'red' ? 'bijsturen' : 'gesprekspunt'})`);
      const summary = failed ? 'Kon niet worden opgehaald'
        : !members.length ? 'Nog geen studenten'
        : `${ok} van ${members.length} op koers${attention.length ? `. Aandacht voor ${attention.join(', ')}` : ''}`;

      return html`
        <button type="button" class=${`tbl ${failed ? 'is-failed' : ''}`} aria-pressed=${props.selected ? 'true' : 'false'}
          aria-label=${`${t.teamName}: ${summary}${t.coaching?.visitedToday ? '. Vandaag besproken' : ''}`} onClick=${() => emit('pick', t.id)}>
          ${top ? html`<span class="seats t" aria-hidden="true">${seats.slice(0, top)}</span>` : null}
          <span class="desk" aria-hidden="true">
            <span class="desk-name">${t.teamName}</span>
            ${failed ? html`<span class="desk-sub bad"><${Icon} name="x" />Niet opgehaald</span>`
              : !members.length ? html`<span class="desk-sub">Nog geen studenten</span>`
              : html`<span class="desk-sub">${ok} van ${members.length} op koers</span>`}
            ${t.cacheStatus === 'stale-error' ? html`<span class="desk-sub warn"><${Icon} name="alert" />Gegevens verouderd</span>` : null}
            ${t.coaching?.visitedToday ? html`<span class="desk-done"><${Icon} name="check" />Vandaag besproken</span>` : null}
          </span>
          ${seats.length > top ? html`<span class="seats b" aria-hidden="true">${seats.slice(top)}</span>` : null}
        </button>`;
    };
  },
};
