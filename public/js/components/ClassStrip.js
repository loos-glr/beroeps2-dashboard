import { html } from '../lib/vue.js';
import { dashboard, setPeriod, refreshAll, kpis } from '../store/dashboard.js';
import { selected } from '../store/contexts.js';
import { selected as selectedProject } from '../store/projects.js';
import { formatTime } from '../util/format.js';
import { PERIODS } from '../util/status.js';
import Icon from './ui/Icon.js';

const COUNTS = [
  { key: 'green', cls: 'ok', icon: 'check', label: 'op koers', title: 'Actief en werkt met pull requests' },
  { key: 'amber', cls: 'warn', icon: 'alert', label: 'gesprekspunt', title: "Maakt commits, maar nog geen pull requests" },
  { key: 'red', cls: 'bad', icon: 'x', label: 'bijsturen', title: 'Inactief of nog geen bijdragen' },
];

/** Bovenste strook: welke klas, hoeveel studenten per status, de periode en hoe vers de gegevens zijn. */
export default {
  name: 'ClassStrip',
  setup() {
    return () => {
      const ctx = selected.value, project = selectedProject.value;
      const k = kpis.value;
      const total = dashboard.teams.length;
      const q = dashboard.queue;
      const failed = dashboard.sync?.failed ?? 0;
      return html`
        <section class="strip" aria-label="Samenvatting van de klas">
          <div class="strip-title">
            <h2>${ctx?.className ?? 'Klas'}</h2>
            <p>${project ? `${project.name} · ` : ''}${k.students} ${k.students === 1 ? 'student' : 'studenten'} in ${total} ${total === 1 ? 'team' : 'teams'}</p>
          </div>
          <ul class="counts" aria-label="Studenten per status">
            ${COUNTS.map(c => html`<li key=${c.key} class=${`count ${c.cls}`} title=${c.title}><${Icon} name=${c.icon} /><b>${k[c.key]}</b> ${c.label}</li>`)}
          </ul>
          <div class="strip-right">
            <div class="period">
              <span id="periodLabel">Aantallen van</span>
              <div class="segmented" role="group" aria-labelledby="periodLabel">
                ${PERIODS.map(p => html`<button key=${p.key} type="button" title=${p.label} aria-pressed=${p.key === dashboard.period ? 'true' : 'false'}
                  onClick=${() => setPeriod(p.key)}>${p.short}</button>`)}
              </div>
            </div>
            <p class="fresh" role="status">
              ${q.running
                ? html`<span class="fresh-busy"><${Icon} name="refresh" />Bijwerken… team ${Math.min(q.done + 1, q.total)} van ${q.total}</span>`
                : html`Bijgewerkt om ${formatTime(dashboard.generatedAt)}`}
              ${failed && !q.running ? html` · <span class="msg-bad">${failed} ${failed === 1 ? 'team kon' : 'teams konden'} niet worden bijgewerkt</span>` : null}
              <button type="button" class="link-btn" disabled=${q.running || dashboard.loading || !total} onClick=${refreshAll}>Nu verversen</button>
            </p>
          </div>
        </section>`;
    };
  },
};
