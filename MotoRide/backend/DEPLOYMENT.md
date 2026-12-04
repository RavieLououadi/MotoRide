# Préparation de sécurité et déploiement MotoRide

## Exemples et secrets

Copier `backend/.env.example` vers `backend/.env` pour le développement et
`frontend/.env.example` vers `frontend/.env`. Les valeurs des exemples sont
des placeholders; ne pas y saisir de mot de passe, clé, jeton ou URL Redis
privée. `.gitignore` ignore les fichiers `.env` et variantes, tout en autorisant
les seuls `.env.example`.

En production, injecter les valeurs via le gestionnaire de secrets de la
plateforme (ou un mécanisme équivalent), pas depuis un fichier commité. Les
fichiers d'exemple ne prouvent pas que les variables réelles sont définies ni
que leurs services sont joignables.

## Clé de chiffrement des sauvegardes

Générer une clé aléatoire de 32 octets en Base64 :

```powershell
Set-Location backend
node scripts/database-backup.js keygen
```

La commande affiche une seule clé sur stdout et ne l'écrit pas dans un fichier.
La transmettre directement au gestionnaire de secrets, sans la coller dans le
code, Git, ticket, journal, capture d'écran ou historique de commande. Définir
la valeur comme `BACKUP_ENCRYPTION_KEY` dans l'environnement du job de backup
et de restauration. Garder une copie de secours contrôlée séparément des
fichiers chiffrés; perdre la clé rend les sauvegardes irrécupérables. Ne pas
remplacer la clé avant d'avoir migré et vérifié les anciennes sauvegardes avec
un plan de rotation.

Le format est authentifié AES-256-GCM. Le script vérifie l'authenticité
complète du fichier avant de transmettre une seule instruction SQL à MySQL,
puis calcule SHA-256 pour comparer les copies transférées. Un hash seul ne
remplace pas l'authentification GCM. Les permissions POSIX demandées par le
script ne remplacent pas des ACL restrictives sur l'hôte Windows.

## Sauvegarde et restauration

Prérequis : `mysqldump` et `mysql` présents dans `PATH`, accès à la base,
`BACKUP_ENCRYPTION_KEY` et droits MySQL adaptés. Le backup est écrit par défaut
sous `%USERPROFILE%\\.motoride\\backups` et chiffré avant d'être stocké.

```powershell
Set-Location backend
npm run db:backup
Get-FileHash "$HOME\\.motoride\\backups\\<fichier>.sql.enc" -Algorithm SHA256
npm run db:restore-check -- "C:\\chemin\\<fichier>.sql.enc"
```

`restore-check` authentifie d'abord le fichier avant de donner le SQL à MySQL,
le restaure ensuite dans une base temporaire isolée, vérifie les tables, puis
supprime cette base temporaire. Pour tester une migration sur la copie :

```powershell
npm run db:restore-check -- "C:\\chemin\\<fichier>.sql.enc" "..\\database\\migrations\\2026-11-07-add-profile-photo.sql"
```

Pour tester toutes les migrations, les passer dans l'ordre :

```powershell
npm run db:restore-check -- "C:\\chemin\\<fichier>.sql.enc" "..\\database\\migrations\\2026-11-07-add-profile-photo.sql" "..\\database\\migrations\\2026-11-09-auth-and-ride-security.sql"
```

Ce contrôle nécessite un serveur MySQL et un compte temporairement autorisé à
créer et supprimer une base. Il n'a pas été exécuté dans le cadre de la
préparation actuelle.

Une restauration réelle peut exécuter des `DROP` présents dans le dump :

```powershell
npm run db:restore -- "C:\\chemin\\<fichier>.sql.enc" "moto_ride_restore" "--confirm-target=moto_ride_restore"
```

La base cible doit exister. Lire le nom et confirmer la cible explicitement,
sauvegarder cette cible avant restauration et ne jamais tester en écrasant la
base de production. Les sauvegardes chiffrées doivent être copiées hors machine,
protégées par ACL et couvertes par une politique de rétention.

## Migrations

Consulter [`../database/migrations/README.md`](../database/migrations/README.md)
pour l'inventaire, les prérequis, l'ordre et les contrôles. Ces scripts sont
ponctuels et ne sont pas exécutés automatiquement. La vérification effectuée
ici porte uniquement sur les fichiers et leur documentation : aucune migration
n'est déclarée exécutée.

## SMTP réel

Le démarrage en production exige les variables `SMTP_HOST`, `SMTP_PORT`,
`SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_SECURE` et `APP_BASE_URL`.
Utiliser les paramètres délivrés par votre fournisseur, son compte SMTP réel et
une adresse d'expéditeur autorisée. Valeurs usuelles à confirmer auprès du
fournisseur :

- Port 587 : `SMTP_SECURE=false`; MotoRide exige STARTTLS.
- Port 465 : `SMTP_SECURE=true`; TLS dès la connexion.

`APP_BASE_URL` doit être l'origine HTTPS publique du frontend, sans chemin,
identifiant, query ou fragment, et correspondre à une entrée exacte de
`CORS_ALLOWED_ORIGINS`. Les identifiants ne sont pas fournis ni testés ici.
Aucun email n'est simulé ou envoyé par les tests hors SMTP.

## HTTPS, TLS, CORS et URL publiques

- Terminer HTTPS sur un proxy/load balancer réellement configuré et appliquer
  les redirections HTTP vers HTTPS en amont. L'API refuse les requêtes qu'Express
  ne reconnaît pas comme HTTPS en production.
- Renseigner `TRUST_PROXY` avec le nombre exact de proxies de confiance (par
  exemple `1` uniquement si un seul proxy fiable est devant l'API) ou avec les
  adresses/CIDR des proxies. Ne pas utiliser `*` ni faire confiance à des
  en-têtes transférés par des clients directs.
- Lister dans `CORS_ALLOWED_ORIGINS` les origines HTTPS exactes, séparées par
  des virgules, sans chemin ni slash final.
- Le build frontend de production doit recevoir
  `VITE_API_BASE_URL=https://<hôte-api>/api`. Le code refuse HTTP, localhost,
  identifiants intégrés, query ou URL hors `/api` en production.
- Définir `DB_SSL_CA` sur un certificat CA existant et utiliser le TLS MySQL
  avec validation du certificat.
- Configurer `REDIS_URL` en   `rediss://` avec authentification pour le stockage partagé des limites de
  tentatives. Chaque instance doit joindre le même Redis privé avec TLS.

## Limitation des tentatives multi-instance

En production, l'application refuse de démarrer sans `REDIS_URL` en TLS. Les
compteurs de connexion et d'email utilisent des espaces de clés Redis distincts
et sont partagés entre les instances. La limite de connexion ne compte que les
réponses HTTP 401 (identifiants incorrects) : les connexions réussies et les
erreurs de compte/configuration ne consomment pas les tentatives. Elle autorise
100 échecs par adresse IP sur 15 minutes. Le préfixe de clé de connexion est
versionné pour ne pas hériter des compteurs antérieurs à cette règle. En développement, l'absence de Redis
conserve le stockage mémoire local uniquement. Une panne Redis en production
doit être traitée comme indisponibilité, pas contournée par retour au mémoire.

## Contrôles non réalisés ici

Les tests automatisés valident les règles de configuration, la génération
locale de clés, l'intégrité cryptographique de fixtures, la documentation des
migrations et les URL/CORS/limiteurs sans joindre de services. Ils ne prouvent
pas la connectivité MySQL/Redis/SMTP, l'émission d'emails, la restauration réelle,
l'application d'une migration, ni la terminaison HTTPS du domaine de production.
