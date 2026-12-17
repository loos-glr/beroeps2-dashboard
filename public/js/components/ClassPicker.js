import { html } from '../lib/vue.js';
import { contexts, selected, years, coursesOf, classesOf, selectYear, selectCourse, select } from '../store/contexts.js';
import { projects, selected as selectedProject, projectsOf, select as selectProject } from '../store/projects.js';
import Popover from './ui/Popover.js';
import Icon from './ui/Icon.js';

/** "GD2A · Portfolio-site": kies hier schooljaar, vak, klas en project. */
export default {
  name: 'ClassPicker',
  setup() {
    const select4 = (label, options, value, onChange, disabled = false) => html`
      <label class="pick-field"><span>${label}</span>
        <select class="select" disabled=${disabled} onChange=${e => onChange(e.target.value)}>
          ${options.map(o => html`<option key=${o.value} value=${o.value} selected=${String(o.value) === String(value)}>${o.label}</option>`)}
        </select></label>`;

    return () => {
      const cur = selected.value;
      const year = cur?.schoolYear, course = cur?.courseCode;
      const classProjects = projectsOf(contexts.selectedId);
      const project = selectedProject.value;
      return html`
        <${Popover} align="left" panelClass="pick-panel">${{
          trigger: ({ open, toggle, id }) => html`
            <button type="button" class="pop-trigger pick-btn" aria-expanded=${open ? 'true' : 'false'} aria-controls=${id} onClick=${toggle}>
              <span class="pick-label"><small>Klas en project</small><b>${cur?.className ?? 'Kies een klas'}${project ? html`<span class="pick-sep"> · ${project.name}</span>` : null}</b></span>
              <${Icon} name="chevron-down" />
            </button>`,
          default: ({ close }) => html`
            <p class="pick-title">Welke klas wil je zien?</p>
            ${select4('Schooljaar', years.value.map(y => ({ value: y, label: y })), year, selectYear)}
            ${select4('Vak', coursesOf(year).map(v => ({ value: v, label: v })), course, v => selectCourse(year, v))}
            ${select4('Klas', classesOf(year, course).map(k => ({ value: k.id, label: k.className })), contexts.selectedId, v => select(Number(v)))}
            ${select4('Project', classProjects.length
              ? classProjects.map(p => { const n = p.teamCounts[contexts.selectedId] ?? 0; return { value: p.id, label: `${p.name} · ${n} ${n === 1 ? 'team' : 'teams'}` }; })
              : [{ value: '', label: 'Geen projecten' }], projects.selectedId, v => selectProject(Number(v)), !classProjects.length)}
            <button type="button" class="btn btn-primary btn-block" onClick=${() => close()}>Klaar</button>`,
        }}<//>`;
    };
  },
};
