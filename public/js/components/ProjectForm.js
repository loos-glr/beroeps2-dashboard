import { html, ref, computed } from '../lib/vue.js';
import { contexts, selected as selectedContext } from '../store/contexts.js';
import { create, update, remove } from '../store/projects.js';
import ConfirmDialog from './ui/ConfirmDialog.js';

/**
 * Formulier voor een nieuw of bestaand project. Een project hoort bij één vak in één schooljaar en is
 * gekoppeld aan één of meer klassen van dat vak/jaar. `project` = null → nieuw project voor de gekozen klas.
 */
export default {
  name: 'ProjectForm',
  props: { project: { type: Object, default: null } },
  emits: ['saved', 'cancel'],
  setup(props, { emit }) {
    const p = props.project;
    const base = p ?? selectedContext.value;
    const schoolYear = base.schoolYear, courseCode = base.courseCode;
    const name = ref(p?.name ?? '');
    const picked = ref(new Set(p ? p.contextIds : [contexts.selectedId]));
    const error = ref('');
    const busy = ref(false);
    const confirmDelete = ref(false);

    const classes = computed(() => contexts.list.filter(c => c.schoolYear === schoolYear && c.courseCode === courseCode));

    function toggle(id, on) {
      const next = new Set(picked.value);
      if (on) next.add(id); else next.delete(id);
      picked.value = next;
    }

    async function submit(event) {
      event.preventDefault();
      if (busy.value) return;
      if (!name.value.trim()) { error.value = 'Vul een projectnaam in.'; return; }
      if (!picked.value.size) { error.value = 'Koppel het project aan minimaal één klas.'; return; }
      error.value = '';
      busy.value = true;
      const contextIds = classes.value.filter(c => picked.value.has(c.id)).map(c => c.id);
      try {
        const saved = p
          ? await update(p.id, { name: name.value.trim(), contextIds })
          : await create({ schoolYear, courseCode, name: name.value.trim(), contextIds });
        emit('saved', saved);
      } catch (err) {
        error.value = err.message;
      } finally {
        busy.value = false;
      }
    }

    async function doDelete() {
      confirmDelete.value = false;
      busy.value = true;
      try {
        await remove(p.id);
        emit('saved');
      } catch (err) {
        error.value = err.message;
      } finally {
        busy.value = false;
      }
    }

    return () => html`
      <form onSubmit=${submit}>
        <div class="modal-body">
          <p class="help">Vak <strong>${courseCode}</strong> · schooljaar <strong>${schoolYear}</strong></p>
          <div>
            <label class="lbl" for="prjName">Projectnaam</label>
            <input id="prjName" class="input" maxlength="100" value=${name.value} placeholder="Bijv. Webshop" autofocus
              onInput=${e => { name.value = e.target.value; }} />
          </div>
          <fieldset class="fieldset">
            <legend class="lbl">Klassen</legend>
            <div class="check-list">
              ${classes.value.map(c => html`
                <label key=${c.id}><input type="checkbox" checked=${picked.value.has(c.id)}
                  onChange=${e => toggle(c.id, e.target.checked)} />${c.className}</label>`)}
            </div>
            <p class="help">Teams van dit project kunnen aan één of meer van deze klassen gekoppeld worden (combiklas).</p>
          </fieldset>
          ${error.value ? html`<p class="msg-bad" role="alert">${error.value}</p>` : null}
        </div>
        <div class="modal-foot">
          ${p ? html`<button type="button" class="btn btn-ghost btn-danger" disabled=${busy.value} onClick=${() => { confirmDelete.value = true; }}>Project verwijderen</button>` : html`<span></span>`}
          <div class="group">
            <button type="button" class="btn" onClick=${() => emit('cancel')}>Annuleren</button>
            <button type="submit" class="btn btn-primary" disabled=${busy.value}>${p ? 'Opslaan' : 'Project aanmaken'}</button>
          </div>
        </div>
        ${confirmDelete.value ? html`<${ConfirmDialog} danger=${true} title="Project verwijderen?" confirmLabel="Verwijderen"
          message=${`${p.name} wordt verwijderd, inclusief ${p.teamCount} ${p.teamCount === 1 ? 'team' : 'teams'} en hun gesynchroniseerde GitHub-data. Studenten en het lesronde-logboek blijven bewaard.`}
          onConfirm=${doDelete} onCancel=${() => { confirmDelete.value = false; }} />` : null}
      </form>
    `;
  },
};
