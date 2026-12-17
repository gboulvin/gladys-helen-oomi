# Helen / Oomi

Prix spot de l'électricité finlandaise pour les contrats spot Helen / Oomi : prix de l'heure (ou du quart d'heure) en cours, statistiques du jour, et scènes qui réagissent à une électricité bon marché ou chère.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **Helen / Oomi** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Les prix viennent des données publiques du marché finlandais (Nord Pool day-ahead, via porssisahko.net, TVA comprise). Aucun compte ni clé d'API n'est nécessaire, mais l'intégration demande un accès Internet (cloud) et n'a de sens qu'en Finlande.

- **Marge du contrat (c/kWh)** : la marge de votre contrat, ajoutée au prix du marché (TVA comprise).
- **Prix bas jusqu'à** / **Prix élevé à partir de** (c/kWh) : les seuils des trois niveaux _bas_, _normal_ et _élevé_.
- **Intervalle de rafraîchissement (s)** : fréquence de lecture des prix (une minute minimum).

Le bouton **Tester le service de prix** vérifie la connexion.

## Utilisation

Dans l'onglet Découverte, ajoutez l'appareil **Helen / Oomi spot price**. Il fournit le prix actuel, le prix moyen, le plus bas et le plus haut du jour (c/kWh, marge comprise) et un indicateur « prix bas actuellement ».

## Scènes et tableaux de bord

- **Déclencheur « Niveau de prix changé »** : se déclenche quand le prix passe à un autre niveau. Filtrez sur le nouveau niveau ; les variables sont `level`, `previous_level` et `price`.
- **Action « Rafraîchir les prix spot »** : relit les prix maintenant. Sorties : `price`, `level`, `next_price` (-1 si inconnu).
- **Action « Trouver la période la moins chère »** : trouve la plage de N heures la moins chère parmi les prix connus (ceux du lendemain sont publiés l'après-midi). Sorties : `found`, `is_now`, `start`, `end`, `average_price`. Pratique pour lancer un lave-vaisselle ou un chauffe-eau au meilleur moment.
- **Widget « Prix spot »** : courbe des prix avec l'heure actuelle, prix actuel et moyen, niveau, créneau suivant et bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-helen-oomi/issues).
