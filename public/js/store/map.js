import { reactive, computed, watch } from '../lib/vue.js';
import { dashboard } from './dashboard.js';
import { contexts } from './contexts.js';
import { projects } from './projects.js';
import { ui } from './ui.js';

/** Aantal tafels per pagina op de klasplattegrond (docentweergave). */
export const PAGE_SIZE = 6;

/** Gekozen team (rechterpaneel) en huidige pagina van de plattegrond. */
export const map = reactive({ teamId: null, page: 1 });

/** Teams waar de docent iets mee moet: een student die niet op koers is, of een team dat niet kon worden opgehaald. */
export const needsAttention = t =>
  (t.cacheStatus === 'error' && !t.totals) || t.members.some(m => m.status.level !== 'green');

export const visibleTeams = computed(() => (ui.onlyAttention ? dashboard.teams.filter(needsAttention) : dashboard.teams));
export const pageCount = computed(() => Math.max(1, Math.ceil(visibleTeams.value.length / PAGE_SIZE)));
export const currentPage = computed(() => Math.min(Math.max(1, map.page), pageCount.value));
export const pageTeams = computed(() => visibleTeams.value.slice((currentPage.value - 1) * PAGE_SIZE, currentPage.value * PAGE_SIZE));

/** Het gekozen team; zonder keuze (of na een filter) het eerste team van de huidige pagina. */
export const selectedTeam = computed(() =>
  pageTeams.value.find(t => t.id === map.teamId) ?? dashboard.teams.find(t => t.id === map.teamId && !ui.onlyAttention) ?? pageTeams.value[0] ?? null);

/** Kiest een team en springt naar de pagina waar het staat. */
export function selectTeam(id) {
  if (ui.onlyAttention && !visibleTeams.value.some(t => t.id === id)) ui.onlyAttention = false;
  map.teamId = id;
  const i = visibleTeams.value.findIndex(t => t.id === id);
  if (i !== -1) map.page = Math.floor(i / PAGE_SIZE) + 1;
}

/** Bladert naar een pagina en kiest daar het eerste team, zodat het paneel altijd bij de zichtbare tafels hoort. */
export function setPage(n) {
  const page = Math.min(Math.max(1, n), pageCount.value);
  map.page = page;
  map.teamId = visibleTeams.value[(page - 1) * PAGE_SIZE]?.id ?? null;
}

watch(pageCount, c => { if (map.page > c) map.page = c; });
watch(() => ui.onlyAttention, () => { map.page = 1; map.teamId = null; });
watch([() => contexts.selectedId, () => projects.selectedId], () => { map.page = 1; map.teamId = null; });
