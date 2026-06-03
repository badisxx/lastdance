# Origo Backend — Guide complet

## Stack technique
- **Runtime** : Node.js v22+ (natif, ZÉRO dépendance npm)
- **Base de données** : SQLite intégré (`node:sqlite`, expérimental Node.js)
- **Auth** : Token HMAC-SHA256 maison (léger, sans lib JWT)
- **Serveur** : `node:http` natif

---

## Lancer le backend

```bash
node server.js
# → http://localhost:3000
```

Pour le rechargement auto en développement :
```bash
node --watch server.js
```

---

## Structure des fichiers

```
origo-backend/
├── server.js          ← Serveur HTTP principal
├── db/
│   └── database.js    ← SQLite + schéma + seed clubs
├── lib/
│   ├── utils.js       ← hash, token, parseBody, json()
│   └── router.js      ← routeur léger maison
├── routes/
│   ├── auth.js        ← POST /api/auth/register | login
│   ├── users.js       ← GET/PUT /api/users/me
│   ├── clubs.js       ← CRUD clubs + join/leave/members
│   ├── messages.js    ← inbox, send, markRead
│   └── events.js      ← liste + créer événements
└── public/
    ├── origo-api.js   ← Client JS à inclure dans les pages
    └── (tes pages HTML ici)
```

---

## API Endpoints

| Méthode | Route | Auth | Description |
|---------|-------|------|-------------|
| POST | /api/auth/register | ✗ | Créer un compte |
| POST | /api/auth/login | ✗ | Se connecter |
| GET | /api/users/me | ✓ | Mon profil |
| PUT | /api/users/me | ✓ | Modifier profil |
| GET | /api/clubs | ✗ | Liste clubs (filtre: ?q=&wilaya=) |
| GET | /api/clubs/:id | ✗ | Détail club |
| POST | /api/clubs | ✓ | Créer un club |
| POST | /api/clubs/:id/join | ✓ | Rejoindre |
| DELETE | /api/clubs/:id/leave | ✓ | Quitter |
| GET | /api/clubs/:id/members | ✗ | Membres du club |
| GET | /api/messages | ✓ | Boîte de réception |
| GET | /api/messages/unread-count | ✓ | Nb messages non lus |
| POST | /api/messages | ✓ | Envoyer un message |
| PUT | /api/messages/:id/read | ✓ | Marquer comme lu |
| GET | /api/events | ✗ | Événements (filtre: ?club_id=) |
| POST | /api/events | ✓ | Créer un événement |

---

## Intégration dans tes pages HTML

### 1. Copier tes pages HTML dans /public/

```bash
cp login-page.html public/
cp clubs.html public/
# etc.
```

### 2. Connecter le login (login-page.html)

Ajoute dans le `<script>` existant :

```js
import { Auth } from '/origo-api.js';

// Remplacer le submit du formulaire :
document.querySelector('form').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const user = await Auth.login(
      document.getElementById('email').value,
      document.getElementById('password').value
    );
    // Rediriger selon le rôle
    if (user.role === 'club') window.location.href = '/login-club-entreprice.html';
    else window.location.href = '/recherche-club.html';
  } catch(err) {
    alert(err.message);
  }
});
```

### 3. Connecter la page clubs (clubs.html)

```js
import { Clubs, requireAuth } from '/origo-api.js';
requireAuth();

// Remplacer le JS statique :
Clubs.list().then(clubs => {
  const container = document.getElementById('club-list');
  clubs.forEach(club => {
    container.innerHTML += `
      <div class="club-row">
        <div class="club-icon">🏢</div>
        <div class="club-info">
          <div class="club-name">${club.nom}</div>
          <div class="club-def">${club.description}</div>
        </div>
        <div class="club-addr">📍 ${club.wilaya}</div>
        <button onclick="joinClub(${club.id})">Rejoindre</button>
      </div>`;
  });
});
```

### 4. Badge messages non lus (topbar)

```js
import { Messages } from '/origo-api.js';

Messages.unreadCount().then(({ count }) => {
  document.querySelector('.chat-header span').textContent =
    `💬 Mes Messages (${count})`;
});
```

### 5. Profil utilisateur (profile.html)

```js
import { User, requireAuth } from '/origo-api.js';
requireAuth();

User.me().then(u => {
  document.querySelector('h1').textContent = u.nom;
  // etc.
});
```

---

## Déploiement simple (VPS)

```bash
# Installer Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | bash
apt install nodejs

# Lancer
cd origo-backend
node server.js &

# Ou avec PM2 (process manager)
npm install -g pm2
pm2 start server.js --name origo
pm2 save
```

---

## Notes sécurité

- Le mot de passe est hashé avec SHA-256 + sel aléatoire (pas bcrypt pour éviter les dépendances)
- Les tokens expirent si tu modifies `JWT_SECRET` dans l'environnement
- Pour production, ajoute `PORT=443` et un certificat SSL (nginx en proxy)
