# Agenda Culturel — Programmation & Communauté

Application web statique minimaliste conçue pour centraliser et diffuser une programmation culturelle hebdomadaire sans surcharger les canaux de messagerie (WhatsApp).

Hébergée gratuitement sur **GitHub Pages**, la plateforme sépare l'interface publique de la saisie des événements : l'équipe culturelle ajoute les annonces via un formulaire simple (Google Forms / Tally), et un script synchronise automatiquement le fichier de données `eventos.json` avec le dépôt.

---

## Fonctionnalités principales

* **4 rubriques culturelles (« À l'affiche cette semaine ») :**
  1. **Concerts, spectacles, expos, conférences**
  2. **Stages & ateliers** *(danse, cirque, théâtre, musique...)*
  3. **Jeux de société**
  4. **Foires et marché d'art**
* **Calendrier général unifié à 4 couleurs :** Visualisation mensuelle interactive avec code couleur par agenda, filtres rapides et fiche détaillée au clic sur chaque jour.
* **Intégration Google Agenda sans serveur :** Génération dynamique de liens d'ajout direct au calendrier personnel des visiteurs (titre, date, horaires, lieu et lien de réservation pré-remplis).
* **Espaces communautaires liés :** Accès direct aux groupes annexes (*Orga covoiturage*, *Blabla zone*, *Canal Annonces*) sans polluer le fil de programmation.
* **Archivage automatique (« T'as perdu cet événement ») :**
  * Les événements dont la date est passée basculent automatiquement dans la section **Archives**.
  * Au-delà de **30 jours**, les visuels des événements archivés sont automatiquement masqués afin d'alléger l'affichage.

---

## Architecture du projet

```text
agenda-culturel/
├── index.html      # Structure sémantique, navigation et tiroir Mentions légales / Confidentialité
├── style.css       # Design éditorial minimaliste et variables de couleurs des 4 agendas
├── app.js          # Logique de rendu, filtrage par date, calendrier, liens Google Agenda et archives
├── eventos.json    # Base de données JSON alimentée manuellement ou via Google Apps Script
├── img/            # Visuels locaux et image par défaut (default-culture.jpg)
└── README.md       # Documentation du projet
