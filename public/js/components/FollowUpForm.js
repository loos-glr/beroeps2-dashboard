import { html, ref } from '../lib/vue.js';

let uid = 0;

/** Notitie of afspraak met een opvolgdatum; wordt in het teampaneel en in de lesronde gebruikt. */
export default {
  name: 'FollowUpForm',
  props: { busy: Boolean },
  emits: ['save', 'cancel'],
  setup(props, { emit }) {
    const n = ++uid;
    const note = ref('');
    const date = ref('');
    return () => html`
      <form class="followup" onSubmit=${e => { e.preventDefault(); emit('save', { noteText: note.value, followUpDate: date.value || null }); }}>
        <label class="lbl" for=${`fuNote${n}`}>Notitie of afspraak</label>
        <textarea id=${`fuNote${n}`} class="textarea" rows="2" placeholder="Wat spreken jullie af?" value=${note.value}
          onInput=${e => { note.value = e.target.value; }}></textarea>
        <div class="followup-row">
          <div>
            <label class="lbl" for=${`fuDate${n}`}>Terugkomen op</label>
            <input id=${`fuDate${n}`} class="input" type="date" value=${date.value} onInput=${e => { date.value = e.target.value; }} />
          </div>
          <div class="followup-actions">
            <button type="submit" class="btn btn-primary" disabled=${props.busy}>Opslaan</button>
            <button type="button" class="btn" onClick=${() => emit('cancel')}>Annuleren</button>
          </div>
        </div>
      </form>`;
  },
};
