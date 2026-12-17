import { html, ref } from '../lib/vue.js';
import { contexts, selected, years, coursesOf, classesOf, selectYear, selectCourse, select } from '../store/contexts.js';
import { projects, selected as selectedProject, projectsOf, select as selectProject } from '../store/projects.js';
import ContextModal from './ContextModal.js';
import ProjectModal from './ProjectModal.js';
import Icon from './ui/Icon.js';

export default {
  name: 'ContextBar',
  setup() {
    const modal = ref(null); // null | 'new' | 'edit' | 'newProject' | 'editProject'

    return () => {
      const cur = selected.value;
      const year = cur?.schoolYear;
      const course = cur?.courseCode;
      const classProjects = projectsOf(contexts.selectedId);
      const project = selectedProject.value;
      return html`
        <div class="context-bar">
          <div class="wrap context-bar-inner">
            <label class="field"><span>Schooljaar</span>
              <select class="select" aria-label="Schooljaar" onChange=${e => selectYear(e.target.value)}>
                ${years.value.map(y => html`<option key=${y} value=${y} selected=${y === year}>${y}</option>`)}
              </select>
            </label>
            <label class="field"><span>Vak</span>
              <select class="select" aria-label="Vak" onChange=${e => selectCourse(year, e.target.value)}>
                ${coursesOf(year).map(v => html`<option key=${v} value=${v} selected=${v === course}>${v}</option>`)}
              </select>
            </label>
            <label class="field"><span>Klas</span>
              <select class="select" aria-label="Klas" onChange=${e => select(Number(e.target.value))}>
                ${classesOf(year, course).map(k => html`<option key=${k.id} value=${k.id} selected=${k.id === contexts.selectedId}>${k.className}</option>`)}
              </select>
            </label>
            <label class="field"><span>Project</span>
              <select class="select" aria-label="Project" disabled=${!classProjects.length} onChange=${e => selectProject(Number(e.target.value))}>
                ${classProjects.length
                  ? classProjects.map(p => { const n = p.teamCounts[contexts.selectedId] ?? 0; return html`<option key=${p.id} value=${p.id} selected=${p.id === projects.selectedId}>${p.name} · ${n} ${n === 1 ? 'team' : 'teams'}</option>`; })
                  : html`<option>Geen projecten</option>`}
              </select>
            </label>
            <button type="button" class="btn btn-ghost btn-sm" title="Project bewerken" aria-label="Project bewerken" disabled=${!project}
              onClick=${() => { modal.value = 'editProject'; }}><${Icon} name="edit" /></button>
            <button type="button" class="btn btn-sm" onClick=${() => { modal.value = 'newProject'; }}><${Icon} name="plus" />Nieuw project</button>
            <button type="button" class="btn btn-ghost btn-sm" title="Klas bewerken" aria-label="Klas bewerken" onClick=${() => { modal.value = 'edit'; }}><${Icon} name="settings" /></button>
            <button type="button" class="btn btn-sm" onClick=${() => { modal.value = 'new'; }}><${Icon} name="plus" />Nieuwe klas / vak</button>
          </div>
        </div>
        ${modal.value === 'new' || modal.value === 'edit'
          ? html`<${ContextModal} context=${modal.value === 'edit' ? cur : null} onClose=${() => { modal.value = null; }} />` : null}
        ${modal.value === 'newProject' || modal.value === 'editProject'
          ? html`<${ProjectModal} project=${modal.value === 'editProject' ? project : null} onClose=${() => { modal.value = null; }} />` : null}
      `;
    };
  },
};
