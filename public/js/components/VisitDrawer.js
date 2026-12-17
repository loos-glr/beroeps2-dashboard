import { html, ref, onMounted, onBeforeUnmount } from '../lib/vue.js';
import { coaching, queue, createLog } from '../store/coaching.js';
import { toast, openModal, ui } from '../store/ui.js';
import { selectTeam } from '../store/map.js';
import { formatDate } from '../util/format.js';
import { statusHint } from '../util/people.js';
import FollowUpForm from './FollowUpForm.js';
import Icon from './ui/Icon.js';
import Pill from './ui/Pill.js';

const SECTIONS = [
  { key: 'due', title: 'Afspraken om op te volgen', cls: 'bad', icon: 'calendar' },
  { key: 'red', title: 'Direct bijsturen', cls: 'bad', icon: 'x' },
  { key: 'amber', title: 'Gesprekspunt', cls: 'warn', icon: 'alert' },
  { key: 'unvisited', title: 'Teams die je nog niet bezocht hebt', cls: 'muted', icon: 'users' },
];

const close = () => { coaching.panelOpen = false; };

/** Lesronde: de geprioriteerde lijst met wie je vandaag moet spreken. Schuift over het teampaneel; de plattegrond blijft bruikbaar. */
export default {
  name: 'VisitDrawer',
  setup() {
    const busyId = ref('');
    const formId = ref('');
    let opener = null;
    let root = null;

    const onKey = e => { if (e.key === 'Escape' && !ui.modal) { close(); } };
    onMounted(() => {
      opener = document.activeElement;
      root?.querySelector('h2')?.focus();
      document.addEventListener('keydown', onKey);
    });
    onBeforeUnmount(() => {
      document.removeEventListener('keydown', onKey);
      if (opener && document.contains(opener)) opener.focus();
    });

    const run = async (item, payload, after) => {
      if (busyId.value) return;
      busyId.value = item.id;
      try {
        await createLog({ ...item.ref, ...payload });
        after?.();
      } catch (err) {
        toast(`Opslaan mislukt: ${err.message}`, 'bad');
      } finally {
        busyId.value = '';
      }
    };
    const goTo = item => {
      selectTeam(item.team.id);
      if (item.kind === 'student') openModal('detail', { teamId: item.team.id, handle: item.member.username });
      else close();
    };

    const dueNotes = item => {
      const own = coaching.logs.filter(l => !l.isResolved && l.followUpDate && (item.kind === 'student'
        ? l.studentId === item.member.student?.id : l.teamId === item.team.id && l.studentId === null));
      return html`<ul class="visit-notes">${own.map(l => html`<li key=${l.id}><b>${formatDate(l.followUpDate)}</b> · ${l.noteText}</li>`)}</ul>`;
    };

    const row = (item, section) => {
      const busy = busyId.value === item.id;
      const isDue = section === 'due';
      const c = item.kind === 'student' ? item.member.coaching : item.team.coaching;
      return html`
        <li key=${item.id} class="visit-item">
          <div class="visit-main">
            <button type="button" class="name-btn" onClick=${() => goTo(item)}>${item.name}</button>
            ${item.kind === 'student' ? html`<span class="visit-team">${item.team.teamName}</span>` : html`<${Pill} cls="muted">team<//>`}
            ${isDue ? html`<${Pill} cls="bad" icon="calendar">${c.dueFollowUps} te volgen<//>` : null}
          </div>
          ${item.kind === 'student' && !isDue ? html`<p class="visit-why">${statusHint(item.member)}</p>` : null}
          ${isDue ? dueNotes(item) : null}
          <div class="visit-actions">
            <button type="button" class="btn btn-sm" disabled=${busy} onClick=${() => run(item, isDue ? { resolveDue: true } : {})}>
              <${Icon} name="check" />${isDue ? 'Afspraak afgerond' : 'Vandaag besproken'}</button>
            <button type="button" class="btn btn-sm btn-ghost" aria-expanded=${formId.value === item.id ? 'true' : 'false'}
              onClick=${() => { formId.value = formId.value === item.id ? '' : item.id; }}><${Icon} name="note" />Notitie of afspraak</button>
          </div>
          ${formId.value === item.id ? html`<${FollowUpForm} busy=${busy} onCancel=${() => { formId.value = ''; }}
            onSave=${payload => run(item, payload, () => { formId.value = ''; })} />` : null}
        </li>`;
    };

    return () => {
      if (!coaching.panelOpen) return null;
      const q = queue.value;
      return html`
        <section id="visitQueue" class="drawer" aria-labelledby="visitTitle" ref=${el => { root = el; }}>
          <div class="drawer-head">
            <div>
              <h2 id="visitTitle" tabindex="-1">Lesronde</h2>
              <p>${q.openCount ? `${q.openCount} te bespreken, in deze volgorde.` : 'Alles besproken.'}</p>
            </div>
            <button type="button" class="icon-btn" aria-label="Lesronde sluiten" onClick=${close}><${Icon} name="x" /></button>
          </div>
          <div class="drawer-body">
            ${q.openCount === 0 ? html`<p class="empty">Niets meer te bespreken. Goed gedaan!</p>` : null}
            ${SECTIONS.map(sec => q[sec.key].length ? html`
              <div key=${sec.key} class="visit-section">
                <h3><${Pill} cls=${sec.cls} icon=${sec.icon}>${sec.title}<//><span class="visit-count">${q[sec.key].length}</span></h3>
                <ul class="visit-list">${q[sec.key].map(item => row(item, sec.key))}</ul>
              </div>` : null)}
            <details class="visit-done">
              <summary>Al besproken tijdens deze les (${q.done.length})</summary>
              <ul class="visit-list">${q.done.map(item => html`
                <li key=${item.id} class="visit-item"><div class="visit-main">
                  <button type="button" class="name-btn" onClick=${() => goTo(item)}>${item.name}</button>
                  ${item.kind === 'student' ? html`<span class="visit-team">${item.team.teamName}</span>` : html`<${Pill} cls="muted">team<//>`}
                  <${Pill} cls="ok" icon="check">besproken<//>
                </div></li>`)}</ul>
            </details>
          </div>
        </section>`;
    };
  },
};
