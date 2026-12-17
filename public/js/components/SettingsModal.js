import { html } from '../lib/vue.js';
import { dashboard, saveSettings } from '../store/dashboard.js';
import { selected } from '../store/contexts.js';
import Modal from './ui/Modal.js';

const TTL_OPTIONS = [0, 5, 10, 30, 60];

/** Instellingen van de gekozen klas: sprintstart, drempel voor "inactief" en hoe lang GitHub-gegevens bewaard blijven. */
export default {
  name: 'SettingsModal',
  emits: ['close'],
  setup(props, { emit }) {
    return () => {
      const ctx = selected.value;
      if (!ctx) { queueMicrotask(() => emit('close')); return null; }
      return html`
        <${Modal} size="narrow" titleId="settingsTitle" title="Instellingen van de klas" subtitle=${`${ctx.className} · ${ctx.courseCode}`} onClose=${() => emit('close')}>
          <div class="modal-body">
            <div>
              <label class="lbl" for="sprintStart">Sprint begon op</label>
              <input id="sprintStart" class="input" type="date" value=${ctx.sprintStartDate ?? ''}
                onChange=${e => saveSettings({ sprintStartDate: e.target.value || null }, { reload: dashboard.period === 'sprint' })} />
              <p class="help help-tight">Vanaf deze dag telt "Huidige sprint". Leeg laten: dan wordt alle activiteit getoond.</p>
            </div>
            <div>
              <label class="lbl" for="inactivity">Een student heet inactief na (dagen zonder activiteit)</label>
              <input id="inactivity" class="input" type="number" min="1" max="365" value=${ctx.inactivityThresholdDays}
                onChange=${e => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 1 && n <= 365) saveSettings({ inactivityThresholdDays: n }, { reload: true }); }} />
              <p class="help help-tight">Wie langer niet actief is, krijgt de status Bijsturen.</p>
            </div>
            <div>
              <label class="lbl" for="cacheTtl">Gegevens van GitHub bewaren</label>
              <select id="cacheTtl" class="input" onChange=${e => saveSettings({ cacheTtlMinutes: Number(e.target.value) })}>
                ${TTL_OPTIONS.map(v => html`<option key=${v} value=${v} selected=${v === ctx.cacheTtlMinutes}>${v === 0 ? 'Niet bewaren (altijd live ophalen)' : `${v} minuten`}</option>`)}
              </select>
              <p class="help help-tight">Hoe lang een team als vers geldt voordat het opnieuw bij GitHub wordt opgehaald.</p>
            </div>
          </div>
          <div class="modal-foot"><span></span><button type="button" class="btn btn-primary" onClick=${() => emit('close')}>Klaar</button></div>
        <//>`;
    };
  },
};
