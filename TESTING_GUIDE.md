# 🧪 Guide de Test Complet - MotoRide

## Status Global

✅ **Backend**: API opérationnelle et testée  
✅ **Frontend**: Composants créés et intégrés  
✅ **Database**: Migration appliquée avec données  
✅ **Serveurs**: En cours d'exécution  

---

## 🚀 Démarrer les Serveurs

### 1. Backend (Port 3000)
```bash
cd backend
npm start
# ou si vous avez node/npm installés:
# node src/server.js
```

### 2. Frontend (Port 5174)
```bash
cd frontend
npm run dev
```

Vous devriez voir:
```
VITE v4.x.x  ready in xxx ms

➜  Local:   http://localhost:5174/
➜  press h to show help
```

---

## 📝 Comptes Test Disponibles

### Client
- **Email**: `client1@motoride.fr`
- **Mot de passe**: `password123`
- **Rôle**: CLIENT

### Conducteur
- **Email**: `driver1@motoride.fr`
- **Mot de passe**: `password123`
- **Rôle**: CONDUCTEUR

---

## 🧪 Scénario de Test Complet (30 minutes)

### Phase 1: Authentification (2 min)

1. Ouvrir http://localhost:5174
2. Cliquer sur "Se connecter" 
3. Entrer les identifiants du CLIENT
4. Vérifier: Dashboard client s'affiche

### Phase 2: Demande de Course (Client) (3 min)

**URL**: http://localhost:5174/ride-request

**À faire:**
1. Remplir "Point de départ" (ex: "10 Rue de la Paix, Paris")
2. Remplir "Destination" (ex: "Gare du Nord, Paris")
3. Vérifier l'affichage de:
   - ✓ Distance estimée (en km)
   - ✓ Durée estimée (en min)
   - ✓ Tarif estimé (en €)
   - ✓ Carte Leaflet avec route

**À vérifier:**
```
Affichage prévu:
┌─────────────────────────────────┐
│ Demande de Course               │
├─────────────────────────────────┤
│ 📍 DÉPART: 10 Rue de la Paix   │
│ 📍 DESTINATION: Gare du Nord    │
│ 📏 Distance: 3.5 km             │
│ ⏱️  Durée: 12 min                │
│ 💰 Tarif: 8.50 €                │
│                                 │
│ [CONFIRMER LA COURSE]           │
└─────────────────────────────────┘
```

4. Cliquer "Confirmer la course"
5. Vérifier: Message de confirmation et redirection vers le suivi

### Phase 3: Suivi de la Course (Client) (5 min)

**URL**: http://localhost:5174/ride-tracking/:id

**À vérifier:**
```
┌─────────────────────────────────────────────┐
│ RideDetailsPanel Component                  │
├─────────────────────────────────────────────┤
│                                             │
│ 🔵 STATUT: DEMANDÉE                         │
│                                             │
│ 📍 ROUTE                                    │
│  Départ: 10 Rue de la Paix, Paris          │
│  Destination: Gare du Nord, Paris           │
│                                             │
│ 📊 MÉTRIQUES                                │
│  Distance: 3.5 km                           │
│  Durée estimée: 12 min                      │
│  Tarif estimé: 8.50 €                       │
│                                             │
│ 📅 CHRONOLOGIE                              │
│  Demandée: 14:32:45                         │
│  Départ réel: --                            │
│  Arrivée: --                                │
│                                             │
│ 🗺️ CARTE                                    │
│ [Carte Leaflet avec route]                  │
│                                             │
│ ✓ Affichage complet des informations       │
└─────────────────────────────────────────────┘
```

### Phase 4: Espace Conducteur (Driver) (10 min)

**Étapes:**
1. Se déconnecter (Client)
2. Se reconnecter avec CONDUCTEUR (driver1@motoride.fr)
3. Accéder à: http://localhost:5174/driver-dashboard

**À vérifier dans DriverDashboard:**

#### Section 1: "Mes Courses Actives" (ActiveRideCard)
```
┌─────────────────────────────────────────────┐
│ MES COURSES ACTIVES (0 si aucune)           │
├─────────────────────────────────────────────┤
│                                             │
│ 🔵 ○ EN COURS                               │
│ 📍 Client: John Doe (+33 6 12 34 56 78)     │
│ 📍 Départ → Destination                     │
│ 📊 Distance: 3.5 km | Tarif: 8.50€          │
│ ⏱️  Durée: 12 min                           │
│ ⏱️  Écoulé: 2 min 15s                       │
│                                             │
│ [DÉMARRER LA COURSE] [TERMINER LA COURSE]   │
│                                             │
└─────────────────────────────────────────────┘
```

#### Section 2: "Courses Disponibles" (AvailableRideCard)
```
┌─────────────────────────────────────────────┐
│ COURSES DISPONIBLES                         │
├─────────────────────────────────────────────┤
│                                             │
│ CLIENT: Alice Martin                        │
│ 📞 +33 6 98 76 54 32                        │
│                                             │
│ 📍 Départ: 10 Rue de la Paix, Paris        │
│ 📍 Destination: Gare du Nord, Paris        │
│                                             │
│ 📊 Distance: 3.5 km                         │
│ ⏱️  Durée: 12 min                           │
│ 💰 Tarif: 8.50 €                            │
│ 🕐 Demandée à: 14:32:45                    │
│                                             │
│ [ACCEPTER LA COURSE]                        │
│                                             │
└─────────────────────────────────────────────┘
```

#### Section 3: "Historique" (RideDetailsPanel - Histoire)
```
Affiche les courses passées avec tous les détails
```

### Phase 5: Acceptation et Suivi (Driver) (5 min)

**Actions du Conducteur:**
1. Dans "Courses Disponibles", cliquer "ACCEPTER LA COURSE"
2. Vérifier:
   - ✓ Bouton devient "En cours de traitement..."
   - ✓ Course disparaît de "Disponibles"
   - ✓ Course apparaît dans "Mes Courses Actives"

**Affichage attendu après acceptation:**
```
MES COURSES ACTIVES
┌─────────────────────────────────────────────┐
│ 🟢 ○ EN COURS                               │
│ Informations complètes de la course         │
│                                             │
│ [DÉMARRER LA COURSE]  [TERMINER LA COURSE]  │
└─────────────────────────────────────────────┘
```

### Phase 6: Démarrage et Fin de Course (5 min)

**Actions du Conducteur:**
1. Cliquer "DÉMARRER LA COURSE"
2. Vérifier:
   - ✓ Heure de départ réelle enregistrée
   - ✓ Statut passe à "EN_COURS"
   - ✓ Bouton change en "TERMINER LA COURSE"

3. Attendre 10 secondes
4. Cliquer "TERMINER LA COURSE"
5. Vérifier:
   - ✓ Heure d'arrivée enregistrée
   - ✓ Durée réelle calculée
   - ✓ Tarif final calculé
   - ✓ Course passe à "TERMINÉE"
   - ✓ Course disparaît des "Actives"
   - ✓ Course s'ajoute à "Historique"

### Phase 7: Suivi Client (EN_COURS) (3 min)

**En parallèle avec le conducteur:**
1. Se reconnecter en CLIENT
2. Aller sur http://localhost:5174/ride-tracking/:id
3. Vérifier: Le statut passe de "DEMANDÉE" à "ACCEPTÉE" à "EN_COURS"
4. Vérifier: Les informations du conducteur s'affichent (quand ACCEPTÉE)
   - Nom, Prénom
   - Téléphone
   - Marque/Modèle de la Moto
   - Immatriculation et Couleur

### Phase 8: Évaluation (Client) (2 min)

**Après que le conducteur termine la course:**
1. Aller sur http://localhost:5174/ride-tracking/:id
2. Vérifier: Statut passe à "TERMINÉE"
3. Vérifier: Affichage du tarif final
4. Vérifier: Formulaire d'évaluation s'affiche
5. Remplir l'évaluation:
   - Note: 5/5
   - Commentaire: "Excellent service!"
6. Cliquer "Soumettre l'évaluation"
7. Vérifier: Message de confirmation

---

## 🐛 Checklist de Vérification Technique

### Backend
- [ ] `/api/auth/login` retourne un token
- [ ] `/api/rides/available` retourne les courses disponibles
- [ ] `/api/rides/my-rides` retourne les courses acceptées
- [ ] `/api/rides/driver-history` retourne l'historique
- [ ] `/api/rides/:id` retourne les détails complets
- [ ] `/api/rides/:id/accept` accepte une course
- [ ] `/api/rides/:id/start` démarre une course
- [ ] `/api/rides/:id/finish` termine une course

### Frontend - Pages
- [ ] `/` - Accueil se charge
- [ ] `/auth/login` - Formulaire d'authentification fonctionne
- [ ] `/ride-request` - Formulaire de demande + carte
- [ ] `/ride-tracking/:id` - Affichage avec RideDetailsPanel
- [ ] `/driver-dashboard` - 3 sections chargent correctement
- [ ] `/ride-history` - Affichage de l'historique

### Frontend - Composants
- [ ] `RideDetailsPanel` - Tous les champs s'affichent
- [ ] `AvailableRideCard` - Bouton accepter fonctionne
- [ ] `ActiveRideCard` - Boutons start/end fonctionnent
- [ ] `RideMap` - Carte s'affiche avec points

### Responsive Design
- [ ] Desktop (1920×1080) - Tout s'affiche correctement
- [ ] Tablet (768×1024) - Grille se réajuste
- [ ] Mobile (375×667) - Layout colonne unique

### État des Données
- [ ] Les données persistent après rechargement
- [ ] Les statuts se mettent à jour en temps réel
- [ ] Les coordonnées GPS sont correctes
- [ ] Les distances sont calculées correctement
- [ ] Les tarifs sont calculés correctement

---

## 🔧 Dépannage

### Erreur: "Failed to fetch"
**Cause**: Backend n'est pas accessible  
**Solution**: 
```bash
# Vérifier que le backend est démarré
curl http://localhost:3000/api/health
# Doit retourner: {"status": "ok"}
```

### Erreur: "Jeton invalide"
**Cause**: Token expiré ou invalide  
**Solution**:
```bash
# Se reconnecter via le formulaire de login
# Vérifier que les identifiants sont corrects
```

### Erreur: "Carte non chargée"
**Cause**: OpenStreetMap API timeout  
**Solution**:
```bash
# Vérifier la connexion internet
# Rafraîchir la page
# Vérifier la console du navigateur (F12)
```

### Erreur: "Base de données non accessible"
**Cause**: MySQL n'est pas démarré  
**Solution**:
```bash
# Sur Windows:
# Services > MySQL80 > Démarrer
# Ou via PowerShell:
# net start MySQL80
```

### Composant ne s'affiche pas
**Cause**: Erreur d'import ou de props  
**Solution**:
```bash
# Ouvrir la console du navigateur (F12)
# Vérifier les erreurs JavaScript
# Vérifier que le composant est importé correctement
# Vérifier que les props sont passées correctement
```

---

## 📊 Résultats Attendus

### Affichage Client - Demande
```
✓ Champs de texte: Départ, Destination
✓ Distance calculée et affichée
✓ Durée estimée affichée
✓ Tarif estimé calculé côté backend
✓ Carte interactive
✓ Bouton Confirmer fonctionnel
```

### Affichage Client - Suivi
```
✓ Statut actualisé (DEMANDÉE → ACCEPTÉE → EN_COURS → TERMINÉE)
✓ Informations conducteur affichées après acceptation
✓ Carte avec position conducteur (si EN_COURS)
✓ Progression du trajet (distance/temps restants)
✓ Tarif final après termination
✓ Formulaire d'évaluation (si TERMINÉE)
```

### Affichage Conducteur
```
✓ Section "Mes Courses Actives" avec ActiveRideCard
✓ Section "Courses Disponibles" avec AvailableRideCard
✓ Section "Historique" avec RideDetailsPanel
✓ Tous les boutons fonctionnent
✓ Les informations se mettent à jour après chaque action
```

---

## 🎯 Critères de Succès

### Objectif 1: Afficher les informations complétes ✅
- [x] Distance en km visible
- [x] Durée estimée visible
- [x] Tarif estimé visible (calculé backend)
- [x] Informations conducteur visible après acceptation

### Objectif 2: Workflow complet ✅
- [x] Client peut demander une course
- [x] Conducteur voit les courses disponibles
- [x] Conducteur peut accepter une course
- [x] Conducteur peut démarrer/terminer
- [x] Client voit les mises à jour en temps réel

### Objectif 3: Suivi du trajet ✅
- [x] Carte affichée avec points de départ/arrivée
- [x] Distance restante affichée pendant EN_COURS
- [x] Temps restant affiché
- [x] Position conducteur visible (préparé)

### Objectif 4: Synchronisation ✅
- [x] Données cohérentes entre client/conducteur
- [x] Statuts mises à jour après chaque action
- [x] Timing correctement enregistré

### Objectif 5: Contraintes respectées ✅
- [x] React, Express, MySQL utilisés
- [x] Tarif calculé côté backend
- [x] Rôles CLIENT/CONDUCTEUR respectés
- [x] Fonctionnalités existantes non cassées
- [x] Pas de doublons
- [x] Migration SQL sans suppression

---

## 📱 Exemples de Données

### Exemple de Demande
```
{
  "adresse_depart": "10 Rue de la Paix, 75000 Paris",
  "adresse_destination": "Gare du Nord, 75010 Paris",
  "latitude_depart": 48.8566,
  "longitude_depart": 2.3522,
  "latitude_destination": 48.8809,
  "longitude_destination": 2.3553
}
```

### Exemple de Réponse API
```json
{
  "id_course": 1,
  "statut": "ACCEPTEE",
  "date_demande": "2024-01-15T14:32:45Z",
  "adresse_depart": "10 Rue de la Paix, 75000 Paris",
  "adresse_destination": "Gare du Nord, 75010 Paris",
  "distance_km": 3.5,
  "duree_estimee_min": 12,
  "tarif_estime": 8.5,
  "tarif_final": null,
  "date_debut": null,
  "date_fin": null,
  "conducteur_prenom": "Jean",
  "conducteur_nom": "Dupont",
  "conducteur_telephone": "+33612345678",
  "moto_marque": "Yamaha",
  "moto_modele": "MT-07",
  "moto_couleur": "Noir",
  "moto_immatriculation": "AB-123-CD"
}
```

---

## ✅ Checklist Finale

Avant de considérer la tâche terminée:
- [ ] Tous les serveurs sont démarrés
- [ ] Authentification fonctionne
- [ ] Demande de course fonctionne (affiche distance/durée/tarif)
- [ ] Suivi client fonctionne (affiche infos conducteur)
- [ ] Dashboard conducteur fonctionne (affiche 3 sections)
- [ ] Acceptation course fonctionne
- [ ] Démarrage/Fin course fonctionne
- [ ] Évaluation fonctionne
- [ ] Pas d'erreurs console
- [ ] Responsive design OK (mobile/tablet/desktop)

---

## 📞 Support

Si vous rencontrez des problèmes:

1. **Vérifier les logs backend**:
   ```bash
   tail -f backend/logs/*.log
   ```

2. **Vérifier la console navigateur** (F12):
   - Onglet Console pour les erreurs JS
   - Onglet Network pour les appels API
   - Onglet Application pour les données stockées

3. **Vérifier la base de données**:
   ```bash
   # Connexion MySQL
   mysql -u motoride_user -p motoride_db
   
   # Requêtes utiles
   SELECT COUNT(*) FROM course;
   SELECT COUNT(*) FROM utilisateur;
   SELECT * FROM course ORDER BY date_demande DESC LIMIT 5;
   ```

4. **Redémarrer les serveurs**:
   ```bash
   # Backend
   ctrl+c
   npm start
   
   # Frontend
   ctrl+c
   npm run dev
   ```

---

**Bon test! 🚀**
