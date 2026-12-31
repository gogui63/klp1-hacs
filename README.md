# KLP1 pour Home Assistant

[![HACS][hacs-badge]][hacs-url]
[![Version][release-badge]][release-url]
[![Home Assistant][ha-badge]][ha-url]

Intégration Home Assistant pour l’organisateur de tâches KLP1. Elle ajoute une carte pour gérer les tâches depuis un tableau de bord, un calendrier des échéances et une action pour créer des tâches depuis une automatisation.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gogui63/klp1-hacs/main/docs/images/tableau-sombre.png">
  <img src="https://raw.githubusercontent.com/gogui63/klp1-hacs/main/docs/images/tableau.png" alt="Carte KLP1 en vue tableau, avec les colonnes À faire, En cours, En attente et Terminé">
</picture>

## Fonctionnalités

- **Carte** : tâches en liste par échéance ou en tableau par statut, configurable dans l’éditeur visuel
- **Calendrier** : une entité `calendar` avec les échéances, utilisable dans les automatisations
- **Action `klp1.create_task`** : création d’une tâche sur le premier créneau libre de la journée
- **Partage limité** : toutes les tâches, ou seulement celles d’un libellé
- **Droits** : modification réservée aux administrateurs, lecture seule pour les autres utilisateurs

## Prérequis

- Home Assistant 2026.12 ou ultérieur
- Une instance KLP1 accessible en HTTPS depuis Home Assistant

## Installation

### HACS

[![Ouvrir KLP1 dans HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=gogui63&repository=klp1-hacs&category=integration)

1. Dans HACS, ouvrir **⋮ → Dépôts personnalisés**.
2. Ajouter `https://github.com/gogui63/klp1-hacs` avec le type **Intégration**.
3. Télécharger **KLP1**.
4. Redémarrer Home Assistant.

### Manuelle

1. Télécharger la [dernière version][release-url].
2. Copier `custom_components/klp1` dans le dossier `custom_components` de la configuration Home Assistant.
3. Redémarrer Home Assistant.

## Configuration

### Dans KLP1

1. Ouvrir **Réglages → Home Assistant**.
2. Cocher **Activer le partage**, choisir le mode, puis enregistrer.
3. Cliquer sur **Créer un jeton** et le copier. Il n’est affiché qu’une fois.

| Mode | Tâches partagées |
| --- | --- |
| Tout | Toutes les tâches et sous-tâches |
| Par libellé | Les tâches et sous-tâches qui portent le libellé choisi. Il est ajouté aux tâches créées depuis Home Assistant |

### Dans Home Assistant

[![Ajouter l’intégration KLP1](https://my.home-assistant.io/badges/config_flow_start.svg)](https://my.home-assistant.io/redirect/config_flow_start/?domain=klp1)

1. Ouvrir **Paramètres → Appareils et services → Ajouter une intégration** et choisir **KLP1**.
2. Saisir l’adresse de KLP1 sans chemin, par exemple `https://klp1.example.com`, puis le jeton.

L’intégration crée l’entité `calendar.echeances_klp1`. Les exemples ci-dessous utilisent cet identifiant.

## Carte

La carte est chargée par l’intégration, sans ressource à déclarer. Dans un tableau de bord, choisir **Ajouter une carte → KLP1**.

| Liste | Modification |
| --- | --- |
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gogui63/klp1-hacs/main/docs/images/liste-sombre.png"><img src="https://raw.githubusercontent.com/gogui63/klp1-hacs/main/docs/images/liste.png" alt="Vue liste, avec les tâches groupées par échéance" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/gogui63/klp1-hacs/main/docs/images/edition-sombre.png"><img src="https://raw.githubusercontent.com/gogui63/klp1-hacs/main/docs/images/edition.png" alt="Fenêtre de modification d’une tâche" width="400"></picture> |

- **Liste** : tâches groupées en En retard, Aujourd’hui, À venir et Sans échéance, avec l’heure du créneau si elle est définie.
- **Tableau** : une colonne par statut. Sur une carte étroite, les colonnes défilent horizontalement.

Les boutons de l’en-tête changent de vue. La case termine ou rouvre une tâche, et un clic sur son titre ouvre la modification. Dans cette fenêtre, **Voir dans KLP1** ouvre la fiche complète de la tâche dans un nouvel onglet. Une tâche dont un critère d’acceptation reste à valider ne peut pas être terminée depuis la carte.

Le statut se change en faisant glisser une tâche d’une colonne à l’autre, à la souris ou après un appui long sur un écran tactile, ou dans la fenêtre de modification. Cette fonction demande une version de KLP1 qui accepte le statut depuis Home Assistant. Sinon, la carte la masque.

### Options

Toutes les options sont disponibles dans l’éditeur visuel.

| Option | Type | Défaut | Description |
| --- | --- | --- | --- |
| `entity` | chaîne | **Requis** | Calendrier créé par l’intégration |
| `title` | chaîne | `Tâches` | Titre de la carte |
| `icon` | chaîne | `mdi:checkbox-marked-circle-outline` | Icône de l’en-tête |
| `color` | chaîne | `primary` | Couleur du thème (`blue`, `teal`…) ou couleur CSS |
| `view` | chaîne | `list` | Vue à l’ouverture : `list` ou `board` |
| `sections` | liste | Toutes | Groupes de la vue liste : `overdue`, `today`, `upcoming`, `undated` |
| `hide_completed` | booléen | `false` | Masque les tâches terminées |
| `hide_create` | booléen | `false` | Masque le bouton d’ajout |
| `hide_view_switch` | booléen | `false` | Masque le choix de la vue |
| `hide_domain` | booléen | `false` | Masque le domaine des tâches |
| `hide_priority` | booléen | `false` | Masque la priorité haute |

### Exemples

Tableau sur toute la largeur d’une section. Pour l’élargir, augmenter le nombre de colonnes de la vue et la largeur de la section. La liste garde la largeur d’une colonne, centrée :

```yaml
type: custom:klp1-card
entity: calendar.echeances_klp1
view: board
grid_options:
  columns: full
```

Tâches urgentes, sans autre commande :

```yaml
type: custom:klp1-card
entity: calendar.echeances_klp1
title: À traiter
icon: mdi:alert-circle-outline
color: red
sections:
  - overdue
  - today
hide_completed: true
hide_create: true
hide_view_switch: true
```

## Calendrier

Chaque tâche partagée, non terminée et datée apparaît comme un événement sur la journée entière. Le calendrier est en lecture seule.

| Exemple d’automatisation | Description |
| --- | --- |
| [`recapitulatif.yaml`](https://github.com/gogui63/klp1-hacs/blob/main/examples/recapitulatif.yaml) | Notification à 8 h avec les échéances du jour |
| [`alerte-par-tache.yaml`](https://github.com/gogui63/klp1-hacs/blob/main/examples/alerte-par-tache.yaml) | Notification la veille à 18 h pour chaque échéance |

Pour les utiliser, créer une automatisation, ouvrir **⋮ → Modifier en YAML** et coller le contenu du fichier.

## Actions

### `klp1.create_task`

Crée une tâche sur le premier créneau libre à partir de l’heure souhaitée, par pas de 15 minutes et dans la même journée. L’échéance est fixée au même jour.

Si aucun créneau n’est libre jusqu’à minuit, `when_full` décide de la suite et une note dans la tâche l’explique. Il faut une version de KLP1 qui accepte cette note : mettre à jour le serveur avant l’intégration, sinon la création échoue les jours complets.

| Paramètre | Requis | Défaut | Description |
| --- | --- | --- | --- |
| `title` | Oui | | Titre de la tâche |
| `start` | Oui | | Date et heure souhaitées |
| `duration` | Non | `15` | Durée en minutes, de 5 à 1440 |
| `priority` | Non | | `Haute`, `Normale` ou `Basse` |
| `busy_calendars` | Non | | Agendas dont les rendez-vous sont évités, sauf ceux d’une journée ou plus |
| `when_full` | Non | `keep_time` | Journée complète : `keep_time` garde l’heure souhaitée, `due_only` met l’échéance seule, sans créneau |
| `config_entry_id` | Non | | Compte KLP1, si plusieurs sont configurés |

```yaml
action: klp1.create_task
data:
  title: Plier le linge
  start: "{{ (now() + timedelta(days=1)).strftime('%Y-%m-%d 12:00:00') }}"
  duration: 15
  busy_calendars:
    - calendar.maison
  when_full: due_only
```

La réponse contient `id`, `title`, `start` (`null` sans créneau), `moved` si l’heure a été décalée et `full` si la journée est complète.

## Dépannage

| Problème | Solution |
| --- | --- |
| KLP1 est injoignable | Vérifier que l’adresse HTTPS répond depuis le serveur Home Assistant et que son certificat est valide |
| La carte est absente ou affiche l’ancienne version | Vérifier que l’intégration est configurée, puis recharger la page en vidant le cache du navigateur |
| Une tâche n’apparaît pas | Vérifier son libellé si le partage est limité. Pour le calendrier, vérifier qu’elle a une échéance et n’est pas terminée |
| Le jeton est refusé | Renouveler le jeton dans KLP1, puis suivre la demande de réauthentification dans Home Assistant |

## Support

Les anomalies et les demandes d’évolution se signalent dans les [tickets GitHub](https://github.com/gogui63/klp1-hacs/issues). Préciser les versions de Home Assistant et de l’intégration, et retirer les jetons et données personnelles des journaux et captures.

[hacs-badge]: https://img.shields.io/badge/HACS-Custom-41BDF5.svg
[hacs-url]: https://hacs.xyz
[release-badge]: https://img.shields.io/github/v/release/gogui63/klp1-hacs
[release-url]: https://github.com/gogui63/klp1-hacs/releases/latest
[ha-badge]: https://img.shields.io/badge/Home%20Assistant-2026.12%2B-18BCF2.svg
[ha-url]: https://www.home-assistant.io
