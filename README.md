# Restaurant QR — Backend API

**Stack:** Node.js · Express · TypeScript · MySQL (XAMPP/MariaDB) · Socket.io · JWT

---

## Run it (3 commands)

```bash
cd backend

npm run migrate   # create DB + tables
npm run seed      # insert sample data
npm run dev       # start server on :3001
```

That's it. The server will be at `http://localhost:3001`

---

## Prerequisites already satisfied on this machine

| Tool | Status |
|------|--------|
| Node.js 22 | ✓ installed |
| MySQL/MariaDB (XAMPP) | ✓ running on :3306 |
| npm | ✓ installed |

---

## Login credentials (after seed)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@restaurant.com | admin1234 |
| Server | alice@restaurant.com | staff1234 |
| Kitchen | bob@restaurant.com | staff1234 |

---

## API Reference

### Public (no auth)
```
GET  /api/health
GET  /api/menu                          Full menu (categories + items)
GET  /api/menu/tables/verify/:token     Verify QR code → table info
POST /api/orders                        Place an order
GET  /api/orders/:id                    Track order status
```

### Staff (JWT required)
```
GET   /api/staff/orders                 Active orders (real-time via socket)
GET   /api/staff/orders/history         Order history
PATCH /api/staff/orders/:id/status      Update order status
```

### Admin (JWT required, role=admin)
```
POST /api/auth/login                    Login
GET  /api/auth/me                       Current user

GET/POST       /api/admin/categories
PUT/DELETE     /api/admin/categories/:id

GET/POST       /api/admin/items
PUT/DELETE     /api/admin/items/:id
PATCH          /api/admin/items/:id/toggle

GET/POST       /api/admin/tables
POST           /api/admin/tables/:id/qr   Regenerate QR code
DELETE         /api/admin/tables/:id

GET            /api/admin/orders
GET            /api/admin/orders/:id

GET/POST       /api/admin/staff
PATCH          /api/admin/staff/:id/toggle

GET            /api/admin/analytics
```

---

## WebSocket (Socket.io)

```js
// Staff — send JWT in handshake
const socket = io('http://localhost:3001', { auth: { token: '<jwt>' } });
socket.on('new_order',     (order)         => { /* show in board */ });
socket.on('order_updated', ({ id, status }) => { /* update card  */ });

// Customer — track a specific order
const socket = io('http://localhost:3001');
socket.emit('track_order', orderId);
socket.on('status_changed', ({ status }) => { /* update UI */ });
```

---

## Order status flow

```
pending → confirmed → preparing → ready → served
any state → cancelled
```

---

## Project structure

```
src/
├── config/      env.ts · db.ts
├── controllers/ auth · menu · orders · staff · admin
├── middleware/  auth (JWT) · error handler
├── routes/      Express routers
├── services/    auth · menu · orders · qr (business logic)
├── socket/      Socket.io init + emit helpers
├── types/       Shared TypeScript interfaces
└── app.ts       Entry point
migrations/
├── 001_init.sql MySQL schema
└── run.ts       Migration runner
seeds/
└── seed.ts      Sample data (users + menu + tables)
```
