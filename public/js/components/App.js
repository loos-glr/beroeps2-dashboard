import { html } from '../lib/vue.js';
import { session, bootstrap, onAuthenticated, onSignedOut } from '../store/session.js';
import { contexts, load as loadContexts, reset as resetContexts } from '../store/contexts.js';
import { projects, load as loadProjects, reset as resetProjects } from '../store/projects.js';
import { dashboard, clear as clearDashboard } from '../store/dashboard.js';
import { reset as resetCoaching } from '../store/coaching.js';
import { ui, closeModal, openModal, enterBoard, exitBoard } from '../store/ui.js';
import LoginView from './LoginView.js';
import AppHeader from './AppHeader.js';
import ContextBar from './ContextBar.js';
import DashboardView from './DashboardView.js';
import ClassBoardView from './ClassBoardView.js';
import EmptyState from './EmptyState.js';
import StudentDetail from './StudentDetail.js';
import IdentityModal from './IdentityModal.js';
import TeamEditModal from './TeamEditModal.js';
import ManageModal from './manage/ManageModal.js';
import TokenModal from './TokenModal.js';
import Icon from './ui/Icon.js';
import Toasts from './ui/Toasts.js';

// Eerst projecten, dan klassen: bij het kiezen van de klas wordt het bijbehorende project meteen gekozen
onAuthenticated(loadProjects);
onAuthenticated(loadContexts);
onSignedOut(() => { resetContexts(); resetProjects(); clearDashboard(); resetCoaching(); closeModal(); exitBoard(); });

/** Modals per type; komen binnen met 4d/4e. */
const MODALS = { detail: StudentDetail, identity: IdentityModal, team: TeamEditModal, token: TokenModal, manage: ManageModal };

function Shell() {
  if (ui.board && contexts.selectedId && projects.selectedId) return html`<${ClassBoardView} />`;
  const Modal = ui.modal ? MODALS[ui.modal.type] : null;
  return html`
    <${AppHeader}>
      ${contexts.selectedId && projects.selectedId ? html`<button type="button" class="btn btn-primary" disabled=${!dashboard.teams.length} onClick=${enterBoard}><${Icon} name="screen" />Digibord-modus</button>` : null}
      ${contexts.selectedId && projects.selectedId ? html`<button type="button" class="btn" onClick=${() => openModal('manage')}><${Icon} name="users" />Beheer</button>` : null}
      <button type="button" class="btn" onClick=${() => openModal('token')}><${Icon} name="key" />Token</button>
    <//>
    ${contexts.loaded && contexts.list.length ? html`<${ContextBar} />` : null}
    ${!contexts.loaded
      ? html`<div class="loading" role="status">Klassen laden…</div>`
      : contexts.list.length
        ? (projects.selectedId ? html`<${DashboardView} />` : html`<div class="wrap"><main class="teams"><${EmptyState} variant="no-projects" /></main></div>`)
        : html`<div class="wrap"><main class="teams"><${EmptyState} variant="no-contexts" /></main></div>`}
    ${Modal ? html`<${Modal} ...${ui.modal} onClose=${closeModal} />` : null}
  `;
}

export default {
  name: 'App',
  setup() {
    return () => {
      let body;
      if (session.status === 'booting') {
        body = html`<div class="loading" role="status">Laden…</div>`;
      } else if (session.status === 'offline') {
        body = html`
          <div class="placeholder">
            <h2>API niet bereikbaar</h2>
            <p>${session.error}</p>
            <div class="row"><button type="button" class="btn btn-primary" onClick=${bootstrap}>Opnieuw proberen</button></div>
          </div>`;
      } else if (session.status === 'anonymous') {
        body = html`<${LoginView} />`;
      } else {
        body = Shell();
      }
      return html`<div class="app">${body}<${Toasts} /></div>`;
    };
  },
};
export { MODALS };
