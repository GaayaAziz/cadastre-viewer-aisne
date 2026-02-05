# 🗺️ Cadastre Viewer - Département Aisne (02)

Application web interactive de consultation du cadastre du département de l'Aisne (02) avec enrichissement des données propriétaires via les APIs MAJIC et SIRENE.

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/postgresql-16-blue.svg)](https://www.postgresql.org/)
[![PostGIS](https://img.shields.io/badge/postgis-3.4-green.svg)](https://postgis.net/)

---

## 📋 Table des matières

- [Vue d'ensemble](#-vue-densemble)
- [Fonctionnalités](#-fonctionnalités)
- [Architecture](#-architecture)
- [Prérequis](#-prérequis)
- [Installation](#-installation)
  - [Méthode 1 : Installation rapide (avec dump)](#méthode-1--installation-rapide-avec-dump-recommandé)
  - [Méthode 2 : Installation complète (depuis zéro)](#méthode-2--installation-complète-depuis-zéro)
- [Configuration](#-configuration)
- [Utilisation](#-utilisation)
- [Structure du projet](#-structure-du-projet)
- [APIs et sources de données](#-apis-et-sources-de-données)
- [Développement](#-développement)
- [Limitations](#-limitations)
- [Contact](#-contact)

---

## 🎯 Vue d'ensemble

Cette application permet de :
- ✅ Visualiser **999 138 parcelles cadastrales** du département 02 (Aisne) sur une carte interactive
- ✅ Consulter les informations cadastrales détaillées de chaque parcelle (IDU, commune, section, surface)
- ✅ Identifier les propriétaires **personnes morales** via les fichiers MAJIC (Opendatasoft)
- ✅ Enrichir automatiquement avec les données **SIRENE** (INSEE) des entreprises
- ✅ Afficher des **statistiques agrégées** par zone géographique en temps réel

### Technologies utilisées

| Couche | Technologie |
|--------|-------------|
| **Frontend** | React 18 + TypeScript + Vite |
| **Cartographie** | Leaflet + react-leaflet |
| **Backend** | NestJS + TypeScript |
| **Base de données** | PostgreSQL 16 + PostGIS 3.4 |
| **Containerisation** | Docker + Docker Compose |
| **APIs externes** | Opendatasoft (MAJIC), INSEE (SIRENE) |

---

## ✨ Fonctionnalités

### 🗺️ Carte interactive
- Fond de carte OpenStreetMap
- Chargement dynamique des parcelles par bounding box
- Navigation fluide (zoom, déplacement)
- Limite intelligente de 1500 parcelles pour optimiser les performances

### 📊 Popup d'information parcelle
Cliquez sur une parcelle pour afficher :
- **Informations cadastrales** : IDU, commune, section, numéro, surface
- **Propriétaire personne morale** : SIREN, dénomination (si disponible)
- **Enrichissement SIRENE** :
  - Forme juridique et statut administratif (actif/cessé)
  - Activité principale (code NAF + libellé)
  - Effectifs et catégorie d'entreprise
  - Adresse complète du siège social
  - Date de création
  - Caractère employeur et ESS

### 📈 Panneau de statistiques
Statistiques en temps réel de la zone visible :
- Nombre total de parcelles
- Surface totale (m², hectares, km²)
- Répartition par commune (top 10)

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend (React)                        │
│  - Leaflet pour la cartographie                            │
│  - Composants : MapView, StatsPanel, ParcelPopup           │
│  - Chargement bbox-driven via BboxLoader                   │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP REST
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                   Backend (NestJS)                          │
│  ┌─────────────────┐  ┌──────────────────┐                 │
│  │ ParcellesModule │  │   MajicModule    │                 │
│  │ - Controller    │  │ - MajicService   │                 │
│  │ - Service       │  │ - SirenService   │                 │
│  │ - Repository    │  │ - Cache 24h/7j   │                 │
│  └─────────────────┘  └──────────────────┘                 │
└────────┬───────────────────────┬──────────────────────────┘
         │                       │
         │                       └──────► APIs externes:
         │                                - Opendatasoft (MAJIC)
         │                                - INSEE (SIRENE)
         │                                - recherche-entreprises.api.gouv.fr
         ▼
┌─────────────────────────────────────────────────────────────┐
│            PostgreSQL 16 + PostGIS 3.4                      │
│  - Table : cadastre.parcelles_02                            │
│  - 999 138 parcelles géolocalisées                          │
│  - Index spatial GiST pour performances                     │
│  - Projection WGS84 (EPSG:4326)                             │
└─────────────────────────────────────────────────────────────┘
```

---

## ⚙️ Prérequis

Avant de commencer, assurez-vous d'avoir installé :

- **Node.js** : version 18 ou supérieure ([télécharger](https://nodejs.org/))
- **npm** : version 8 ou supérieure (inclus avec Node.js)
- **Docker Desktop** : pour PostgreSQL/PostGIS ([télécharger](https://www.docker.com/products/docker-desktop))
- **Git** : pour cloner le repository ([télécharger](https://git-scm.com/))

**Optionnel (pour installation depuis zéro) :**
- **GDAL/OGR** : pour l'import des fichiers Shapefile

---

## 📦 Installation

### Méthode 1 : Installation rapide (avec dump) - **Recommandé**

⏱️ **Temps estimé : 5 minutes**

#### 1. Cloner le repository

```bash
git clone https://github.com/GaayaAziz/cadastre-viewer-aisne.git
cd cadastre-viewer-aisne
```

#### 2. Télécharger la base de données

Téléchargez le fichier `cadastre.dump` (200 MB) depuis la page [Releases](https://github.com/GaayaAziz/cadastre-viewer-aisne/releases/latest) du repository.

Placez le fichier à la racine du projet :
```
cadastre-viewer-aisne/
├── backend/
├── frontend/
├── cadastre.dump          ← ici
├── docker-compose.yml
└── README.md
```

#### 3. Démarrer la base de données

```bash
docker-compose up -d
```

**Attendez 10 secondes** que PostgreSQL soit complètement démarré.

**Linux/macOS :**
```bash
sleep 10
```

**Windows PowerShell :**
```powershell
Start-Sleep -Seconds 10
```

#### 4. Importer le dump

**Linux/macOS :**
```bash
docker cp cadastre.dump adapt_db:/tmp/cadastre.dump
docker exec -it adapt_db pg_restore -U adapt -d cadastre /tmp/cadastre.dump
```

**Windows PowerShell :**
```powershell
docker cp cadastre.dump adapt_db:/tmp/cadastre.dump
docker exec -it adapt_db pg_restore -U adapt -d cadastre /tmp/cadastre.dump
```

> **Note :** Vous verrez 3 avertissements concernant les schémas `tiger`, `tiger_data` et `topology`. C'est normal et peut être ignoré - ces schémas sont créés automatiquement par PostGIS.

#### 5. Vérifier l'import

```bash
docker exec -it adapt_db psql -U adapt -d cadastre -c "SELECT COUNT(*) FROM cadastre.parcelles_02;"
```

**Résultat attendu :**
```
 count  
--------
 999138
(1 row)
```

✅ **Parfait !** Passez à la section [Configuration](#-configuration)

---

### Méthode 2 : Installation complète (depuis zéro)

⏱️ **Temps estimé : 30-45 minutes**

Cette méthode vous permet de reconstruire la base de données à partir des données cadastrales brutes.

#### 1. Cloner le repository

```bash
git clone https://github.com/GaayaAziz/cadastre-viewer-aisne.git
cd cadastre-viewer-aisne
```

#### 2. Démarrer la base de données

```bash
docker-compose up -d
```

Attendez 10 secondes que PostgreSQL soit prêt.

#### 3. Télécharger les données cadastrales

Téléchargez le **Parcellaire Express (PCI)** pour le département 02 depuis le site IGN :

🔗 [https://geoservices.ign.fr/parcellaire-express-pci](https://geoservices.ign.fr/parcellaire-express-pci)

- Choisissez le département **02 - Aisne**
- Téléchargez l'archive au format **Shapefile**
- Extrayez l'archive

Vous devriez avoir plusieurs fichiers dont :
- `PARCELLE.SHP`
- `PARCELLE.SHX`
- `PARCELLE.DBF`
- `PARCELLE.PRJ`

Placez ces fichiers dans un dossier, par exemple : `/chemin/vers/pci02/`

#### 4. Importer les données avec GDAL

Utilisez Docker avec l'image GDAL pour importer les Shapefiles dans PostgreSQL :

**Linux/macOS :**
```bash
docker run --rm \
  -v "/chemin/vers/pci02:/data" \
  ghcr.io/osgeo/gdal:alpine-small-latest \
  ogr2ogr -progress -f "PostgreSQL" \
  "PG:host=host.docker.internal port=5432 dbname=cadastre user=adapt password=adapt" \
  "/data/PARCELLE.SHP" \
  -nln "cadastre.parcelles_02" \
  -lco GEOMETRY_NAME=geom \
  -lco FID=id \
  -nlt PROMOTE_TO_MULTI \
  -t_srs EPSG:4326
```

**Windows PowerShell :**
```powershell
docker run --rm `
  -v "C:\chemin\vers\pci02:/data" `
  ghcr.io/osgeo/gdal:alpine-small-latest `
  ogr2ogr -progress -f "PostgreSQL" `
  "PG:host=host.docker.internal port=5432 dbname=cadastre user=adapt password=adapt" `
  "/data/PARCELLE.SHP" `
  -nln "cadastre.parcelles_02" `
  -lco GEOMETRY_NAME=geom `
  -lco FID=id `
  -nlt PROMOTE_TO_MULTI `
  -t_srs EPSG:4326
```

> ⚠️ **Important :** Remplacez `/chemin/vers/pci02` ou `C:\chemin\vers\pci02` par le chemin **absolu** vers votre dossier contenant les fichiers SHP.

L'import prend environ **15-20 minutes** selon votre machine.

#### 5. Créer l'index spatial

Pour optimiser les performances des requêtes spatiales :

```bash
docker exec -it adapt_db psql -U adapt -d cadastre -c "CREATE INDEX IF NOT EXISTS parcelles_02_geom_gix ON cadastre.parcelles_02 USING GIST (geom);"
```

#### 6. Vérifier l'import

```bash
docker exec -it adapt_db psql -U adapt -d cadastre -c "SELECT COUNT(*) FROM cadastre.parcelles_02;"
```

---

## 🔧 Configuration

### Backend

1. Créez un fichier `.env` dans le dossier `backend/` :

```bash
cd backend
cp .env.example .env
```

2. Éditez le fichier `backend/.env` :

```properties
# Database
DATABASE_URL=postgresql://adapt:adapt@localhost:5432/cadastre

# Opendatasoft MAJIC API
ODS_DOMAIN=public.opendatasoft.com
ODS_DATASET=buildingref-france-majic-parcelles-millesime

# INSEE API - Obtenir une clé gratuite sur https://api.insee.fr/
INSEE_API_KEY=VOTRE_CLE_API_INSEE

# Server
PORT=3000
CORS_ORIGIN=http://localhost:5173
```

#### 🔑 Obtenir une clé API INSEE (gratuit)

1. Créez un compte sur [api.insee.fr](https://api.insee.fr/)
2. Connectez-vous et allez dans **"Mes applications"**
3. Cliquez sur **"Créer une application"**
4. Souscrivez à l'API **"Sirene V3"**
5. Récupérez votre **clé API** dans la console
6. Copiez-la dans `INSEE_API_KEY=...`

### Frontend

1. Créez un fichier `.env` dans le dossier `frontend/` :

```bash
cd ../frontend
cp .env.example .env
```

2. Éditez le fichier `frontend/.env` :

```properties
# Backend API URL
VITE_API_BASE_URL=http://localhost:3000
```

### Installation des dépendances

**Backend :**
```bash
cd backend
npm install
```

**Frontend :**
```bash
cd ../frontend
npm install
```

---

## 🚀 Utilisation

### Démarrer l'application

**1. Backend (dans un terminal)**

```bash
cd backend
npm run start:dev
```

Le serveur démarre sur `http://localhost:3000`

**Vérification :**
```bash
curl http://localhost:3000/parcelles/stats?bbox=3.5,49.4,3.7,49.5
```

**2. Frontend (dans un nouveau terminal)**

```bash
cd frontend
npm run dev
```

L'application web est accessible sur `http://localhost:5173`

### Utiliser l'interface

1. **Ouvrez votre navigateur** : http://localhost:5173

2. **Navigation sur la carte** :
   - 🖱️ Glisser pour déplacer
   - 🔍 Molette pour zoomer/dézoomer
   - Les parcelles se chargent automatiquement

3. **Cliquer sur une parcelle** pour afficher :
   - Informations cadastrales (IDU, commune, section, surface)
   - Propriétaire (si personne morale avec SIREN)
   - Données enrichies SIRENE (activité, effectifs, adresse, etc.)

4. **Panneau statistiques** (à gauche) :
   - Mise à jour automatique selon la zone visible
   - Nombre de parcelles et surface totale
   - Répartition par commune

---

## 📁 Structure du projet

```
cadastre-viewer-aisne/
│
├── backend/                        # API NestJS
│   ├── src/
│   │   ├── database/              # Module base de données (Pool PostgreSQL)
│   │   │   └── database.module.ts
│   │   │
│   │   ├── parcelles/             # Module parcelles cadastrales
│   │   │   ├── dto/
│   │   │   │   └── parcelles-query.dto.ts
│   │   │   ├── types/
│   │   │   │   ├── geojson.type.ts
│   │   │   │   └── parcelle-stats.type.ts
│   │   │   ├── parcelles.controller.ts
│   │   │   ├── parcelles.service.ts
│   │   │   └── parcelles.repository.ts
│   │   │
│   │   ├── majic/                 # Module MAJIC (propriétaires)
│   │   │   ├── dto/
│   │   │   │   └── majic-owner-query.dto.ts
│   │   │   ├── types/
│   │   │   │   └── majic-owner.type.ts
│   │   │   ├── majic.controller.ts
│   │   │   ├── majic.service.ts
│   │   │   └── siren.service.ts
│   │   │
│   │   ├── app.module.ts
│   │   └── main.ts
│   │
│   ├── .env.example               # Template configuration
│   ├── .env                       # Configuration (à créer)
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                      # Application React
│   ├── src/
│   │   ├── components/
│   │   │   ├── MapView.tsx       # Composant principal carte
│   │   │   ├── BboxLoader.tsx    # Chargeur données bbox-driven
│   │   │   ├── StatsPanel.tsx    # Panneau statistiques
│   │   │   └── ParcelPopup.tsx   # Popup informations parcelle
│   │   │
│   │   ├── config/
│   │   │   └── api.ts            # Configuration URL API
│   │   │
│   │   ├── Types.ts              # Types TypeScript partagés
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   │
│   ├── .env.example              # Template configuration
│   ├── .env                      # Configuration (à créer)
│   ├── package.json
│   └── vite.config.ts
│
├── docker-compose.yml            # Configuration PostgreSQL/PostGIS
├── .gitignore
└── README.md
```

---

## 🌐 APIs et sources de données

### 1. 🗺️ Données cadastrales - Parcellaire Express (PCI)

- **Source** : [IGN GeoServices](https://geoservices.ign.fr/parcellaire-express-pci)
- **Format** : Shapefile (converti en PostGIS)
- **Projection** : WGS84 (EPSG:4326)
- **Volume** : 999 138 parcelles pour le département 02

### 2. 🏢 API MAJIC (Opendatasoft)

- **Endpoint** : `https://public.opendatasoft.com/api/explore/v2.1/catalog/datasets/buildingref-france-majic-parcelles-millesime/records`
- **Authentification** : Aucune (API publique)
- **Usage** : Récupération des propriétaires personnes morales via l'IDU cadastral
- **Limitation** : Seules les personnes morales sont accessibles (RGPD)

### 3. 🏛️ API SIRENE (INSEE)

- **Endpoint** : `https://api.insee.fr/api-sirene/3.11/siren/{siren}`
- **Authentification** : Clé API requise (`X-INSEE-Api-Key-Integration`)
- **Usage** : Enrichissement des données entreprises (dénomination, activité, effectifs, adresse)
- **Quota** : Gratuit avec limite de débit

### 4. 🔍 API Recherche Entreprises (Fallback)

- **Endpoint** : `https://recherche-entreprises.api.gouv.fr/search?q={siren}`
- **Authentification** : Aucune
- **Usage** : Fallback automatique si l'API INSEE ne retourne pas de résultat

---

## 🛠 Développement

### Commandes utiles

**Backend :**
```bash
npm run start:dev     # Mode développement (hot reload)
npm run build         # Build production
npm run start:prod    # Démarrage production
npm run lint          # Linter ESLint
npm run test          # Tests unitaires
```

**Frontend :**
```bash
npm run dev           # Mode développement
npm run build         # Build production
npm run preview       # Prévisualisation du build
npm run lint          # Linter ESLint
```

**Base de données :**

```bash
# Se connecter à PostgreSQL
docker exec -it adapt_db psql -U adapt -d cadastre

# Compter les parcelles
SELECT COUNT(*) FROM cadastre.parcelles_02;

# Voir les index
SELECT indexname, tablename FROM pg_indexes WHERE tablename = 'parcelles_02';

# Tester une requête spatiale
SELECT idu, nom_com, contenance 
FROM cadastre.parcelles_02 
WHERE ST_Intersects(geom, ST_MakeEnvelope(3.5, 49.4, 3.7, 49.5, 4326)) 
LIMIT 10;

# Analyser les performances d'une requête
EXPLAIN ANALYZE 
SELECT * FROM cadastre.parcelles_02 
WHERE geom && ST_MakeEnvelope(3.5, 49.4, 3.7, 49.5, 4326) 
LIMIT 100;
```

### Endpoints API

```
GET /parcelles?bbox=minLon,minLat,maxLon,maxLat&limit=1500
→ Retourne les parcelles (GeoJSON FeatureCollection)

GET /parcelles/stats?bbox=minLon,minLat,maxLon,maxLat
→ Retourne les statistiques agrégées de la zone

GET /majic/owner?idu={idu}&enrich=true
→ Retourne le propriétaire + enrichissement SIRENE optionnel
```

### Architecture Backend

**Modules NestJS :**
- `DatabaseModule` : Gestion du pool de connexions PostgreSQL
- `ParcellesModule` : Logique métier des parcelles cadastrales
- `MajicModule` : Intégration MAJIC + SIRENE

**Pattern Repository :**
- Séparation claire Controller → Service → Repository
- Requêtes SQL optimisées avec PostGIS
- Cache mémoire pour réduire les appels API externes

**Optimisations :**
- ✅ Index spatial GiST sur les géométries
- ✅ Cache 24h pour MAJIC, 7j pour SIRENE
- ✅ Debounce frontend (250ms parcelles, 500ms stats)
- ✅ Limite serveur max 5000 parcelles par requête
- ✅ Requêtes PostGIS avec `&&` (bbox) + `ST_Intersects` (exact)

---

## ⚠️ Limitations

### 🔒 Données propriétaires (RGPD)

**MAJIC (Opendatasoft) :**
- ✅ Couvre uniquement les propriétaires **personnes morales** (entreprises, collectivités)
- ❌ Les propriétaires **personnes physiques** ne sont pas accessibles publiquement
- 📊 Environ **5-15%** des parcelles ont un propriétaire personne morale identifiable

**Conséquence :** Pour la majorité des parcelles, le message suivant s'affichera :

> ℹ️ **Propriétaire Personne Physique**
>
> Les données des propriétaires personnes physiques ne sont pas disponibles publiquement pour des raisons de protection de la vie privée (RGPD).

### ⚡ Performances

- **Limite frontend** : 1 500 parcelles maximum par requête (optimisation UX)
- **Limite backend** : 5 000 parcelles maximum (hard limit sécurité)
- **Cache** :
  - MAJIC : 24h (réduction appels Opendatasoft)
  - SIRENE : 7 jours (réduction appels INSEE)
- **Debounce** :
  - Parcelles : 250ms (évite spam pendant déplacements carte)
  - Stats : 500ms

### 🌐 APIs externes

**API INSEE SIRENE :**
- Requiert une clé API gratuite
- Limite de débit (pas de quota strict documenté)
- Peut retourner 404 pour SIREN invalides ou radiés
- Fallback automatique sur API Recherche Entreprises

**Opendatasoft (MAJIC) :**
- API publique sans authentification
- Données non garanties exhaustives ou à jour
- Dépend du millésime MAJIC disponible

### 📊 Données cadastrales

- Import ponctuel (pas de synchronisation automatique avec l'IGN)
- Projection WGS84 (EPSG:4326) pour compatibilité web
- Schéma de table variable selon le millésime PCI

---

## 📧 Contact

Pour toute question concernant cet exercice de recrutement :

**Email :** azizgaaya50@gmail.com

---

## 📄 Licence

Ce projet a été réalisé dans le cadre d'un exercice de recrutement technique.

---

## 🙏 Remerciements

- **IGN** pour les données cadastrales (Parcellaire Express PCI)
- **Opendatasoft** pour l'API MAJIC
- **INSEE** pour l'API SIRENE
- **Etalab** pour l'API Recherche Entreprises

---

**Développé avec ❤️ pour Adapt AI**
