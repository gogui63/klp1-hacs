# Organisateur de vie pour Home Assistant

Cette intégration relie Home Assistant à une instance de l’organisateur. Elle fournit une carte avec création, édition, clôture et réouverture des tâches, et un calendrier en lecture seule pour les automatisations. Elle vise Home Assistant **2026.12 ou ultérieur**.

## Installation HACS

1. Dans HACS, ouvre **⋮ → Dépôts personnalisés** et colle l’URL GitHub du dépôt dédié. Choisis **Intégration**, puis télécharge **Organisateur de vie**.
2. Redémarre Home Assistant. Dans l’organisateur, ouvre **Réglages → Home Assistant**, active le partage **Tout** ou **Par libellé**, puis crée un jeton.
3. Dans Home Assistant, ouvre **Paramètres → Appareils et services → Ajouter une intégration** et sélectionne **Organisateur de vie**. Renseigne l’origine HTTPS de l’application et colle le jeton. L’origine est l’adresse du serveur sans chemin, par exemple `https://organisateur.example.com`.
4. Dans un tableau de bord, ajoute la carte **Organisateur de vie** dans le sélecteur. Tu peux aussi ajouter cette configuration manuelle en remplaçant l’identifiant par celui de l’entité calendrier créée.

```yaml
type: custom:organisateur-de-vie-card
entity: calendar.echeances_de_l_organisateur
```

Le composant charge le JavaScript de la carte automatiquement. Si la carte n’apparaît pas immédiatement après avoir ajouté l’intégration, recharge le tableau de bord. Pour une installation sans HACS, copie le dossier `custom_components/organisateur_de_vie` dans le dossier `custom_components` de ta configuration Home Assistant, puis redémarre.

## Accès et calendriers

L’organisateur applique le périmètre de partage lors de chaque requête. Seuls les comptes qui peuvent lire l’entité calendrier peuvent lire la carte. Les écritures dans la carte sont réservées aux administrateurs Home Assistant. Les critères d’acceptation se valident dans l’organisateur. En mode **Par libellé**, une tâche ajoutée depuis la carte reçoit le libellé choisi.

Le jeton reste dans la configuration serveur de Home Assistant. Après rotation, l’intégration demandera le nouveau jeton lorsque l’API refusera l’ancien. Si le partage est suspendu, réactive-le dans l’organisateur.

Une échéance sans heure est un événement sur la journée entière. Les tâches terminées et les créneaux de travail restent hors du calendrier. Les exemples ci-dessous utilisent l’heure locale de Home Assistant. Remplace l’identifiant de calendrier à chaque occurrence si ton entité porte un autre nom.

- [Récapitulatif matinal à 08:00](./examples/recapitulatif.yaml)
- [Alerte par tâche la veille à 18:00](./examples/alerte-par-tache.yaml)

Pour vérifier un déclencheur avec une échéance réelle, laisse au moins quinze minutes entre la création de l’événement et le moment attendu. [Calendriers et automatisations](https://www.home-assistant.io/integrations/calendar/#automation)
