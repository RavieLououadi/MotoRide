# MotoRide

MotoRide est une application de réservation et de suivi de courses développée dans le cadre du BTS SIO option SLAM.

## Fonctionnalités

- authentification avec comptes client, conducteur et administrateur ;
- demande, acceptation, démarrage, suivi, terminaison et annulation d’une course ;
- consultation des historiques ;
- gestion du profil et de la photo de profil ;
- gestion des motos et validation des documents ;
- tableaux de bord adaptés aux trois rôles ;
- estimation de distance, durée et tarif côté backend.

## Technologies

- Frontend : React 19, Vite, React Router.
- Backend : Node.js, Express.
- Base de données : MySQL.
- Autres services : JWT, Leaflet, OSRM, Nodemailer.

## Structure

```text
MotoRide/
  backend/    API Express
  frontend/   Application React
  database/   Migrations MySQL
```

## Installation

### 1. Base de données

Créer une base MySQL nommée `moto_ride`, puis appliquer les migrations dans l’ordre indiqué dans `database/migrations/README.md`.

### 2. Backend

```powershell
cd MotoRide/backend
npm install
Copy-Item .env.example .env
npm start
```

Renseigner les variables de `.env`, notamment la connexion MySQL et le secret JWT.

### 3. Frontend

```powershell
cd MotoRide/frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Le frontend est disponible sur `http://localhost:5173` et utilise par défaut `http://127.0.0.1:3000/api`.

## Vérifications

Frontend :

```powershell
cd MotoRide/frontend
npm run lint
npm run build
```

Backend :

```powershell
cd MotoRide/backend
npm test
```

## Sécurité avant dépôt

Ne jamais ajouter :

- les fichiers `.env` ;
- les mots de passe ou secrets ;
- les clés privées ;
- les fichiers de sauvegarde ;
- les photos ou documents déposés par les utilisateurs ;
- `node_modules` ou les dossiers de build.

Les fichiers sensibles locaux doivent rester exclus grâce au `.gitignore`.
