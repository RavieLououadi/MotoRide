# ⚡ Quick Start Guide - MotoRide

## 🚀 En 5 minutes, lancez l'app complète

### 1️⃣ Démarrer Backend (Terminal 1)
```bash
cd backend
npm start
```
✅ Attend sur http://localhost:3000

### 2️⃣ Démarrer Frontend (Terminal 2)
```bash
cd frontend
npm run dev
```
✅ Ouvre http://localhost:5174

---

## 🔑 Comptes de Test

```
👤 CLIENT
  Email: client1@motoride.fr
  Pass: password123
  
👨‍✈️ CONDUCTEUR
  Email: driver1@motoride.fr
  Pass: password123
```

---

## 📍 URLs Principales

| Page | URL | Rôle |
|------|-----|------|
| **Login** | http://localhost:5174/auth/login | Tous |
| **Demande** | http://localhost:5174/ride-request | CLIENT |
| **Suivi** | http://localhost:5174/ride-tracking/:id | CLIENT |
| **Dashboard** | http://localhost:5174/driver-dashboard | CONDUCTEUR |
| **Historique** | http://localhost:5174/ride-history | CLIENT |

---

## 🧪 Test Rapide (10 min)

### Scénario: Une course complète

**Étape 1: Connectez-vous CLIENT**
1. Aller sur http://localhost:5174/auth/login
2. Email: `client1@motoride.fr`
3. Pass: `password123`
4. Cliquer "Connexion"

**Étape 2: Demander une course**
1. Aller sur http://localhost:5174/ride-request
2. Départ: `10 Rue de la Paix, Paris`
3. Destination: `Gare du Nord, Paris`
4. Vérifier: ✅ Distance affichée
5. Vérifier: ✅ Durée affichée
6. Vérifier: ✅ Tarif affiché
7. Cliquer "CONFIRMER"

**Étape 3: Vérifier le suivi CLIENT**
1. Vérifier: ✅ Statut = DEMANDÉE
2. Vérifier: ✅ Toutes les infos visibles
3. Attendre (ne pas fermer la page)

**Étape 4: Connectez-vous CONDUCTEUR (Nouveau tab)**
1. Ouvrir http://localhost:5174/auth/login (nouveau tab)
2. Email: `driver1@motoride.fr`
3. Pass: `password123`
4. Cliquer "Connexion"

**Étape 5: Dashboard Conducteur**
1. Aller sur http://localhost:5174/driver-dashboard
2. Voir: 📍 Section "Courses Disponibles"
3. Voir: 📍 Votre course s'affiche!
4. Bouton: ✅ "ACCEPTER LA COURSE"

**Étape 6: Accepter la course**
1. Cliquer "ACCEPTER LA COURSE"
2. Attendre 2s
3. Vérifier: ✅ Bouton devient "En cours..."
4. Vérifier: ✅ Course disparaît des "Disponibles"
5. Vérifier: ✅ Course s'ajoute aux "Mes Courses Actives"

**Étape 7: Démarrer la course (Conducteur)**
1. Voir: ✅ Course dans "Mes Courses Actives"
2. Voir: ✅ Bouton "DÉMARRER LA COURSE"
3. Cliquer "DÉMARRER LA COURSE"
4. Attendre 2s
5. Vérifier: ✅ Statut passe à EN_COURS
6. Vérifier: ✅ Bouton change en "TERMINER"

**Étape 8: Vérifier suivi CLIENT (premier tab)**
1. Retourner sur tab CLIENT
2. Vérifier: ✅ Statut passe à EN_COURS
3. Vérifier: ✅ Infos du conducteur s'affichent
4. Vérifier: ✅ Progression affichée

**Étape 9: Terminer la course (Conducteur)**
1. Retourner tab CONDUCTEUR
2. Cliquer "TERMINER LA COURSE"
3. Attendre 2s
4. Vérifier: ✅ Statut passe à TERMINÉE
5. Vérifier: ✅ Course disparaît des "Actives"
6. Vérifier: ✅ Course s'ajoute à "Historique"

**Étape 10: Évaluer (CLIENT)**
1. Retourner tab CLIENT
2. Rafraîchir la page
3. Vérifier: ✅ Statut = TERMINÉE
4. Vérifier: ✅ Tarif final affiché
5. Voir: ✅ Formulaire d'évaluation
6. Donner 5 étoiles
7. Cliquer "Soumettre"
8. Vérifier: ✅ Message de confirmation

---

## ✅ Checklist Quick

- [ ] Backend démarré port 3000
- [ ] Frontend démarré port 5174
- [ ] Login CLIENT fonctionne
- [ ] Demande course affiche distance/durée/tarif
- [ ] Dashboard conducteur affiche courses disponibles
- [ ] Acceptation course fonctionne
- [ ] Démarrage course fonctionne
- [ ] Terminaison course fonctionne
- [ ] Évaluation fonctionne

---

## 🐛 Problèmes Courants

### ❌ "Failed to fetch" sur courses disponibles
**Solution**: Backend pas démarré
```bash
cd backend && npm start
```

### ❌ Carte ne s'affiche pas
**Solution**: Pas de connexion internet ou timeout OpenStreetMap
```
Rafraîchir la page (F5)
Vérifier connexion internet
```

### ❌ "Jeton invalide"
**Solution**: Token expiré
```
Se déconnecter et reconnecter
```

### ❌ Aucune course disponible
**Solution**: Pas de course créée
```
1. Connectez-vous CLIENT
2. Allez sur ride-request
3. Créez une course
4. Allez voir côté CONDUCTEUR
```

---

## 📊 Ce qui a été implémenté

### 🎨 3 Composants React Nouveaux
1. **RideDetailsPanel** - Affichage détaillé d'une course
2. **AvailableRideCard** - Carte d'une course disponible
3. **ActiveRideCard** - Carte d'une course active

### 📄 Pages Mises à Jour
1. **RideTrackingPage** - Utilise RideDetailsPanel
2. **DriverDashboard** - 3 sections: Actives, Disponibles, Historique

### 🐛 Bug Corrigé
- SQL JOIN incorrect dans `getAvailableRides()`

### 💾 ~2,400 lignes de code
- ~1,200 JSX
- ~1,200 CSS

---

## 📞 Besoin d'aide?

### Logs Backend
```bash
# Dans le dossier backend:
tail -f logs/*.log
```

### Console Navigateur
```
Appuyer F12 → Console → Chercher les erreurs
```

### Endpoints API
```bash
# Tester un endpoint:
curl http://localhost:3000/api/rides/available \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🎯 Points Clés à Vérifier

| Point | ✅ Attendu |
|-------|-----------|
| Distance | Affichée en km |
| Durée | Affichée en minutes |
| Tarif | Affiché en euros (€) |
| Infos conducteur | Affichées après acceptation |
| Statut mise à jour | En temps réel |
| Boutons fonctionnels | Tous répondent |
| Responsive | Mobile/Tablet/Desktop OK |

---

## 🚀 Vous êtes prêt!

La MotoRide est prête à rouler! 🏍️

Lancez les serveurs et testez. Si tout fonctionne, le projet est complet!

Bon test! 💪

