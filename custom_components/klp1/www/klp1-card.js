const DOMAIN = 'klp1';
const CARD_TYPE = 'klp1-card';
const DEFAULT_TITLE = 'Tâches';
const DEFAULT_ICON = 'mdi:checkbox-marked-circle-outline';
const DONE = 'Terminé';
const DONE_LIMIT = 30;
const REFRESH_INTERVAL = 30_000;

const VIEWS = [
  { value: 'list', label: 'Liste', icon: 'mdi:format-list-checks' },
  { value: 'board', label: 'Tableau', icon: 'mdi:view-column-outline' }
];
const SECTIONS = [
  { value: 'overdue', label: 'En retard', match: (due, today) => due && due < today },
  { value: 'today', label: 'Aujourd’hui', match: (due, today) => due === today },
  { value: 'upcoming', label: 'À venir', match: (due, today) => due && due > today },
  { value: 'undated', label: 'Sans échéance', match: due => !due }
];
const STATUSES = [
  { value: 'À faire', color: 'var(--secondary-text-color)' },
  { value: 'En cours', color: 'var(--blue-color, #2196f3)' },
  { value: 'En attente', color: 'var(--orange-color, #ff9800)' },
  { value: DONE, color: 'var(--green-color, #4caf50)' }
];
// Noms proposés par le sélecteur de couleur de Home Assistant.
const THEME_COLORS = new Set(['primary', 'accent', 'red', 'pink', 'purple', 'deep-purple', 'indigo', 'blue', 'light-blue',
  'cyan', 'teal', 'green', 'light-green', 'lime', 'yellow', 'amber', 'orange', 'deep-orange', 'brown', 'light-grey', 'grey',
  'dark-grey', 'blue-grey', 'black', 'white']);

const FORM_LABELS = {
  entity: 'Calendrier KLP1',
  title: 'Titre',
  icon: 'Icône',
  color: 'Couleur',
  view: 'Vue par défaut',
  sections: 'Échéances affichées dans la liste',
  content: 'Contenu',
  hide_view_switch: 'Masquer le choix de la vue',
  hide_create: 'Masquer le bouton d’ajout',
  hide_completed: 'Masquer les tâches terminées',
  hide_domain: 'Masquer le domaine',
  hide_priority: 'Masquer la priorité'
};
const FORM_HELPERS = {
  view: 'La vue Liste est utilisée par défaut.',
  sections: 'Toutes les échéances sont affichées si aucune n’est sélectionnée.'
};

const template = document.createElement('template');
template.innerHTML = `<style>
:host {
  --klp1-color: var(--primary-color);
  display: block;
  height: 100%;
  color: var(--primary-text-color);
  font-size: var(--ha-font-size-m, 14px);
  line-height: var(--ha-line-height-normal, 1.6);
}
*, *::before, *::after { box-sizing: border-box; }
h2, h3, p, ul { margin: 0; }
button, input, select { font: inherit; color: inherit; }
button { padding: 0; border: 0; background: none; cursor: pointer; text-align: start; -webkit-tap-highlight-color: transparent; }
button:disabled { opacity: .5; cursor: default; }
:focus-visible { outline: 2px solid var(--klp1-color); outline-offset: -2px; }
[hidden] { display: none !important; }

ha-card { display: flex; flex-direction: column; height: 100%; overflow: hidden; }
/* Dans une section large, la liste garde la largeur d’une colonne et le tableau prend toute la place. */
ha-card[data-view="list"] { width: 100%; max-width: var(--ha-view-sections-column-max-width, 500px); margin-inline: auto; }
header { display: flex; align-items: center; gap: 10px; padding: 10px; }
.badge { display: grid; place-items: center; flex: none; width: 36px; height: 36px; border-radius: 50%; color: var(--klp1-color); background: color-mix(in srgb, var(--klp1-color) 20%, transparent); --mdc-icon-size: 24px; }
.heading { flex: 1; min-width: 0; }
.heading > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.heading h2 { font-size: inherit; font-weight: var(--ha-font-weight-medium, 500); line-height: 20px; }
.heading p { color: var(--secondary-text-color); font-size: var(--ha-font-size-s, 12px); line-height: 16px; }
.icon-button { display: grid; place-items: center; flex: none; width: 40px; height: 40px; border-radius: 50%; color: var(--secondary-text-color); --mdc-icon-size: 24px; }
#add { color: var(--klp1-color); }
.switch { display: flex; flex: none; gap: 2px; padding: 2px; border-radius: 10px; background: color-mix(in srgb, var(--disabled-color, #bdbdbd) 20%, transparent); }
.switch button { display: grid; place-items: center; width: 36px; height: 32px; border-radius: 8px; color: var(--secondary-text-color); --mdc-icon-size: 20px; }
.switch button[aria-pressed="true"] { color: var(--klp1-color); background: color-mix(in srgb, var(--klp1-color) 20%, transparent); }

#content { container-type: inline-size; flex: 1; min-height: 0; overflow-y: auto; padding-bottom: 8px; outline: none; }
.message { padding: 8px 16px 12px; color: var(--secondary-text-color); }
.message.error { color: var(--error-color); }
.section-title { display: flex; align-items: center; gap: 8px; width: 100%; padding: 8px 16px 4px; font-size: inherit; font-weight: var(--ha-font-weight-medium, 500); }
.section-title.overdue { color: var(--error-color); }
.section-title .count { color: var(--secondary-text-color); font-weight: var(--ha-font-weight-normal, 400); }
.section-title ha-icon { margin-inline-start: auto; color: var(--secondary-text-color); transition: transform var(--ha-animation-duration-fast, 150ms); }
[aria-expanded="true"] ha-icon { transform: rotate(180deg); }

.task { display: flex; align-items: flex-start; min-height: 40px; }
.check { display: grid; place-items: center; flex: none; width: 40px; height: 40px; margin-inline-start: 6px; border-radius: 50%; color: var(--secondary-text-color); --mdc-icon-size: 24px; }
.check[aria-pressed="true"] { color: var(--klp1-color); }
.body { flex: 1; min-width: 0; min-height: 40px; padding: 9px 16px 9px 6px; border-radius: 4px; }
.readonly .body { padding-inline-start: 16px; }
.summary { display: block; line-height: 22px; overflow-wrap: anywhere; }
.done .summary { color: var(--secondary-text-color); text-decoration: line-through; }
.meta { display: flex; flex-wrap: wrap; gap: 0 12px; color: var(--secondary-text-color); font-size: var(--ha-font-size-s, 12px); line-height: 18px; --mdc-icon-size: 14px; }
.meta span { display: inline-flex; align-items: center; gap: 4px; }
.meta .alert { color: var(--error-color); }

.board { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; padding: 0 10px 4px; }
.lane { min-width: 0; padding: 4px; border-radius: var(--ha-border-radius-lg, 12px); background: color-mix(in srgb, var(--disabled-color, #bdbdbd) 16%, transparent); }
.lane.drop { outline: 2px dashed var(--klp1-color); outline-offset: -2px; }
.lane.drop-blocked { outline: 2px dashed var(--error-color); outline-offset: -2px; }
.movable .task { cursor: grab; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
.board.dragging { scroll-snap-type: none; }
.board.dragging .task, .board.dragging button { cursor: grabbing; }
.drag-source { opacity: .4; }
.lane .task.drag-ghost { position: fixed; inset: auto; z-index: 10; margin: 0; padding: 0; border: 0; overflow: hidden; color: inherit; box-shadow: 0 8px 24px rgb(0 0 0 / .24); pointer-events: none; }
.lane .section-title { padding: 6px 8px; }
.dot { width: 8px; height: 8px; border-radius: 50%; }
.lane .task { margin-top: 4px; border-radius: var(--ha-border-radius-md, 8px); background: var(--ha-card-background, var(--card-background-color)); }
.lane .check { margin-inline-start: 0; }
.lane .body { padding-inline: 2px 8px; }
.lane .readonly .body { padding-inline: 10px; }
.lane .message { padding: 4px 8px 8px; font-size: var(--ha-font-size-s, 12px); }
@container (max-width: 639px) {
  .board { grid-auto-columns: min(78%, 280px); overflow-x: auto; scroll-snap-type: x proximity; scroll-padding-inline: 10px; }
  .lane { scroll-snap-align: start; }
}

@media (hover: hover) {
  .icon-button:hover, .check:hover, .switch button:not([aria-pressed="true"]):hover, .text-button:hover, button.section-title:hover { background: color-mix(in srgb, currentColor 8%, transparent); }
  button.body:hover .summary { color: var(--klp1-color); }
  .filled-button:hover { filter: brightness(.94); }
}

dialog { width: min(480px, calc(100% - 32px)); max-height: calc(100dvh - 32px); padding: 0; border: 0; border-radius: var(--ha-dialog-border-radius, 24px); background: var(--ha-dialog-surface-background, var(--card-background-color, #fff)); color: var(--primary-text-color); box-shadow: 0 8px 32px rgb(0 0 0 / .32); overflow: hidden; }
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: rgb(0 0 0 / .4); }
.dialog-header { padding: 12px 16px 4px 12px; gap: 4px; }
.dialog-header h2 { font-size: var(--ha-font-size-xl, 20px); font-weight: var(--ha-font-weight-normal, 400); }
form { display: grid; gap: 16px; min-height: 0; padding: 12px 24px; overflow: auto; }
.fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; }
label { display: grid; gap: 4px; min-width: 0; color: var(--secondary-text-color); font-size: var(--ha-font-size-s, 12px); }
input, select { width: 100%; min-width: 0; height: 48px; padding: 0 12px; border: 1px solid var(--input-outlined-idle-border-color, var(--divider-color)); border-radius: var(--ha-border-radius-md, 8px); background: transparent; color: var(--primary-text-color); font-size: var(--ha-font-size-l, 16px); }
select { appearance: none; padding-inline-end: 36px; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23888'%3E%3Cpath d='M7 10l5 5 5-5z'/%3E%3C/svg%3E") no-repeat right 8px center / 24px; }
select option { background: var(--card-background-color); }
#criteria ul { padding-inline-start: 20px; color: var(--secondary-text-color); }
#dialog-error { color: var(--error-color); }
.dialog-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; padding: 12px 24px 20px; }
.text-button, .filled-button { min-height: 40px; padding: 0 16px; border-radius: var(--ha-border-radius-pill, 9999px); font-weight: var(--ha-font-weight-medium, 500); }
.text-button { color: var(--primary-color); }
#open-task { display: inline-flex; align-items: center; gap: 6px; margin-inline: -16px auto; text-decoration: none; --mdc-icon-size: 18px; }
@media (max-width: 479px) { #open-task { flex-basis: 100%; } }
.filled-button { background: var(--primary-color); color: var(--text-primary-color, #fff); }
.filled-button:focus-visible { outline-offset: 2px; }
</style>
<ha-card>
  <header>
    <div class="badge"><ha-icon id="icon"></ha-icon></div>
    <div class="heading"><h2 id="title"></h2><p id="summary"></p></div>
    <div class="switch" id="switch" role="group" aria-label="Vue"></div>
    <button class="icon-button" id="add" type="button" aria-label="Ajouter une tâche" title="Ajouter une tâche"><ha-icon icon="mdi:plus"></ha-icon></button>
  </header>
  <div id="content" tabindex="-1"></div>
</ha-card>
<dialog id="dialog" aria-labelledby="dialog-title">
  <header class="dialog-header">
    <button class="icon-button" id="close" type="button" aria-label="Fermer"><ha-icon icon="mdi:close"></ha-icon></button>
    <h2 id="dialog-title"></h2>
  </header>
  <form id="task-form">
    <label>Titre<input name="title" maxlength="160" required autofocus></label>
    <div class="fields">
      <label>Échéance<input name="due" type="date"></label>
      <label>Priorité<select name="priority"><option>Haute</option><option>Normale</option><option>Basse</option></select></label>
      <label id="status-field" hidden>Statut<select name="status">${STATUSES.map(({ value }) => `<option>${value}</option>`).join('')}</select></label>
    </div>
    <div id="criteria" hidden></div>
    <p id="dialog-error" role="alert" hidden></p>
  </form>
  <div class="dialog-actions">
    <a class="text-button" id="open-task" target="_blank" rel="noopener noreferrer" hidden>Voir dans KLP1<ha-icon icon="mdi:open-in-new"></ha-icon></a>
    <button class="text-button" id="task-action" type="button" hidden></button>
    <button class="filled-button" type="submit" form="task-form">Enregistrer</button>
  </div>
</dialog>
`;

const dateLabel = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999')
  || (a.plannedStart || '').localeCompare(b.plannedStart || '') || a.title.localeCompare(b.title, 'fr');
const isKlp1Calendar = (hass, id) => id.startsWith('calendar.') && hass?.entities?.[id]?.platform === DOMAIN;
const plural = (count, singular) => `${count} ${singular}${count > 1 ? 's' : ''}`;

// Jour civil et heure du créneau dans le fuseau de Home Assistant.
function slot(value, timeZone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date(value)).map(part => [part.type, part.value]));
  return { day: parts.year + '-' + parts.month + '-' + parts.day, time: parts.hour + ':' + parts.minute };
}

function make(tag, className = '', text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

const hasOpenCriteria = task => Boolean(task?.criteria?.some(item => !item.done));

function makeIcon(name) {
  const node = document.createElement('ha-icon');
  node.setAttribute('icon', name);
  return node;
}

function makeButton(className, key, action) {
  const button = make('button', className);
  button.type = 'button';
  // Permet de rendre le focus au même bouton après un nouveau rendu.
  button.dataset.key = key;
  button.addEventListener('click', action);
  return button;
}

// Déplace les cartes d’une colonne à l’autre : souris, ou appui long au doigt pour laisser le défilement libre.
// Même fonction dans public/app.js, côté webapp.
function dragCards(board, { selector, begin, isBlocked, finish }) {
  const LONG_PRESS = 400;
  const EDGE = 48;
  let pressing = false;
  let dragging = false;
  // L’écouteur doit exister avant le contact pour pouvoir retenir le défilement.
  board.addEventListener('touchmove', event => { if (dragging) event.preventDefault(); }, { passive: false });
  board.addEventListener('contextmenu', event => { if (pressing) event.preventDefault(); });
  board.addEventListener('pointerdown', down => {
    const card = down.target.closest(selector);
    if (!card || pressing || down.button || !down.isPrimary) return;
    const isMouse = down.pointerType === 'mouse';
    const origin = card.closest('.lane');
    const listeners = new AbortController();
    const listen = (type, handler) => window.addEventListener(type, handler, { signal: listeners.signal, capture: true });
    let { clientX: x, clientY: y } = down;
    let ghost;
    let target = null;
    let frame;
    pressing = true;
    const timer = isMouse ? null : setTimeout(start, LONG_PRESS);

    function start() {
      clearTimeout(timer);
      if (!card.isConnected || !begin(card)) return stop();
      dragging = true;
      const rect = card.getBoundingClientRect();
      ghost = card.cloneNode(true);
      ghost.classList.add('drag-ghost');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      ghost.style.width = rect.width + 'px';
      ghost.style.left = rect.left + 'px';
      ghost.style.top = rect.top + 'px';
      card.after(ghost);
      // Au premier plan, la copie n’est ni rognée ni décalée par ses conteneurs.
      if (ghost.showPopover) {
        ghost.popover = 'manual';
        ghost.showPopover();
      }
      card.classList.add('drag-source');
      board.classList.add('dragging');
      if (isMouse) card.setPointerCapture(down.pointerId);
      else navigator.vibrate?.(15);
      follow();
    }
    function follow() {
      if (!board.isConnected) return stop();
      const area = board.getBoundingClientRect();
      const left = Math.max(area.left, 0) + EDGE - x;
      const right = x - Math.min(area.right, innerWidth) + EDGE;
      if (left > 0) board.scrollLeft -= Math.min(left, EDGE) / 4;
      else if (right > 0) board.scrollLeft += Math.min(right, EDGE) / 4;
      ghost.style.transform = 'translate(' + (x - down.clientX) + 'px, ' + (y - down.clientY) + 'px) rotate(1.5deg)';
      const inside = y >= area.top && y <= area.bottom;
      const lane = inside ? [...board.querySelectorAll('.lane')].find(item => {
        const rect = item.getBoundingClientRect();
        return x >= rect.left && x <= rect.right;
      }) : null;
      const next = lane && lane !== origin ? lane : null;
      if (next !== target) {
        target?.classList.remove('drop', 'drop-blocked');
        target = next;
        target?.classList.add(isBlocked(card, target.dataset.status) ? 'drop-blocked' : 'drop');
      }
      frame = requestAnimationFrame(follow);
    }
    function stop(status) {
      const wasDragging = dragging;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      listeners.abort();
      pressing = dragging = false;
      target?.classList.remove('drop', 'drop-blocked');
      if (!wasDragging) return;
      ghost.remove();
      card.classList.remove('drag-source');
      board.classList.remove('dragging');
      // Le relâchement ne doit pas ouvrir la carte.
      const swallow = event => { event.preventDefault(); event.stopPropagation(); };
      window.addEventListener('click', swallow, true);
      setTimeout(() => window.removeEventListener('click', swallow, true), 50);
      finish(status);
    }
    listen('pointermove', event => {
      if (event.pointerId !== down.pointerId) return;
      ({ clientX: x, clientY: y } = event);
      if (dragging) return;
      const distance = Math.hypot(x - down.clientX, y - down.clientY);
      if (isMouse && distance > 5) start();
      else if (!isMouse && distance > 10) stop();
    });
    listen('pointerup', event => {
      if (event.pointerId !== down.pointerId) return;
      ({ clientX: x, clientY: y } = event);
      if (dragging) {
        cancelAnimationFrame(frame);
        follow();
      }
      stop(target?.dataset.status);
    });
    listen('pointercancel', event => { if (event.pointerId === down.pointerId) stop(); });
    listen('keydown', event => {
      if (event.key !== 'Escape' || !dragging) return;
      event.preventDefault();
      event.stopPropagation();
      stop();
    });
  });
}

class Klp1Card extends HTMLElement {
  #hass;
  #config;
  #view = 'list';
  #doneOpen = false;
  #revision = 0;
  #active = [];
  #done = null;
  #today;
  #canWrite = false;
  #canMove = false;
  #url = '';
  #dragged = null;
  #notice = 'Chargement…';
  #failed = false;
  #rendered;
  #editing = null;
  #creationKey;
  #timer;
  #busy = false;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(template.content.cloneNode(true));
    for (const { value, label, icon } of VIEWS) {
      const button = makeButton('', 'view-' + value, () => this.#show(value));
      button.dataset.view = value;
      button.title = label;
      button.setAttribute('aria-label', label);
      button.append(makeIcon(icon));
      this.#get('switch').append(button);
    }
    this.#form.addEventListener('submit', event => { event.preventDefault(); void this.#save(); });
    this.#form.elements.title.addEventListener('input', event => event.target.setCustomValidity(''));
    this.#get('close').addEventListener('click', () => this.#dialog.close());
    this.#get('task-action').addEventListener('click', () => { if (this.#editing) void this.#toggle(this.#editing); });
    this.#get('add').addEventListener('click', () => this.#edit(null));
  }

  static getStubConfig(hass) {
    const entity = Object.keys(hass?.states || {}).find(id => isKlp1Calendar(hass, id));
    return { entity: entity || 'calendar.echeances_klp1', view: 'list' };
  }

  static getConfigForm() {
    const toggle = name => ({ name, selector: { boolean: {} } });
    const options = items => items.map(({ value, label }) => ({ value, label }));
    return {
      schema: [
        { name: 'entity', required: true, selector: { entity: { filter: { domain: 'calendar', integration: DOMAIN } } } },
        { name: 'title', selector: { text: {} } },
        {
          name: '', type: 'grid', schema: [
            { name: 'icon', selector: { icon: { placeholder: DEFAULT_ICON } } },
            { name: 'color', selector: { ui_color: { default_color: 'primary' } } }
          ]
        },
        { name: 'view', selector: { select: { mode: 'box', options: options(VIEWS) } } },
        {
          name: 'content', type: 'expandable', flatten: true, icon: 'mdi:text-short', schema: [
            { name: 'sections', selector: { select: { multiple: true, mode: 'list', options: options(SECTIONS) } } },
            toggle('hide_completed'), toggle('hide_create'), toggle('hide_view_switch'), toggle('hide_domain'), toggle('hide_priority')
          ]
        }
      ],
      computeLabel: ({ name }) => FORM_LABELS[name],
      computeHelper: ({ name }) => FORM_HELPERS[name]
    };
  }

  setConfig(config) {
    if (!/^calendar\.[a-z0-9_]+$/.test(config.entity || '')) throw new Error('Choisis le calendrier de KLP1 (entity).');
    if (config.view && !VIEWS.some(({ value }) => value === config.view)) throw new Error('La vue (view) doit être list ou board.');
    if (config.sections && (!Array.isArray(config.sections)
      || config.sections.some(name => !SECTIONS.some(({ value }) => value === name)))) {
      throw new Error('Les échéances (sections) acceptées sont ' + SECTIONS.map(({ value }) => value).join(', ') + '.');
    }
    const previous = this.#config;
    this.#config = config;
    if (previous?.view !== config.view) this.#view = config.view || 'list';
    if (previous?.entity !== config.entity) {
      this.#revision++;
      if (this.#dialog.open) this.#dialog.close();
      this.#clear('Chargement…');
    } else {
      this.#render();
    }
    void this.#load();
  }

  set hass(value) {
    const previous = this.#hass;
    this.#hass = value;
    // Accorde les champs natifs, comme le sélecteur de date, au thème de Home Assistant.
    this.style.colorScheme = value.themes?.darkMode ? 'dark' : 'light';
    const entity = this.#config?.entity;
    if (!entity || (previous && previous.states?.[entity] === value.states?.[entity])) return;
    if (!this.#dialog.open) void this.#load();
  }

  connectedCallback() {
    void this.#load();
    this.#timer = setInterval(() => {
      if (!document.hidden && !this.#dialog.open) void this.#load();
    }, REFRESH_INTERVAL);
  }

  disconnectedCallback() {
    clearInterval(this.#timer);
    this.#dragged = null;
    this.#revision++;
  }

  getCardSize() { return this.#view === 'board' ? 6 : 1 + Math.max(2, Math.min(this.#active.length, 12)); }

  getGridOptions() {
    return { columns: this.#config?.view === 'board' ? 'full' : 12, min_columns: 6, min_rows: 3 };
  }

  #get(id) { return this.shadowRoot.getElementById(id); }
  get #form() { return this.#get('task-form'); }
  get #dialog() { return this.#get('dialog'); }

  #show(view) {
    if (view === this.#view) return;
    this.#view = view;
    this.#render();
    void this.#load();
  }

  async #load() {
    if (!this.#hass || !this.#config || !this.isConnected) return;
    const revision = ++this.#revision;
    const fetchTasks = state => this.#hass.callWS({ type: DOMAIN + '/tasks', entity: this.#config.entity, state });
    const withDone = !this.#config.hide_completed && (this.#view === 'board' || this.#doneOpen);
    try {
      const [active, done] = await Promise.all([fetchTasks('active'), withDone ? fetchTasks('done') : null]);
      if (revision !== this.#revision) return;
      this.#active = active.items.sort(byDue);
      if (done) this.#done = done.items.sort((a, b) => byDue(b, a));
      this.#today = active.today;
      this.#canWrite = active.can_write;
      // Absent des versions de KLP1 qui n’acceptent pas le statut.
      this.#canMove = active.can_write && Boolean(active.can_set_status);
      this.#url = active.url;
      this.#notice = '';
      this.#failed = false;
      if (!this.#canWrite && this.#dialog.open) this.#dialog.close();
      this.#render();
    } catch (error) {
      if (revision !== this.#revision) return;
      if (this.#dialog.open) this.#dialog.close();
      this.#clear(error?.message || 'Impossible de charger les tâches.', true);
    }
  }

  #clear(notice, failed = false) {
    this.#active = [];
    this.#done = null;
    this.#canWrite = false;
    this.#canMove = false;
    this.#notice = notice;
    this.#failed = failed;
    this.#render();
  }

  #render() {
    // Un nouveau rendu interromprait le glisser-déposer : il est repris à la fin du geste.
    if (this.#dragged) return;
    const config = this.#config;
    const signature = JSON.stringify([config, this.#view, this.#doneOpen, this.#active, this.#done, this.#today, this.#canWrite, this.#canMove, this.#notice]);
    if (signature === this.#rendered) return;
    this.#rendered = signature;

    const color = config.color || 'primary';
    this.style.setProperty('--klp1-color', THEME_COLORS.has(color) ? `var(--${color}-color)` : color);
    this.#get('icon').setAttribute('icon', config.icon || DEFAULT_ICON);
    this.#get('title').textContent = config.title || DEFAULT_TITLE;
    const late = this.#active.filter(task => task.due && task.due < this.#today).length;
    this.#get('summary').textContent = this.#notice ? '' : plural(this.#active.length, 'tâche') + (late ? ` · ${late} en retard` : '');
    this.#get('add').hidden = !this.#canWrite || Boolean(config.hide_create);
    this.#get('switch').hidden = Boolean(config.hide_view_switch);
    for (const button of this.#get('switch').children) {
      button.setAttribute('aria-pressed', String(button.dataset.view === this.#view));
    }

    this.shadowRoot.querySelector('ha-card').dataset.view = this.#view;

    const content = this.#get('content');
    const focused = content.contains(this.shadowRoot.activeElement) && this.shadowRoot.activeElement.dataset.key;
    const scroll = content.querySelector('.board')?.scrollLeft || 0;
    if (this.#notice) {
      const message = make('p', 'message' + (this.#failed ? ' error' : ''), this.#notice);
      message.setAttribute('role', this.#failed ? 'alert' : 'status');
      content.replaceChildren(message);
    } else {
      content.replaceChildren(...(this.#view === 'board' ? [this.#board()] : this.#list()));
    }
    const board = content.querySelector('.board');
    if (board) board.scrollLeft = scroll;
    if (focused) {
      const target = [...content.querySelectorAll('[data-key]')].find(node => node.dataset.key === focused);
      (target || content).focus({ preventScroll: true });
    }
  }

  #list() {
    const shown = this.#config.sections?.length ? this.#config.sections : SECTIONS.map(({ value }) => value);
    const nodes = [];
    for (const { value, label, match } of SECTIONS) {
      const tasks = shown.includes(value) ? this.#active.filter(task => match(task.due, this.#today)) : [];
      if (!tasks.length) continue;
      const section = make('section');
      section.append(this.#sectionTitle(label, tasks.length, value), ...tasks.map(task => this.#task(task)));
      nodes.push(section);
    }
    if (!nodes.length) nodes.push(make('p', 'message', 'Aucune tâche à afficher.'));
    if (!this.#config.hide_completed) nodes.push(this.#doneSection());
    return nodes;
  }

  #doneSection() {
    const section = make('section');
    const heading = make('h3');
    const toggle = makeButton('section-title', 'done', () => {
      this.#doneOpen = !this.#doneOpen;
      this.#render();
      if (this.#doneOpen) void this.#load();
    });
    toggle.setAttribute('aria-expanded', String(this.#doneOpen));
    toggle.append('Terminées', makeIcon('mdi:chevron-down'));
    heading.style.fontSize = 'inherit';
    heading.append(toggle);
    section.append(heading);
    if (this.#doneOpen) section.append(...this.#doneTasks());
    return section;
  }

  #doneTasks() {
    if (!this.#done) return [make('p', 'message', 'Chargement…')];
    if (!this.#done.length) return [make('p', 'message', 'Aucune tâche terminée.')];
    const nodes = this.#done.slice(0, DONE_LIMIT).map(task => this.#task(task));
    const more = this.#done.length - DONE_LIMIT;
    if (more > 0) nodes.push(make('p', 'message', plural(more, 'autre') + ' dans KLP1.'));
    return nodes;
  }

  #board() {
    const board = make('div', 'board');
    board.tabIndex = 0;
    board.dataset.key = 'board';
    board.setAttribute('role', 'region');
    board.setAttribute('aria-label', 'Tableau des tâches par statut');
    for (const { value, color } of STATUSES) {
      const isDone = value === DONE;
      if (isDone && this.#config.hide_completed) continue;
      const tasks = isDone ? this.#done : this.#active.filter(task => task.status === value);
      const title = this.#sectionTitle(value, tasks?.length);
      const dot = make('span', 'dot');
      dot.style.background = color;
      title.prepend(dot);
      const lane = make('section', 'lane');
      lane.append(title, ...(isDone ? this.#doneTasks() : tasks.map(task => this.#task(task))));
      if (!isDone && !tasks.length) lane.append(make('p', 'message', 'Aucune tâche'));
      lane.dataset.status = value;
      board.append(lane);
    }
    if (this.#canMove) this.#enableDrag(board);
    return board;
  }

  #enableDrag(board) {
    const find = row => [...this.#active, ...(this.#done || [])].find(task => task.id === row.dataset.task);
    board.classList.add('movable');
    dragCards(board, {
      selector: '.task',
      begin: row => {
        if (this.#busy) return false;
        this.#dragged = find(row) || null;
        return Boolean(this.#dragged);
      },
      isBlocked: (row, status) => status === DONE && hasOpenCriteria(this.#dragged),
      finish: status => {
        const task = this.#dragged;
        this.#dragged = null;
        this.#render();
        if (task && status && status !== task.status) void this.#move(task, status);
      }
    });
  }

  #sectionTitle(label, count, className = '') {
    const title = make('h3', 'section-title ' + className, label);
    if (count !== undefined) title.append(make('span', 'count', String(count)));
    return title;
  }

  #task(task) {
    const done = task.status === DONE;
    const row = make('div', 'task' + (done ? ' done' : '') + (this.#canWrite ? '' : ' readonly'));
    const body = this.#canWrite ? makeButton('body', 'edit-' + task.id, () => this.#edit(task)) : make('div', 'body');
    body.append(make('span', 'summary', task.title));
    const meta = make('span', 'meta');
    const addMeta = (text, icon, alert) => {
      const item = make('span', alert ? 'alert' : '');
      if (icon) item.append(makeIcon(icon));
      item.append(text);
      meta.append(item);
    };
    const dayLabel = day => day === this.#today ? 'Aujourd’hui' : dateLabel.format(new Date(day + 'T00:00:00Z'));
    const planned = task.plannedStart ? slot(task.plannedStart, this.#hass.config?.time_zone) : null;
    const sameDay = planned?.day === task.due;
    if (task.due) addMeta(dayLabel(task.due) + (sameDay ? ' · ' + planned.time : ''), 'mdi:calendar', !done && task.due < this.#today);
    if (planned && !sameDay) addMeta('Prévu : ' + dayLabel(planned.day) + ' · ' + planned.time, 'mdi:clock-outline');
    if (task.priority === 'Haute' && !this.#config.hide_priority) addMeta('Haute', 'mdi:flag', !done);
    if (task.domain && !this.#config.hide_domain) addMeta(task.domain, 'mdi:folder-outline');
    if (meta.childElementCount) body.append(meta);
    if (this.#canWrite) {
      const check = makeButton('check', 'check-' + task.id, () => void this.#toggle(task));
      check.setAttribute('aria-label', 'Terminer ' + task.title);
      check.setAttribute('aria-pressed', String(done));
      check.append(makeIcon(done ? 'mdi:checkbox-marked' : 'mdi:checkbox-blank-outline'));
      row.append(check);
    }
    row.append(body);
    row.dataset.task = task.id;
    return row;
  }

  #edit(task) {
    if (!this.#canWrite) return;
    this.#editing = task;
    this.#creationKey = task ? null : Array.from(
      crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')
    ).join('');
    this.#form.reset();
    const { title, due, priority, status } = this.#form.elements;
    title.setCustomValidity('');
    title.value = task?.title || '';
    due.value = task?.due || '';
    priority.value = task?.priority || 'Normale';
    this.#get('status-field').hidden = !task || !this.#canMove;
    status.value = task?.status || 'À faire';
    status.options[STATUSES.length - 1].disabled = task?.status !== DONE && hasOpenCriteria(task);
    this.#get('dialog-title').textContent = task ? 'Modifier la tâche' : 'Nouvelle tâche';
    this.#get('task-action').hidden = !task;
    this.#get('task-action').textContent = task?.status === DONE ? 'Rouvrir' : 'Terminer';
    const link = this.#get('open-task');
    link.hidden = !task || !this.#url;
    if (link.hidden) link.removeAttribute('href');
    else link.href = this.#url + '/?tache=' + encodeURIComponent(task.id);
    const criteria = this.#get('criteria');
    criteria.replaceChildren();
    criteria.hidden = !task?.criteria?.length;
    if (!criteria.hidden) {
      const list = make('ul');
      for (const item of task.criteria) list.append(make('li', '', item.label + (item.done ? ' · validé' : ' · à valider')));
      criteria.append(make('p', '', 'Critères d’acceptation'), list);
    }
    this.#error('');
    if (!this.#dialog.open) this.#dialog.showModal();
  }

  #error(message) {
    const node = this.#get('dialog-error');
    node.hidden = !message;
    node.textContent = message;
  }

  #toast(message) {
    this.dispatchEvent(new CustomEvent('hass-notification', { detail: { message }, bubbles: true, composed: true }));
  }

  #blocked(task) {
    if (!hasOpenCriteria(task)) return false;
    if (!this.#dialog.open) this.#edit(task);
    this.#error('Valide les critères d’acceptation dans KLP1 avant de terminer cette tâche.');
    return true;
  }

  async #move(task, status) {
    if (status === DONE && this.#blocked(task)) return;
    await this.#mutate('update', { task_id: task.id, version: task.version, status }, `Tâche déplacée vers « ${status} ».`);
  }

  async #toggle(task) {
    if (this.#busy || !this.#canWrite) return;
    const reopening = task.status === DONE;
    if (!reopening && this.#blocked(task)) return;
    await this.#mutate(reopening ? 'reopen' : 'complete', { task_id: task.id, version: task.version }, reopening ? 'Tâche rouverte.' : 'Tâche terminée.');
  }

  async #save() {
    const { title: input, due, priority, status } = this.#form.elements;
    const title = input.value.trim();
    if (!title) {
      input.setCustomValidity('Indique le titre de la tâche.');
      this.#form.reportValidity();
      return;
    }
    const fields = { title, due: due.value || null, priority: priority.value };
    if (this.#editing) {
      if (this.#canMove && status.value !== this.#editing.status) fields.status = status.value;
      await this.#mutate('update', { ...fields, task_id: this.#editing.id, version: this.#editing.version }, 'Tâche modifiée.');
    } else {
      await this.#mutate('create', { ...fields, key: this.#creationKey }, 'Tâche ajoutée.');
    }
  }

  async #mutate(action, values, success) {
    if (this.#busy || !this.#canWrite) return;
    this.#busy = true;
    const controls = this.#dialog.querySelectorAll('button');
    controls.forEach(button => { button.disabled = true; });
    try {
      await this.#hass.callWS({ type: DOMAIN + '/mutate', entity: this.#config.entity, action, ...values });
      if (this.#dialog.open) this.#dialog.close();
      this.#toast(success);
      await this.#load();
    } catch (error) {
      const message = error?.message || 'Impossible d’enregistrer la tâche.';
      const lost = ['not_found', 'sharing_disabled', 'invalid_auth', 'unauthorized'].includes(error?.code);
      if (lost && this.#dialog.open) this.#dialog.close();
      if (this.#dialog.open) this.#error(message);
      else this.#toast(message);
      if (!this.#dialog.open || error?.code === 'conflict') await this.#load();
    } finally {
      controls.forEach(button => { button.disabled = false; });
      this.#busy = false;
    }
  }
}

if (!customElements.get(CARD_TYPE)) {
  customElements.define(CARD_TYPE, Klp1Card);
  (window.customCards ||= []).push({
    type: CARD_TYPE,
    name: 'KLP1',
    description: 'Tâches KLP1 en liste ou en tableau.',
    preview: true,
    documentationURL: 'https://github.com/gogui63/klp1-hacs#carte',
    getEntitySuggestion: (hass, entityId) => isKlp1Calendar(hass, entityId) ? VIEWS.map(({ value, label }) => ({
      label, config: { type: 'custom:' + CARD_TYPE, entity: entityId, view: value }
    })) : null
  });
}
