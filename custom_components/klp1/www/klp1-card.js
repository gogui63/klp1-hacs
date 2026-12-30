const paths = {
  tasks: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 12 2.5 2.5L16 9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  circle: '<circle cx="12" cy="12" r="8"/>',
  done: '<circle cx="12" cy="12" r="8"/><path d="m8 12 2.5 2.5L16 9"/>',
  edit: '<path d="M12 20h8M5 19l4-1 10-10-3-3L6 15l-1 4Z"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths[name] + '</svg>';

const template = document.createElement('template');
template.innerHTML = `<style>
:host {
  --page: light-dark(#eef1f5, #15181e);
  --card: light-dark(#fff, #222730);
  --input: light-dark(#f5f7fa, #292f3a);
  --text: var(--primary-text-color, light-dark(#202943, #edf2fb));
  --subtle: light-dark(#52617a, #aebbd0);
  --line: light-dark(#dce3ed, #404c60);
  --hover: light-dark(#edf2f9, #2d394c);
  --accent: light-dark(#285693, #b5ceff);
  --accent-fill: light-dark(#305c9e, #adc9ff);
  --accent-text: light-dark(#fff, #142b4b);
  --selected: light-dark(#eaf1fc, #2c4162);
  --alert: light-dark(#a33d3b, #ffb6b0);
  --alert-fill: light-dark(#fff0ee, #492f36);
  font: 14px/1.45 system-ui, sans-serif;
  color: var(--text);
}
*, *::before, *::after { box-sizing: border-box; }
body, h1, h2, h3, p { margin: 0; }
button, input, select { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: transparent; }
button:focus-visible, select:focus-visible, input:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
[hidden] { display: none !important; }
svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.65; stroke-linecap: round; stroke-linejoin: round; flex-shrink: 0; }
.card { background: var(--ha-card-background, var(--card)); overflow: hidden; }
/* ha-card met les éléments .card-header en 24 px : rétablir la taille de la carte. */
.card-header { font-size: 14px; line-height: 1.45; letter-spacing: normal; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 18px 20px 14px; }
.heading { display: flex; align-items: center; gap: 12px; min-width: 0; }
.heading-mark { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 10px; background: var(--selected); color: var(--accent); flex-shrink: 0; }
.card-header h2 { font-size: 21px; line-height: 1.2; letter-spacing: -.025em; font-weight: 650; }
.card-header p { color: var(--subtle); font-size: 12px; margin-top: 2px; }
.primary, .secondary { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; padding: 0 12px; border: 1px solid var(--line); border-radius: 9px; font-weight: 600; white-space: nowrap; }
.primary { background: var(--accent-fill); border-color: transparent; color: var(--accent-text); }
.primary:hover { filter: brightness(.94); }
.secondary:hover { background: var(--hover); }
.icon-button { display: grid; place-items: center; width: 40px; height: 40px; padding: 0; border-radius: 8px; color: var(--subtle); }
.icon-button:hover { background: var(--hover); color: var(--accent); }
.switcher { display: flex; align-items: center; gap: 4px; padding: 0 20px; border-bottom: 1px solid var(--line); }
.switcher button { min-height: 44px; padding: 0 10px; color: var(--subtle); font-weight: 550; border-bottom: 2px solid transparent; }
.switcher button[aria-pressed="true"] { border-color: var(--accent); color: var(--accent); }
.group { padding: 12px 12px 6px; }
.group + .group { border-top: 1px solid var(--line); }
.group h3 { margin: 0 8px 4px; font-size: 12px; font-weight: 650; color: var(--subtle); }
.group h3.overdue { color: var(--alert); }
.row { display: grid; grid-template-columns: 38px minmax(0, 1fr) 32px; min-width: 0; align-items: center; gap: 4px; border-radius: 8px; padding: 3px 4px 3px 0; }
.row:hover, .row:focus-within { background: var(--hover); }
.task-button { display: block; min-width: 0; padding: 6px 0; text-align: left; }
.task-button strong { display: block; overflow-wrap: anywhere; font-weight: 600; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; color: var(--subtle); font-size: 12px; margin-top: 3px; }
.priority { border-radius: 5px; background: var(--alert-fill); color: var(--alert); padding: 1px 5px; font-size: 11px; font-weight: 600; }
.complete { width: 38px; }
.complete svg { width: 17px; height: 17px; }
.complete[aria-pressed="true"] { color: var(--accent); }
.edit { width: 32px; }
.edit svg { width: 16px; height: 16px; }
.empty { padding: 18px 20px; color: var(--subtle); font-size: 13px; }
.card-footer { display: flex; align-items: center; min-height: 38px; padding: 8px 20px; border-top: 1px solid var(--line); color: var(--subtle); font-size: 12px; }
dialog { width: min(460px, calc(100% - 24px)); max-height: calc(100dvh - 24px); padding: 0; border: 1px solid var(--line); border-radius: 14px; background: var(--card); color: var(--text); box-shadow: 0 16px 48px #0e152849; overflow: hidden; }
dialog[open] { display: flex; flex-direction: column; }
dialog::backdrop { background: #10172585; }
.dialog-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--line); }
.dialog-header h2 { font-size: 18px; font-weight: 650; }
.dialog-body { display: grid; gap: 14px; min-height: 0; overflow: auto; padding: 16px; }
.fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.field { display: grid; gap: 4px; min-width: 0; color: var(--subtle); font-size: 12px; }
input, select { width: 100%; min-width: 0; min-height: 40px; padding: 6px 8px; border: 1px solid var(--line); border-radius: 7px; background: var(--input); color: var(--text); }
.criteria { padding: 10px; border-radius: 8px; background: var(--input); font-size: 13px; }
.criteria p { font-weight: 600; }
.criteria ul { margin: 6px 0 0; padding-inline-start: 18px; color: var(--subtle); }
.warning { color: var(--alert); background: var(--alert-fill); border-radius: 8px; padding: 8px; font-size: 13px; }
.dialog-footer { border-top: 1px solid var(--line); padding: 10px 16px; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
@media (max-width: 440px) {
  .card-header { padding-inline: 14px; }
  .heading { gap: 8px; }
  .heading-mark { width: 32px; height: 32px; }
  .switcher, .card-footer { padding-inline: 14px; }
  .group { padding-inline: 6px; }
}
@media (max-width: 350px) { .fields { grid-template-columns: minmax(0, 1fr); } .dialog-footer { justify-content: flex-start; } }

button:disabled { opacity: .65; cursor: default; }
.card-footer button { color: var(--accent); margin-inline-start: auto; }
</style>
  <ha-card class="card" aria-labelledby="card-title">
    <header class="card-header">
      <div class="heading">
        <span class="heading-mark" data-icon="tasks"></span>
        <div><h2 id="card-title">Mes tâches</h2><p>KLP1</p></div>
      </div>
      <button class="primary" id="add" hidden><span data-icon="plus"></span>Ajouter</button>
    </header>
    <div class="switcher" role="group" aria-label="Afficher les tâches">
      <button type="button" data-view="active" aria-pressed="true">À faire</button>
      <button type="button" data-view="done" aria-pressed="false">Terminées</button>
    </div>
    <div id="task-groups"></div>
    <footer class="card-footer"><span id="status" role="status"></span><button id="refresh" type="button">Actualiser</button></footer>
  </ha-card>
<dialog id="dialog" aria-labelledby="dialog-title">
  <header class="dialog-header">
    <h2 id="dialog-title"></h2>
    <button class="icon-button" id="close" type="button" aria-label="Fermer" data-icon="close"></button>
  </header>
  <form class="dialog-body" id="task-form">
    <label class="field">Titre<input name="title" maxlength="160" required autofocus></label>
    <div class="fields">
      <label class="field">Échéance<input name="due" type="date"></label>
      <label class="field">Priorité<select name="priority"><option>Haute</option><option>Normale</option><option>Basse</option></select></label>
    </div>
    <div class="criteria" id="criteria" hidden></div>
    <p class="warning" id="dialog-error" role="alert" hidden></p>
  </form>
  <footer class="dialog-footer">
    <button class="secondary" id="task-action" type="button" hidden></button>
    <button class="primary" type="submit" form="task-form">Enregistrer</button>
  </footer>
</dialog>
`;

const command = 'klp1/';
const dateLabel = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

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

class Klp1Card extends HTMLElement {
  #hass;
  #entity;
  #view = 'active';
  #revision = 0;
  #tasks = [];
  #today;
  #canWrite = false;
  #editing = null;
  #creationKey;
  #timer;
  #busy = false;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).append(template.content.cloneNode(true));
    this.shadowRoot.querySelectorAll('[data-icon]').forEach(node => { node.innerHTML = icon(node.dataset.icon); });
    this.form.addEventListener('submit', event => { event.preventDefault(); void this.save(); });
    this.form.elements.title.addEventListener('input', () => this.form.elements.title.setCustomValidity(''));
    this.get('close').addEventListener('click', () => this.dialog.close());
    this.get('task-action').addEventListener('click', () => { if (this.#editing) void this.toggle(this.#editing); });
    this.get('add').addEventListener('click', () => this.edit(null));
    this.get('refresh').addEventListener('click', () => void this.load());
    for (const button of this.shadowRoot.querySelectorAll('[data-view]')) {
      button.addEventListener('click', () => {
        if (button.dataset.view === this.#view) return;
        this.#view = button.dataset.view;
        this.clear('Chargement…');
        void this.load();
      });
    }
  }

  get(id) { return this.shadowRoot.getElementById(id); }
  get form() { return this.get('task-form'); }
  get dialog() { return this.get('dialog'); }

  setConfig(config) {
    if (!/^calendar\.[a-z0-9_]+$/.test(config.entity || '')) throw new Error('Choisis le calendrier de KLP1 (entity).');
    if (this.#entity === config.entity) return;
    this.#entity = config.entity;
    this.#revision++;
    if (this.dialog.open) this.dialog.close();
    this.clear('Chargement…');
    if (this.isConnected && this.#hass) void this.load();
  }

  static getStubConfig(hass) {
    return { entity: Object.keys(hass?.states || {}).find(id => /^calendar\.echeances_klp1/.test(id)) || 'calendar.echeances_klp1' };
  }

  set hass(value) {
    const first = !this.#hass;
    this.#hass = value;
    if (first && this.isConnected && this.#entity) void this.load();
  }

  connectedCallback() {
    if (this.#hass && this.#entity) void this.load();
    this.#timer = setInterval(() => {
      if (!document.hidden && !this.dialog.open) void this.load();
    }, 30_000);
  }

  disconnectedCallback() {
    clearInterval(this.#timer);
    this.#revision++;
  }

  getCardSize() { return 5; }

  async load(message) {
    if (!this.#hass || !this.#entity || !this.isConnected) return;
    const revision = ++this.#revision;
    try {
      const result = await this.#hass.callWS({ type: command + 'tasks', entity: this.#entity, state: this.#view });
      if (revision !== this.#revision) return;
      this.#tasks = result.items;
      this.#today = result.today;
      this.#canWrite = result.can_write;
      if (!this.#canWrite && this.dialog.open) this.dialog.close();
      this.render(message);
    } catch (error) {
      if (revision !== this.#revision) return;
      if (this.dialog.open) this.dialog.close();
      this.clear(error?.message || 'Impossible de charger les tâches.');
    }
  }

  clear(message) {
    this.#tasks = [];
    this.#canWrite = false;
    this.render(message);
  }

  render(message) {
    this.get('add').hidden = !this.#canWrite;
    const groups = this.get('task-groups');
    groups.replaceChildren();
    for (const button of this.shadowRoot.querySelectorAll('[data-view]')) {
      button.setAttribute('aria-pressed', String(button.dataset.view === this.#view));
    }
    const items = [...this.#tasks].sort((a, b) => (a.due || '').localeCompare(b.due || '')
      || (a.plannedStart || '').localeCompare(b.plannedStart || '') || a.title.localeCompare(b.title, 'fr'));
    const sections = this.#view === 'done' ? [['Terminées', items]] : [
      ['En retard', items.filter(task => task.due && task.due < this.#today), 'overdue'],
      ['Aujourd’hui', items.filter(task => task.due === this.#today)],
      ['À venir', items.filter(task => task.due && task.due > this.#today)],
      ['Sans échéance', items.filter(task => !task.due)]
    ];
    for (const [label, rows, highlight] of sections) {
      if (!rows.length) continue;
      const section = make('section', 'group');
      section.append(make('h3', highlight, label));
      for (const task of rows) section.append(this.row(task));
      groups.append(section);
    }
    if (!items.length && !message) groups.append(make('p', 'empty', 'Aucune tâche à afficher.'));
    this.get('status').textContent = message || items.length + (items.length === 1 ? ' tâche' : ' tâches');
  }

  actionButton(name, label, style, action) {
    const button = make('button', 'icon-button ' + style);
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.innerHTML = icon(name);
    button.addEventListener('click', action);
    return button;
  }

  row(task) {
    const row = make('div', 'row');
    const done = task.status === 'Terminé';
    const title = make(this.#canWrite ? 'button' : 'div', 'task-button');
    title.append(make('strong', '', task.title));
    if (this.#canWrite) title.addEventListener('click', () => this.edit(task));
    const meta = make('span', 'meta');
    const dayLabel = day => day === this.#today ? 'Aujourd’hui' : dateLabel.format(new Date(day + 'T00:00:00Z'));
    const planned = task.plannedStart ? slot(task.plannedStart, this.#hass.config?.time_zone) : null;
    const sameDay = planned?.day === task.due;
    if (task.due) meta.append(make('span', '', dayLabel(task.due) + (sameDay ? ' · ' + planned.time : '')));
    if (planned && !sameDay) meta.append(make('span', '', 'Prévu : ' + dayLabel(planned.day) + ' · ' + planned.time));
    if (task.domain) meta.append(make('span', '', task.domain));
    if (task.priority === 'Haute') meta.append(make('span', 'priority', 'Haute'));
    if (meta.childElementCount) title.append(meta);
    if (!this.#canWrite) {
      row.style.gridTemplateColumns = '1fr';
      row.style.paddingInline = '8px';
      row.append(title);
      return row;
    }
    const complete = this.actionButton(done ? 'done' : 'circle', (done ? 'Rouvrir ' : 'Terminer ') + task.title, 'complete', () => void this.toggle(task));
    complete.setAttribute('aria-pressed', String(done));
    row.append(complete, title, this.actionButton('edit', 'Modifier ' + task.title, 'edit', () => this.edit(task)));
    return row;
  }

  edit(task) {
    if (!this.#canWrite) return;
    this.#editing = task;
    this.#creationKey = task ? null : globalThis.crypto?.randomUUID?.() || Array.from(
      globalThis.crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')
    ).join('');
    this.form.reset();
    this.form.elements.title.setCustomValidity('');
    this.form.elements.title.value = task?.title || '';
    this.form.elements.due.value = task?.due || '';
    this.form.elements.priority.value = task?.priority || 'Normale';
    this.get('dialog-title').textContent = task ? 'Modifier la tâche' : 'Nouvelle tâche';
    this.get('task-action').hidden = !task;
    this.get('task-action').textContent = task?.status === 'Terminé' ? 'Rouvrir' : 'Terminer';
    const criteria = this.get('criteria');
    criteria.replaceChildren();
    criteria.hidden = !task?.criteria?.length;
    if (!criteria.hidden) {
      const list = make('ul');
      for (const item of task.criteria) list.append(make('li', '', item.label + (item.done ? ' · validé' : ' · à valider')));
      criteria.append(make('p', '', 'Critères d’acceptation'), list);
    }
    this.error('');
    if (!this.dialog.open) this.dialog.showModal();
  }

  error(message) {
    const node = this.get('dialog-error');
    node.hidden = !message;
    node.textContent = message;
  }

  async toggle(task) {
    if (this.#busy || !this.#canWrite) return;
    if (task.status !== 'Terminé' && task.criteria?.some(item => !item.done)) {
      if (!this.dialog.open) this.edit(task);
      this.error('Valide les critères d’acceptation dans KLP1 avant de terminer cette tâche.');
      return;
    }
    const reopening = task.status === 'Terminé';
    await this.mutate(reopening ? 'reopen' : 'complete', { task_id: task.id, version: task.version }, reopening ? 'Tâche rouverte.' : 'Tâche terminée.');
  }

  async save() {
    const title = this.form.elements.title.value.trim();
    if (!title) {
      this.form.elements.title.setCustomValidity('Indique le titre de la tâche.');
      this.form.reportValidity();
      return;
    }
    const fields = { title, due: this.form.elements.due.value || null, priority: this.form.elements.priority.value };
    if (this.#editing) {
      await this.mutate('update', { ...fields, task_id: this.#editing.id, version: this.#editing.version }, 'Tâche modifiée.');
    } else {
      await this.mutate('create', { ...fields, key: this.#creationKey }, 'Tâche ajoutée.');
    }
  }

  async mutate(action, values, message) {
    if (this.#busy || !this.#canWrite) return;
    this.#busy = true;
    const controls = [...this.shadowRoot.querySelectorAll('dialog button')];
    controls.forEach(button => { button.disabled = true; });
    try {
      await this.#hass.callWS({ type: command + 'mutate', entity: this.#entity, action, ...values });
      if (this.dialog.open) this.dialog.close();
      if (action === 'create') this.#view = 'active';
      await this.load(message);
      this.shadowRoot.querySelector('[aria-pressed="true"][data-view]')?.focus({ preventScroll: true });
    } catch (error) {
      const message = error?.message || 'Impossible d’enregistrer la tâche.';
      if (['not_found', 'sharing_disabled', 'invalid_auth', 'unauthorized'].includes(error?.code)) {
        if (this.dialog.open) this.dialog.close();
        this.clear(message);
        await this.load(message);
      } else {
        if (this.dialog.open) this.error(message);
        if (!this.dialog.open || error?.code === 'conflict') await this.load(this.dialog.open ? undefined : message);
      }
    } finally {
      controls.forEach(button => { button.disabled = false; });
      this.#busy = false;
    }
  }
}

if (!customElements.get('klp1-card')) {
  customElements.define('klp1-card', Klp1Card);
  (window.customCards ||= []).push({
    type: 'klp1-card',
    name: 'KLP1',
    description: 'Consulter et gérer les tâches partagées',
    preview: false
  });
}
