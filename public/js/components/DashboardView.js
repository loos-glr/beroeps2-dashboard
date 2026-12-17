import { html } from '../lib/vue.js';
import { dashboard } from '../store/dashboard.js';
import ClassStrip from './ClassStrip.js';
import ClassMap from './ClassMap.js';
import TeamPanel from './TeamPanel.js';
import VisitDrawer from './VisitDrawer.js';
import EmptyState from './EmptyState.js';

/** Voorpagina van de docent: samenvatting bovenaan, plattegrond links, het gekozen team rechts. */
export default {
  name: 'DashboardView',
  setup() {
    return () => {
      let body;
      if (!dashboard.loaded && dashboard.loading) {
        body = html`<div class="loading" role="status">Gegevens ophalen…</div>`;
      } else if (dashboard.error && !dashboard.loaded) {
        body = html`<div class="placeholder"><h2>Dashboard laden mislukt</h2><p>${dashboard.error}</p></div>`;
      } else if (dashboard.loaded && dashboard.teams.length === 0) {
        body = html`<${EmptyState} variant="no-teams" />`;
      } else {
        body = html`<${ClassMap} /><${TeamPanel} />`;
      }
      const empty = !dashboard.teams.length;
      return html`
        <div class="front" aria-busy=${dashboard.loading ? 'true' : 'false'}>
          ${empty ? null : html`<${ClassStrip} />`}
          ${dashboard.error && dashboard.loaded ? html`<p class="front-error msg-bad" role="alert">${dashboard.error}</p>` : null}
          <main class=${empty ? 'front-main is-empty' : 'front-main'}>${body}</main>
          <${VisitDrawer} />
        </div>`;
    };
  },
};
