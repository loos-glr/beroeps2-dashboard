import { html } from '../lib/vue.js';
import { ui } from '../store/ui.js';
import { PAGE_SIZE, visibleTeams, pageTeams, pageCount, currentPage, selectedTeam, selectTeam, setPage } from '../store/map.js';
import TeamTable from './TeamTable.js';
import EmptyState from './EmptyState.js';
import Icon from './ui/Icon.js';

const KEY = [
  { cls: 'ok', icon: 'check', label: 'Op koers', text: "actief, werkt met PR's" },
  { cls: 'warn', icon: 'alert', label: 'Gesprekspunt', text: "commits, nog geen PR's" },
  { cls: 'bad', icon: 'x', label: 'Bijsturen', text: 'inactief of nog niets gedaan' },
];

/** Plattegrond van het lokaal: elk team is een tafel; bij veel teams in pagina's van PAGE_SIZE tafels. */
export default {
  name: 'ClassMap',
  setup() {
    const pager = () => {
      const pages = pageCount.value, cur = currentPage.value;
      if (pages < 2) return null;
      const from = (cur - 1) * PAGE_SIZE + 1, to = Math.min(cur * PAGE_SIZE, visibleTeams.value.length);
      return html`
        <nav class="pager" aria-label="Pagina's van de plattegrond">
          <button type="button" class="btn btn-sm" disabled=${cur === 1} onClick=${() => setPage(cur - 1)}><${Icon} name="chevron-left" />Vorige</button>
          <ol>${Array.from({ length: pages }, (_, i) => i + 1).map(n => html`
            <li key=${n}><button type="button" class=${`page-btn ${n === cur ? 'is-current' : ''}`} aria-current=${n === cur ? 'page' : null}
              aria-label=${`Pagina ${n}`} onClick=${() => setPage(n)}>${n}</button></li>`)}</ol>
          <button type="button" class="btn btn-sm" disabled=${cur === pages} onClick=${() => setPage(cur + 1)}>Volgende<${Icon} name="chevron-right" /></button>
          <span class="pager-info">Teams ${from}–${to} van ${visibleTeams.value.length}</span>
        </nav>`;
    };

    return () => {
      const sel = selectedTeam.value;
      const teams = pageTeams.value;
      return html`
        <section class="room" aria-label="Plattegrond van het lokaal">
          <div class="room-head">
            <div class="room-front">Voorkant van het lokaal</div>
            <label class="switch">
              <input type="checkbox" checked=${ui.onlyAttention} onChange=${e => { ui.onlyAttention = e.target.checked; }} />
              <span class="track" aria-hidden="true"></span><span>Alleen teams met aandacht</span>
            </label>
          </div>
          ${teams.length
            ? html`<div class="room-grid">${teams.map(t => html`<${TeamTable} key=${t.id} team=${t} selected=${sel?.id === t.id} onPick=${selectTeam} />`)}</div>`
            : html`<${EmptyState} variant="no-attention" />`}
          ${pager()}
          <ul class="key" aria-label="Uitleg van de kleuren">
            ${KEY.map(k => html`<li key=${k.cls}><span class=${`key-dot ${k.cls}`}><${Icon} name=${k.icon} /></span><b>${k.label}</b> <span class="key-text">${k.text}</span></li>`)}
            <li class="key-hint">Klik op een tafel om het team te zien.</li>
          </ul>
        </section>`;
    };
  },
};
