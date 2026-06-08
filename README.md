# BillFlow — Small Business Invoice & Billing Portal

A full-stack web application for freelancers and small businesses to manage invoices, clients, and payments.

**Stack:** React.js 18 · PHP 8.x · MySQL 8 · Tailwind CSS · XAMPP

---

## Project Structure

```
invoice-portal/
├── backend/                        ← PHP + MySQL
│   ├── config/
│   │   ├── database.php            ← PDO singleton
│   │   └── cors.php                ← CORS headers, session, helpers
│   ├── api/
│   │   ├── auth/
│   │   │   ├── register.php        ← POST /api/auth/register
│   │   │   ├── login.php           ← POST /api/auth/login
│   │   │   └── logout.php          ← POST (logout) / GET (session check)
│   │   ├── clients/
│   │   │   └── index.php           ← GET / POST / DELETE /api/clients/
│   │   ├── invoices/
│   │   │   ├── index.php           ← GET / POST /api/invoices/
│   │   │   └── single.php          ← GET / DELETE /api/invoices/single.php?id=N
│   │   ├── payments/
│   │   │   └── index.php           ← POST /api/payments/
│   │   └── dashboard/
│   │       └── index.php           ← GET /api/dashboard/
│   └── database.sql                ← Full schema (5 tables)
│
└── frontend/                       ← React SPA
    ├── src/
    │   ├── context/AuthContext.jsx ← Global auth state (useContext)
    │   ├── components/
    │   │   ├── Layout.jsx          ← Sidebar + main wrapper
    │   │   ├── Sidebar.jsx         ← Navigation sidebar
    │   │   ├── ProtectedRoute.jsx  ← Auth guard
    │   │   └── StatusBadge.jsx     ← Coloured status pills
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── Dashboard.jsx       ← Stats cards + revenue chart
    │   │   ├── Clients.jsx         ← CRUD client list
    │   │   ├── Invoices.jsx        ← Filterable invoice table
    │   │   ├── CreateInvoice.jsx   ← Dynamic line-item form
    │   │   └── InvoiceDetail.jsx   ← Invoice view + payment recording
    │   ├── services/api.js         ← Axios calls
    │   ├── App.jsx                 ← React Router routes
    │   └── index.css               ← Tailwind + custom components
    ├── package.json
    ├── vite.config.js              ← Dev proxy → Apache
    └── tailwind.config.js
```

---

## Database Schema (5 Tables)

| Table | Purpose |
|-------|---------|
| `users` | Registered business accounts (bcrypt passwords) |
| `clients` | Each user's client address book |
| `invoices` | Invoice header — amounts, dates, status |
| `invoice_items` | Line items linked to an invoice |
| `payments` | Payment records; auto-updates invoice status |

---

## Setup Instructions

### Prerequisites
- [XAMPP](https://www.apachefriends.org/) (Apache + MySQL)
- [Node.js 20+](https://nodejs.org/) and npm
- [Git](https://git-scm.com/)

---

### Step 1 — Clone / place the project

```bash
# Place the project inside your XAMPP htdocs folder:
# Windows : C:\xampp\htdocs\invoice-portal
# macOS   : /Applications/XAMPP/htdocs/invoice-portal
# Linux   : /opt/lampp/htdocs/invoice-portal
```

---

### Step 2 — Create the database

1. Start XAMPP → Start **Apache** and **MySQL**.
2. Open **phpMyAdmin** → `http://localhost/phpmyadmin`
3. Click **Import** → choose `backend/database.sql` → click **Go**.

This creates the `invoice_portal` database with all 5 tables.

---

### Step 3 — Configure database credentials (if needed)

Open `backend/config/database.php` and update if your MySQL credentials differ from defaults:

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'invoice_portal');
define('DB_USER', 'root');    // default XAMPP
define('DB_PASS', '');        // default XAMPP (empty)
```

---

### Step 4 — Install frontend dependencies

```bash
cd invoice-portal/frontend
npm install
```

---

### Step 5 — Run the development server

```bash
npm run dev
```

Vite starts at **http://localhost:5173**

All `/api/*` requests are proxied to `http://localhost/invoice-portal/backend/api/` (Apache).

---

### Step 6 — Open the app

Visit **http://localhost:5173** → Click **Create an account** → Start invoicing!

---

## Key Features

### Authentication
- Session-based login with `bcrypt` password hashing
- Auto-login after registration
- Protected routes — unauthenticated users redirected to `/login`

### Dashboard
- Real-time stats: Total Revenue, Outstanding, Overdue, Total Clients
- Monthly revenue area chart (last 6 months)
- 5 most recent invoices

### Clients
- Add clients with name, email, phone, address
- Delete clients (blocked if they have invoices)

### Invoices
- Create invoices with unlimited dynamic line items
- Auto-calculated subtotal, tax, and grand total
- Invoice number auto-generated if left blank
- Filter invoices by status (draft / sent / partial / paid / overdue)
- Overdue status set automatically when due date passes

### Payments
- Record partial or full payments against any invoice
- Supports multiple payment methods (Cash, Bank Transfer, UPI, Card…)
- Invoice status auto-updates: `sent` → `partial` → `paid`
- Full payment history per invoice

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register.php` | Register new user |
| POST | `/api/auth/login.php` | Login |
| POST | `/api/auth/logout.php` | Logout |
| GET  | `/api/auth/logout.php` | Check session |
| GET  | `/api/clients/index.php` | List clients |
| POST | `/api/clients/index.php` | Create client |
| DELETE | `/api/clients/index.php?id=N` | Delete client |
| GET  | `/api/invoices/index.php` | List invoices |
| POST | `/api/invoices/index.php` | Create invoice |
| GET  | `/api/invoices/single.php?id=N` | Get invoice detail |
| DELETE | `/api/invoices/single.php?id=N` | Delete invoice |
| POST | `/api/payments/index.php` | Record payment |
| GET  | `/api/dashboard/index.php` | Dashboard stats |

---

## Tech Stack & Learning Outcomes

| Technology | Usage |
|------------|-------|
| **React 18** | SPA with hooks (`useState`, `useEffect`, `useContext`) |
| **React Router v6** | Client-side routing with protected routes |
| **Tailwind CSS v3** | Utility-first responsive styling |
| **Axios** | HTTP client with `withCredentials` for session cookies |
| **Recharts** | Monthly revenue area chart |
| **PHP 8.x** | RESTful backend API |
| **PDO** | Parameterized queries (SQL injection prevention) |
| **bcrypt** | Secure password hashing via `password_hash()` |
| **MySQL 8** | Normalized relational DB with FK constraints |
| **XAMPP** | Local Apache + MySQL development server |
| **Vite** | Fast dev server with proxy config |
| **Git** | Version control |

---

## Git Setup

```bash
cd invoice-portal
git init
echo "frontend/node_modules" >> .gitignore
echo "frontend/dist"         >> .gitignore
git add .
git commit -m "feat: initial full-stack invoice portal"
```

---

## Testing with Thunder Client

Import this quick test flow in VS Code's Thunder Client:

1. **POST** `http://localhost/invoice-portal/backend/api/auth/register.php`
   ```json
   { "business_name": "Test Co", "email": "test@test.com", "password": "123456" }
   ```
2. **POST** `http://localhost/invoice-portal/backend/api/auth/login.php`
   ```json
   { "email": "test@test.com", "password": "123456" }
   ```
3. **POST** `/api/clients/index.php`  → `{ "name": "Acme Corp", "email": "acme@corp.com" }`
4. **POST** `/api/invoices/index.php` → full invoice payload
5. **POST** `/api/payments/index.php` → `{ "invoice_id": 1, "amount": 5000, "payment_date": "2025-01-15" }`

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| CORS error in browser | Check `cors.php` has your Vite port in `$allowed_origins` |
| 404 on API calls | Verify XAMPP Apache is running and path matches htdocs |
| DB connection failed | Check credentials in `database.php`; ensure MySQL is running |
| `npm run dev` fails | Run `npm install` first inside `frontend/` |
| Session not persisting | Ensure `withCredentials: true` in Axios and CORS allows credentials |
