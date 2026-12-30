# KLP1 pour Home Assistant

Retrouve tes tâches dans ton tableau de bord Home Assistant et utilise leurs échéances dans tes automatisations. La **carte** sert à consulter et gérer les tâches. Le **calendrier** fournit les dates aux automatisations Home Assistant, par exemple pour faire apparaître un rappel la veille d’une échéance.

[![Ouvrir KLP1 dans HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=gogui63&repository=klp1-hacs&category=integration)

[Installation](#installation) · [Carte du tableau de bord](#ajouter-la-carte) · [Calendrier et automatisations](#calendrier-et-automatisations) · [Dépannage](#dépannage)

![Carte KLP1 en thème clair, avec une tâche en retard, des tâches du jour, une échéance à venir et une tâche sans échéance](https://raw.githubusercontent.com/gogui63/klp1-hacs/main/docs/images/carte.png)

*Carte de la version actuelle avec des tâches de démonstration.*

## Installation

Il te faut **Home Assistant 2026.12 ou ultérieur**, HACS configuré et une instance de KLP1 déjà installée, avec **Réglages → Home Assistant** disponible. L’adresse de l’application doit être joignable en HTTPS depuis le serveur Home Assistant. [Installer HACS](https://www.hacs.dev/docs/use/download/download/)

### 1. Télécharger l’intégration dans HACS

Utilise le bouton en haut de ce guide ou ouvre **HACS → ⋮ → Dépôts personnalisés**. Ajoute l’URL ci-dessous avec la catégorie **Intégration**.

```text
https://github.com/gogui63/klp1-hacs
```

Ouvre **KLP1** dans HACS, clique sur **Télécharger**, puis redémarre Home Assistant. [Versions publiées](https://github.com/gogui63/klp1-hacs/releases)

### 2. Choisir les tâches à partager

Dans **KLP1 → Réglages → Home Assistant**, coche **Activer le partage**, choisis l’un des modes ci-dessous et clique sur **Enregistrer**.

| Mode | Ce que Home Assistant reçoit |
| --- | --- |
| **Tout** | Toutes les tâches et sous-tâches. |
| **Par libellé** | Les tâches et sous-tâches qui portent elles-mêmes le libellé choisi, par exemple `Maison`. Une tâche créée depuis la carte reçoit ce libellé automatiquement. |

Rouvre ces réglages, clique sur **Créer un jeton** et copie le jeton affiché. Il est visible une seule fois. Le jeton est dédié à Home Assistant et se renseigne dans l’intégration.

### 3. Connecter Home Assistant à KLP1

1. Ouvre **Paramètres → Appareils et services → Ajouter une intégration** et sélectionne **KLP1**.
2. Renseigne l’adresse de **KLP1**, par exemple `https://klp1.example.com`. Utilise l’adresse seule, sans chemin tel que `/api/v1`.
3. Colle le jeton dédié, puis valide. L’intégration crée l’entité calendrier **Échéances KLP1**. Ouvre sa fiche dans **Paramètres → Appareils et services → Entités** pour relever son identifiant.

## Ajouter la carte

Dans ton tableau de bord, passe en mode édition, clique sur **Ajouter une carte** et choisis **KLP1**. Tu peux aussi ajouter une carte **Manuel** et utiliser le YAML ci-dessous. Remplace la valeur de `entity` si l’identifiant relevé à l’étape précédente est différent.

```yaml
type: custom:klp1-card
entity: calendar.echeances_klp1
```

Dans **À faire**, les tâches sont rangées par échéance. Si une tâche a un créneau, son heure s’affiche à côté du jour. Un administrateur Home Assistant peut cliquer sur **Ajouter**, modifier un titre, une priorité ou une date, cocher une tâche pour la terminer et la rouvrir depuis **Terminées**. Les autres utilisateurs autorisés à lire l’entité calendrier voient les tâches en lecture seule. La carte affiche les critères d’acceptation. Valide les critères ouverts dans KLP1 avant de terminer la tâche.

![Fenêtre de modification de la carte sur mobile en thème sombre, avec la date, la priorité et les critères d’acceptation](https://raw.githubusercontent.com/gogui63/klp1-hacs/main/docs/images/edition-mobile.png)

*Modification d’une tâche de démonstration sur mobile.*

## Calendrier et automatisations

Chaque tâche **active, partagée et datée** apparaît dans le calendrier Home Assistant comme un événement sur la journée entière. Ouvre **Calendrier** dans la barre latérale et sélectionne **Échéances KLP1** pour vérifier les événements. Ce calendrier fonctionne indépendamment de Google Agenda.

| Exemple prêt à adapter | Résultat dans Home Assistant |
| --- | --- |
| [Récapitulatif à 08:00](https://github.com/gogui63/klp1-hacs/blob/main/examples/recapitulatif.yaml) | Une notification avec les titres des tâches qui arrivent à échéance aujourd’hui, si la liste est non vide. |
| [Alerte la veille à 18:00](https://github.com/gogui63/klp1-hacs/blob/main/examples/alerte-par-tache.yaml) | Une notification par échéance. Le décalage de six heures s’applique au début de la journée d’échéance. |

Pour utiliser un exemple, ouvre **Paramètres → Automatisations et scènes**, crée une automatisation vide, puis sélectionne **⋮ → Modifier en YAML**. Colle le contenu du fichier et remplace chaque occurrence de `calendar.echeances_klp1` si ton entité porte un autre nom. Les horaires suivent le fuseau de Home Assistant.

**Premier test.** Crée une tâche pour aujourd’hui dans KLP1 et ajoute le libellé partagé si nécessaire. Vérifie sa présence dans la carte et le calendrier. Dans l’automatisation du récapitulatif, lance **Exécuter les actions** pour vérifier que la notification reprend son titre. Pour tester une alerte planifiée, crée l’échéance au moins quinze minutes avant l’heure prévue de la notification. [Déclencheurs calendrier de Home Assistant](https://www.home-assistant.io/integrations/calendar/#automation)

### Créer une tâche depuis une automatisation

L’action **KLP1 : Créer une tâche** (`klp1.create_task`) ajoute une tâche sur le premier créneau libre à partir de l’heure souhaitée, par pas de 15 minutes et sans changer de jour. Elle évite les rendez-vous des agendas choisis et les créneaux déjà pris par les tâches KLP1 partagées. Les événements d’une journée ou plus sont ignorés. Si le reste de la journée est complet, l’heure souhaitée est conservée. L’échéance est fixée au même jour. L’action demande une version de KLP1 qui accepte les créneaux depuis Home Assistant.

```yaml
action: klp1.create_task
data:
  title: Plier le linge
  start: "{{ (now() + timedelta(days=1)).strftime('%Y-%m-%d 12:00:00') }}"
  duration: 15
  busy_calendars:
    - calendar.maison
```

## Dépannage

| Symptôme | Vérification |
| --- | --- |
| Le dépôt est introuvable dans HACS. | Ajoute-le aux dépôts personnalisés avec la catégorie **Intégration** et vérifie la version de Home Assistant. |
| Home Assistant ne peut pas joindre KLP1. | Vérifie que le serveur Home Assistant peut accéder à l’adresse HTTPS de KLP1 et que le certificat est valide. |
| La carte n’apparaît pas dans le sélecteur. | Termine d’abord la configuration de l’intégration, puis recharge le tableau de bord. Le JavaScript de la carte est chargé automatiquement. |
| Une tâche manque. | Vérifie son libellé et l’onglet **À faire** ou **Terminées**. Pour le calendrier, vérifie aussi qu’elle est active et possède une échéance. |
| Le jeton est refusé. | Dans KLP1, clique sur **Renouveler le jeton**, puis utilise la demande de réauthentification de l’intégration dans Home Assistant. L’ancien jeton est révoqué à la rotation. |

Pour signaler un problème, indique les versions de Home Assistant et de l’intégration, le mode de partage et l’étape qui bloque. Masque les jetons et les titres de tâches personnelles dans les captures ou journaux. [Ouvrir un ticket](https://github.com/gogui63/klp1-hacs/issues/new)

<details>
<summary>Installation manuelle sans HACS</summary>

Télécharge l’archive source d’une [version publiée](https://github.com/gogui63/klp1-hacs/releases), puis copie le dossier `custom_components/klp1` dans le dossier `custom_components` de ta configuration Home Assistant. Redémarre Home Assistant, puis reprends le guide à l’étape 2.

</details>
