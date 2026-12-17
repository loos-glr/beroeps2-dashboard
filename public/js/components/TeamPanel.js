import { html, ref, watch } from '../lib/vue.js';
import { dashboard, refreshTeam } from '../store/dashboard.js';
import { selected as selectedContext } from '../store/contexts.js';
import { openModal, toast } from '../store/ui.js';
import { createLog } from '../store/coaching.js';
import { selectedTeam } from '../store/map.js';
import { levelOf, periodLabel } from '../util/status.js';
import { initials, statusHint } from '../util/people.js';
import { repoUrl } from '../util/links.js';
import CacheBadge from './CacheBadge.js';
import FollowUpForm from './FollowUpForm.js';
import Icon from './ui/Icon.js';
import Pill from './ui/Pill.js';
import ExtLink from './ui/ExtLink.js';

/** Badge achter de naam: rood bij verlopen afspraak, oranje bij open afspraak, grijs bij alleen logboeknotities. */
function coachingBadge(c) {
  if (!c) return null;
  if (c.dueFollowUps > 0) return html`<${Pill} cls="bad" icon="calendar" title=${`${c.dueFollowUps} afspraak(en) om vandaag of eerder op te volgen`}>Opvolgen<//>`;
  if (c.openFollowUps > 0) return html`<${Pill} cls="warn" icon="calendar" title=${`${c.openFollowUps} openstaande afspraak(en)`}>Afspraak<//>`;
  if (c.logCount > 0) return html`<span class="note-flag" title=${`${c.logCount} logboekregel(s)`}><${Icon} name="note" /><span class="sr-only">Heeft logboekregels</span></span>`;
  return null;
}

const sprintLine = ctx => {
  const date = ctx.sprintStartDate
    ? new Date(`${ctx.sprintStartDate}T12:00:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })
    : null;
  return `${date ? `Sprint begon ${date}` : 'Sprintstart niet ingesteld'} · inactief na ${ctx.inactivityThresholdDays} dagen`;
};

/** Rechterpaneel: de studenten en cijfers van het gekozen team, met de acties die je tijdens een gesprek nodig hebt. */
export default {
  name: 'TeamPanel',
  setup() {
    const noteOpen = ref(false);
    const busy = ref(false);
    watch(() => selectedTeam.value?.id, () => { noteOpen.value = false; });

    const save = async (t, payload, after) => {
      if (busy.value) return;
      busy.value = true;
      try {
        await createLog({ teamId: t.id, ...payload });
        after?.();
      } catch (err) {
        toast(`Opslaan mislukt: ${err.message}`, 'bad');
      } finally {
        busy.value = false;
      }
    };

    const student = (m, t) => {
      const lv = levelOf(m.status.level);
      const tot = m.totals;
      const open = () => openModal('detail', { teamId: t.id, handle: m.username });
      const editLabel = m.student ? `Naam of gekoppelde accounts wijzigen (${m.displayName})` : `Studentnaam koppelen of accounts samenvoegen voor @${m.username}`;
      return html`
        <li key=${m.key} class="st">
          <span class="av" aria-hidden="true">${initials(m.displayName)}</span>
          <div class="st-line">
            <button type="button" class="name-btn" title=${`Open details van ${m.displayName}`} onClick=${open}>${m.displayName}</button>
            ${m.isMerged ? html`<span class="merged-badge" title=${`Samengevoegd uit ${m.handles.length} accounts`}><${Icon} name="link" />${m.handles.length}</span>` : null}
            ${coachingBadge(m.coaching)}
            ${m.student?.notes ? html`<span class="note-flag" title="Heeft docentnotities"><${Icon} name="note" /><span class="sr-only">Heeft docentnotities</span></span>` : null}
          </div>
          <dl class="st-nums">
            <div><dt>commits</dt><dd class=${tot.commits === 0 ? 'z' : ''}>${tot.commits}</dd></div>
            <div><dt>PR's</dt><dd class=${tot.prsCreated === 0 ? 'z' : ''}>${tot.prsCreated}</dd></div>
            <div><dt>issues</dt><dd>${tot.issuesCreated}</dd></div>
          </dl>
          <button type="button" class="icon-btn" title=${editLabel} aria-label=${editLabel}
            onClick=${() => openModal('identity', { teamId: t.id, handle: m.username })}><${Icon} name="edit" /></button>
          <div class="st-status"><${Pill} cls=${lv.cls} icon=${lv.icon}>${lv.short}<//><span class="st-hint">${statusHint(m)}</span></div>
        </li>`;
    };

    return () => {
      const t = selectedTeam.value;
      const ctx = selectedContext.value;
      if (!t) return null;
      const spinning = dashboard.refreshingIds.includes(t.id);
      const failed = t.cacheStatus === 'error' && !t.totals;
      const ok = t.statusCounts.green, total = t.members.length;
      const visited = t.coaching?.visitedToday;
      const per = dashboard.period === 'all' ? 'alles' : periodLabel(dashboard.period).toLowerCase();

      return html`
        <aside class="panel" aria-label=${`Team ${t.teamName}`}>
          <div class="panel-head">
            <h2>${t.teamName}</h2>
            ${total ? html`<span class="pill muted">${ok} van ${total} op koers</span>` : null}
            <span class="panel-tools">
              <button type="button" class="icon-btn" title="Team wijzigen" aria-label=${`Team wijzigen: ${t.teamName}`} onClick=${() => openModal('team', { teamId: t.id })}><${Icon} name="edit" /></button>
              <button type="button" class=${`icon-btn ${spinning ? 'spin' : ''}`} title="Ververs dit team" aria-label=${`Ververs dit team (${t.repo})`}
                disabled=${spinning || dashboard.loading} onClick=${() => refreshTeam(t.id)}><${Icon} name="refresh" /></button>
            </span>
          </div>
          <p class="panel-meta">
            <${ExtLink} href=${repoUrl(t.repo)} cls="repo-link">Teamrepo op GitHub <${Icon} name="ext" /><//>
            <${CacheBadge} team=${t} />
          </p>

          <div class="panel-acts">
            ${visited
              ? html`<${Pill} cls="ok" icon="check">Vandaag besproken<//>`
              : html`<button type="button" class="btn btn-primary" disabled=${busy.value} onClick=${() => save(t, {})}><${Icon} name="check" />Team besproken</button>`}
            <button type="button" class="btn" aria-expanded=${noteOpen.value ? 'true' : 'false'} onClick=${() => { noteOpen.value = !noteOpen.value; }}>
              <${Icon} name="note" />Notitie of afspraak</button>
          </div>
          ${noteOpen.value ? html`<${FollowUpForm} busy=${busy.value} onCancel=${() => { noteOpen.value = false; }}
            onSave=${payload => save(t, payload, () => { noteOpen.value = false; toast('Opgeslagen in het logboek.', 'ok', 2500); })} />` : null}

          ${failed
            ? html`<p class="panel-error" role="alert"><${Icon} name="x" /><span>Dit team kon niet worden opgehaald. Controleer of de repository bestaat en of het GitHub-token toegang heeft. Technische details staan in de browserconsole.</span></p>`
            : html`
              ${t.collaboratorsDetected === false ? html`<p class="panel-note"><${Icon} name="alert" />Alleen studenten met commits zijn zichtbaar; zonder token met collaborator-rechten ontbreken studenten zonder commits.</p>` : null}
              <p class="panel-sub">Aantallen: ${per}</p>
              ${total
                ? html`<ul class="st-list">${t.members.map(m => student(m, t))}</ul>`
                : html`<p class="empty">Nog geen studenten of activiteit in dit team.</p>`}`}

          ${ctx ? html`
            <div class="panel-settings">
              <span>${sprintLine(ctx)}</span>
              <button type="button" class="btn btn-sm" onClick=${() => openModal('settings')}>Wijzigen</button>
            </div>` : null}
        </aside>`;
    };
  },
};
