# Migrations MySQL MotoRide

Les scripts de ce répertoire sont des migrations ponctuelles non idempotentes.
Leur présence et les contrôles statiques ne prouvent pas qu'elles ont été
appliquées. Aucune migration n'est exécutée automatiquement par l'application.

## Ordre et effets

1. `2026-11-07-add-profile-photo.sql`
   - Ajoute `utilisateur.photo_profil` après `telephone`.
   - Prérequis : table `utilisateur` et colonne `telephone`.
2. `2026-11-09-auth-and-ride-security.sql`
   - Ajoute la confirmation email et la version de session.
   - Marque les comptes existants comme confirmés pour préserver leur accès.
   - Crée `account_token` avec une clé étrangère vers `utilisateur`.
   - Ajoute l'association moto-course et l'index de recherche des motos
     approuvées.
   - Prérequis : tables `utilisateur`, `course` et `moto`, avec les clés et
     colonnes référencées dans le script.
3. `2026-11-10-ride-tracking-pricing.sql`
   - Ajoute à `course` la durée réelle (`duree_reelle_min`) et la dernière
     position du conducteur (`latitude_conducteur`, `longitude_conducteur`,
     `position_conducteur_at`), avec une contrainte de plage GPS.
   - Aucune donnée n'est supprimée ni modifiée; les colonnes existantes
     `distance_km`, `duree_estimee_min`, `tarif_estime`, `tarif_final`,
     `date_debut` et `date_fin` sont réutilisées.
   - Prérequis : la migration 2 appliquée et ces colonnes présentes dans
     `course`.
   - Tarif calculé côté API : `TARIF_BASE_EUR` (2.5), `TARIF_PAR_KM_EUR` (0.9),
     `TARIF_PAR_MIN_EUR` (0.15), `TARIF_MINIMUM_EUR` (5), optionnels dans `.env`.
     `OSRM_BASE_URL` permet de changer le serveur d'itinéraire.

4. `2026-12-04-document-verification.sql`
   - Ajoute le chemin du permis de conduire à chaque demande de moto.
   - Ajoute les informations de contrôle documentaire, l'administrateur ayant
     vérifié la demande et la date de vérification.
   - Prérequis : table `demande_moto` présente.

Les appliquer dans l'ordre des dates, une seule fois chacune, sur MySQL
8.0.16 ou plus récent pour faire respecter `CHECK`. Ne pas les lancer sur une
base dont le schéma a déjà ces changements sans comparer au préalable les
colonnes, index et contraintes existants.

## Procédure de changement

1. Sauvegarder la base avec une clé conservée séparément et vérifier le hash
   SHA-256 lors du transfert.
2. Exécuter `npm run db:restore-check -- <backup> <migration.sql ...>` sur un
   environnement MySQL isolé pour valider la restauration et la migration.
3. Vérifier les prérequis, l'espace disque, la compatibilité MySQL et les
   contraintes existantes.
4. Arrêter l'API pendant la fenêtre de maintenance, appliquer les scripts
   séparément et contrôler leurs résultats dans `information_schema`.
5. Redémarrer l'API, contrôler la connexion et les parcours d'authentification,
   d'inscription, de demande de course et de validation moto.

Les DDL MySQL peuvent provoquer des commits implicites : ne pas considérer
l'ensemble comme une transaction annulable. En cas d'échec partiel, arrêter la
procédure, examiner le schéma et restaurer la sauvegarde validée vers une
nouvelle base; ne pas relancer aveuglément le SQL.

## État d'exécution

Les quatre migrations listées ci-dessus sont documentées, mais leur exécution sur
la base locale ou de production doit être confirmée séparément par l'opérateur.
