import { html } from '../lib/vue.js';
import { contexts } from '../store/contexts.js';
import { projects } from '../store/projects.js';
import { dashboard } from '../store/dashboard.js';
import { coaching, queue } from '../store/coaching.js';
import { enterBoard } from '../store/ui.js';
import ClassPicker from './ClassPicker.js';
import MoreMenu from './MoreMenu.js';
import Icon from './ui/Icon.js';

export default {
  name: 'AppHeader',
  setup() {
    return () => {
      const hasClass = contexts.loaded && contexts.list.length > 0;
      const ready = hasClass && !!projects.selectedId;
      const open = queue.value.openCount;
      return html`
        <header class="app-header">
          <div class="app-header-inner">
            <div class="brand">
              <div class="brand-mark" aria-hidden="true">B2</div>
              <div><h1>BEROEPS2 · GitHub Flow</h1><p>Grafisch Lyceum Rotterdam</p></div>
            </div>
            ${hasClass ? html`<${ClassPicker} />` : null}
            <div class="app-header-actions">
              ${ready ? html`
                <button type="button" class=${`btn btn-onbrand ${coaching.panelOpen ? 'is-on' : ''}`} aria-expanded=${coaching.panelOpen ? 'true' : 'false'}
                  aria-controls="visitQueue" disabled=${!dashboard.teams.length} onClick=${() => { coaching.panelOpen = !coaching.panelOpen; }}>
                  <${Icon} name="route" />Lesronde${open ? html`<span class="count-badge" aria-label=${`${open} te bespreken`}>${open}</span>` : null}</button>
                <button type="button" class="btn btn-lime" disabled=${!dashboard.teams.length} onClick=${enterBoard}>
                  <${Icon} name="screen" />Toon op digibord</button>` : null}
              <${MoreMenu} />
            </div>
          </div>
        </header>`;
    };
  },
};
