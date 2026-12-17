import { html } from '../lib/vue.js';
import { session, logout } from '../store/session.js';
import { selected } from '../store/contexts.js';
import { selected as selectedProject } from '../store/projects.js';
import { openModal } from '../store/ui.js';
import Popover from './ui/Popover.js';
import Icon from './ui/Icon.js';

/** "Meer": alles wat de docent niet elke les nodig heeft (beheer, instellingen, GitHub, uitloggen). */
export default {
  name: 'MoreMenu',
  setup() {
    return () => {
      const who = session.user?.display_name ?? 'Docent';
      const shared = session.user?.auth_method === 'shared';
      const hasClass = !!selected.value;
      return html`
        <${Popover} align="right" panelClass="menu-panel">${{
          trigger: ({ open, toggle, id }) => html`
            <button type="button" class="pop-trigger btn btn-onbrand" aria-expanded=${open ? 'true' : 'false'} aria-controls=${id} onClick=${toggle}>
              <${Icon} name="more" />Meer</button>`,
          default: ({ close }) => {
            const item = (icon, label, fn, disabled = false) => html`
              <button type="button" class="menu-item" disabled=${disabled} onClick=${() => { close(); fn(); }}><${Icon} name=${icon} />${label}</button>`;
            return html`
              <p class="menu-user">Ingelogd als <b>${who}</b>${shared ? ' (gedeeld account)' : ''}</p>
              <div class="menu-group">
                <p class="menu-head">Deze klas</p>
                ${item('users', 'Teams en studenten beheren', () => openModal('manage'), !hasClass || !selectedProject.value)}
                ${item('settings', 'Instellingen van de klas', () => openModal('settings'), !hasClass)}
                ${item('edit', 'Klas bewerken', () => openModal('context', { context: selected.value }), !hasClass)}
                ${item('edit', 'Project bewerken', () => openModal('project', { project: selectedProject.value }), !selectedProject.value)}
              </div>
              <div class="menu-group">
                <p class="menu-head">Nieuw</p>
                ${item('plus', 'Nieuwe klas of vak', () => openModal('context', { context: null }))}
                ${item('plus', 'Nieuw project', () => openModal('project', { project: null }))}
              </div>
              <div class="menu-group">
                <p class="menu-head">GitHub</p>
                ${item('pulse', 'Gegevens en verbinding', () => openModal('github'), !hasClass)}
                ${item('key', 'Eigen GitHub-token', () => openModal('token'))}
              </div>
              <div class="menu-group">
                ${item('logout', 'Uitloggen', logout)}
              </div>`;
          },
        }}<//>`;
    };
  },
};
