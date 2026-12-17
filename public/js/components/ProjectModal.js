import { html } from '../lib/vue.js';
import Modal from './ui/Modal.js';
import ProjectForm from './ProjectForm.js';

export default {
  name: 'ProjectModal',
  props: { project: { type: Object, default: null } },
  emits: ['close'],
  setup(props, { emit }) {
    return () => html`
      <${Modal} size="narrow" titleId="prjTitle" onClose=${() => emit('close')}
        title=${props.project ? 'Project bewerken' : 'Nieuw project'}
        subtitle="Een project hoort bij één vak in één schooljaar en is gekoppeld aan één of meer klassen.">
        <${ProjectForm} project=${props.project} onSaved=${() => emit('close')} onCancel=${() => emit('close')} />
      <//>
    `;
  },
};
