import { html, ref, onMounted, onUnmounted } from '../lib/vue.js';
import { dashboard, setPeriod } from '../store/dashboard.js';
import { board, autoRefreshTick } from '../store/board.js';
import { coaching } from '../store/coaching.js';
import { exitBoard, closeModal } from '../store/ui.js';
import BoardHeader from './board/BoardHeader.js';
import MomentumBanner from './board/MomentumBanner.js';
import BoardTeamTile from './board/BoardTeamTile.js';

const HEARTBEAT_MS = 30000;

/**
 * Kolommen en rijen waarmee n teams het scherm (±16:9) het best vullen: tegels dicht bij 1,7 : 1 en weinig lege cellen.
 * Het digibord kan niet bladeren, dus alle teams moeten tegelijk zichtbaar zijn; de tegels schalen mee met hun cel.
 */
export function gridFor(n) {
  let best = null;
  for (let c = 1; c <= Math.min(n, 10); c++) {
    const r = Math.ceil(n / c);
    const score = Math.abs(Math.log((1.9 * r) / c / 1.7)) + 0.12 * (c * r - n);
    if (!best || score < best.score) best = { cols: c, rows: r, score };
  }
  return best ?? { cols: 1, rows: 1 };
}

/**
 * Digibord / klas-modus: alleen klas- en teamcijfers, geen docentgegevens (status, notities, wachtrij, beheer).
 * Beheert de hartslag voor relatieve tijden en auto-verversen; alles wordt bij verlaten opgeruimd.
 */
export default {
  name: 'ClassBoardView',
  setup() {
    const now = ref(Date.now());
    const fullscreen = ref(!!document.fullscreenElement);
    let teacherPeriod = dashboard.period;
    let timer = null;

    const beat = () => { now.value = Date.now(); autoRefreshTick(now.value); };
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => { stop(); timer = setInterval(beat, HEARTBEAT_MS); };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') { beat(); start(); } else stop();
    };
    const onFullscreen = () => { fullscreen.value = !!document.fullscreenElement; };
    const onKey = e => {
      if (e.key !== 'Escape' || document.fullscreenElement) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '')) return;
      exitBoard();
    };
    const toggleFullscreen = () => {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      else document.documentElement.requestFullscreen?.().catch(() => {});
    };

    onMounted(() => {
      closeModal();
      coaching.panelOpen = false;
      teacherPeriod = dashboard.period;
      board.lastRunAt = Date.now();
      setPeriod(board.period, { remember: false });
      document.addEventListener('visibilitychange', onVisibility);
      document.addEventListener('fullscreenchange', onFullscreen);
      document.addEventListener('keydown', onKey);
      if (document.visibilityState === 'visible') start();
    });
    onUnmounted(() => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('fullscreenchange', onFullscreen);
      document.removeEventListener('keydown', onKey);
      setPeriod(teacherPeriod);
    });

    return () => {
      let body, fit = false;
      const n = dashboard.teams.length;
      if (!dashboard.loaded && dashboard.loading) body = html`<div class="loading" role="status">Ophalen…</div>`;
      else if (dashboard.error && !dashboard.loaded) body = html`<div class="placeholder"><h2>Gegevens laden mislukt</h2><p>${dashboard.error}</p></div>`;
      else if (dashboard.loaded && !dashboard.teams.length) body = html`<div class="placeholder"><h2>Nog geen teams in deze klas</h2></div>`;
      else {
        fit = true;
        const { cols, rows } = gridFor(n);
        body = html`<div class="b-grid" style=${{ '--cols': cols, '--rows': rows }}>${dashboard.teams.map(t => html`<div key=${t.id} class="b-cell"><${BoardTeamTile} team=${t} now=${now.value} /></div>`)}</div>`;
      }

      return html`
        <div class=${`board ${fit ? 'is-fit' : ''} ${n > 8 ? 'is-dense' : ''}`}>
          <${BoardHeader} now=${now.value} fullscreen=${fullscreen.value} onExit=${exitBoard} onToggleFullscreen=${toggleFullscreen} />
          <${MomentumBanner} />
          <main aria-busy=${dashboard.loading ? 'true' : 'false'}>${body}</main>
        </div>`;
    };
  },
};
