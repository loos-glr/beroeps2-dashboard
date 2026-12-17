import { html, ref, watch, onBeforeUnmount } from '../../lib/vue.js';

let uid = 0;

/**
 * Uitklapvenster onder een knop (geen modal): sluit bij Escape, klik buiten of Tab naar buiten.
 * Gebruik: html`<${Popover} align="right">${{ trigger: ({ open, toggle, id }) => knop, default: ({ close }) => inhoud }}<//>`
 * De knop uit `trigger` krijgt zelf class "pop-trigger", aria-expanded en aria-controls.
 */
export default {
  name: 'Popover',
  props: { align: { type: String, default: 'left' }, panelClass: { type: String, default: '' } },
  setup(props, { slots }) {
    const open = ref(false);
    const id = `pop${++uid}`;
    let root = null;

    const close = (focusTrigger = true) => {
      open.value = false;
      if (focusTrigger) root?.querySelector('.pop-trigger')?.focus();
    };
    const onDown = e => { if (root && !root.contains(e.target)) close(false); };
    const onKey = e => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      close(true);
    };
    const onFocusOut = e => { if (open.value && e.relatedTarget && root && !root.contains(e.relatedTarget)) close(false); };
    const unlisten = () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
    watch(open, v => {
      unlisten();
      if (!v) return;
      document.addEventListener('mousedown', onDown);
      document.addEventListener('keydown', onKey, true);
    });
    onBeforeUnmount(unlisten);

    return () => html`
      <div class="pop" ref=${el => { root = el; }} onFocusout=${onFocusOut}>
        ${slots.trigger?.({ open: open.value, toggle: () => { open.value = !open.value; }, id })}
        ${open.value ? html`<div id=${id} class=${`pop-panel ${props.align} ${props.panelClass}`}>${slots.default?.({ close })}</div>` : null}
      </div>`;
  },
};
