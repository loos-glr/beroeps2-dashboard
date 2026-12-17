import { reactive, computed, watch } from '../lib/vue.js';
import { api } from '../api.js';
import { contexts } from './contexts.js';
import { KEYS, readJson, write } from '../util/storage.js';

/**
 * Projecten (vak + schooljaar), elk gekoppeld aan één of meer klassen. Het gekozen project hoort bij de gekozen klas
 * en wordt per klas onthouden.
 */
export const projects = reactive({
  list: [],
  loaded: false,
  selectedId: null,
});

export const selected = computed(() => projects.list.find(p => p.id === projects.selectedId) ?? null);

/** Projecten van een klas, op naam. */
export const projectsOf = contextId =>
  projects.list.filter(p => p.contextIds.includes(contextId)).sort((a, b) => a.name.localeCompare(b.name, 'nl'));

const remembered = () => readJson(KEYS.PROJECT_BY_CONTEXT, {}) ?? {};

export function select(id) {
  projects.selectedId = id;
  const cid = contexts.selectedId;
  if (!cid) return;
  const map = { ...remembered() };
  if (id) map[cid] = id; else delete map[cid];
  write(KEYS.PROJECT_BY_CONTEXT, Object.keys(map).length ? JSON.stringify(map) : '');
}

/** Houdt het gekozen project geldig voor de gekozen klas: huidige, anders onthouden, anders eerste. */
export function ensureSelection() {
  const list = projectsOf(contexts.selectedId);
  const keep = list.find(p => p.id === projects.selectedId) ?? list.find(p => p.id === remembered()[contexts.selectedId]) ?? list[0];
  select(keep?.id ?? null);
}

// Synchroon, zodat het dashboard nooit met een nieuwe klas en een oud project laadt
watch(() => contexts.selectedId, ensureSelection, { flush: 'sync' });

export async function load() {
  const { projects: list } = await api.projects.list();
  projects.list = list;
  projects.loaded = true;
  ensureSelection();
}

export async function create(body) {
  const { project } = await api.projects.create(body);
  projects.list = [...projects.list, project];
  select(project.id);
  return project;
}

export async function update(id, body) {
  const { project } = await api.projects.update(id, body);
  const i = projects.list.findIndex(p => p.id === id);
  if (i !== -1) projects.list[i] = project;
  ensureSelection();
  return project;
}

export async function remove(id) {
  await api.projects.remove(id);
  projects.list = projects.list.filter(p => p.id !== id);
  ensureSelection();
}

/** Werkt het aantal teams van het gekozen project in de gekozen klas lokaal bij (voor de hint in de selector). */
export function setTeamCount(projectId, contextId, count) {
  const p = projects.list.find(x => x.id === projectId);
  if (!p) return;
  p.teamCounts = { ...p.teamCounts, [contextId]: count };   // het totaal (teamCount) komt bij de volgende load()
}

export function reset() {
  projects.list = [];
  projects.loaded = false;
  projects.selectedId = null;
}
