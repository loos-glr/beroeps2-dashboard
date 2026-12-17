import { html } from '../lib/vue.js';
import { dashboard, refreshAll } from '../store/dashboard.js';
import { formatTime } from '../util/format.js';
import Modal from './ui/Modal.js';
import Icon from './ui/Icon.js';

const AUTH_LABEL = { env: 'server-token', header: 'eigen token', anonymous: 'zonder token' };

/** Technische kant van de GitHub-koppeling: hier staat wat voorheen bovenaan de voorpagina stond. */
export default {
  name: 'GithubModal',
  emits: ['close'],
  setup(props, { emit }) {
    return () => {
      const gh = dashboard.github, gql = gh?.graphql, sync = dashboard.sync;
      const total = dashboard.teams.length;
      const low = gql && gql.remaining < gql.limit * 0.1;
      const row = (label, value) => html`<div class="facts-row"><dt>${label}</dt><dd>${value}</dd></div>`;
      return html`
        <${Modal} size="narrow" titleId="ghTitle" title="Gegevens en verbinding" subtitle="Hoe vers zijn de gegevens en hoeveel mag er nog bij GitHub worden opgehaald?" onClose=${() => emit('close')}>
          <div class="modal-body">
            <dl class="facts">
              ${row('Laatst bijgewerkt', formatTime(dashboard.generatedAt))}
              ${row('Teams', `${total}`)}
              ${sync ? row('Bij GitHub opgehaald', html`${sync.synced} van ${total} teams · ${sync.cost} ${sync.cost === 1 ? 'punt' : 'punten'}${sync.failed ? html` · <span class="msg-bad">${sync.failed} mislukt</span>` : null}`) : null}
              ${gql ? row('Resterende GitHub-aanvragen', html`<span class=${gql.remaining === 0 ? 'msg-bad' : low ? 'msg-warn' : ''}>${gql.remaining} van ${gql.limit}</span> · reset om ${formatTime(gql.resetAt)}`) : row('Resterende GitHub-aanvragen', 'niet beschikbaar')}
              ${row('Verbinding via', AUTH_LABEL[gh?.authMode] ?? gh?.authMode ?? 'onbekend')}
            </dl>
            <div class="callout">
              <h3>Alle teams opnieuw ophalen</h3>
              <p>Haalt elk team een voor een opnieuw op bij GitHub. Dat duurt even en kost aanvragen; gebruik het alleen als je zeker wilt weten dat alles actueel is.</p>
              <div class="callout-row"><span></span>
                <button type="button" class="btn btn-primary" disabled=${dashboard.queue.running || dashboard.loading || !total} onClick=${() => { refreshAll(); emit('close'); }}>
                  <${Icon} name="refresh" />Nu opnieuw ophalen</button></div>
            </div>
          </div>
          <div class="modal-foot"><span></span><button type="button" class="btn" onClick=${() => emit('close')}>Sluiten</button></div>
        <//>`;
    };
  },
};
