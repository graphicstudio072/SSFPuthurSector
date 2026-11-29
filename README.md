# SSF Puthoor Sector — Organizational Portal (MERN Stack)

A production-ready full-stack web application portal for **SSF Puthoor Sector**, built with **MongoDB, Express.js, React.js (Vite), Node.js**, **Tailwind CSS**, and **JWT Role-Based Access Control (RBAC)**.

## Project Structure

```text
puthursectorportal/
├── client/                  # React.js (Vite) + Tailwind CSS frontend
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── api/axios.js
│       ├── components/
│       │   ├── PortalLayout.jsx
│       │   └── ProtectedRoute.jsx
│       ├── context/AuthContext.jsx
│       ├── pages/
│       │   ├── LoginPage.jsx
│       │   ├── sector/
│       │   │   ├── AttendanceMarkingPage.jsx
│       │   │   ├── CandidatesPage.jsx
│       │   │   ├── ReportsPage.jsx
│       │   │   ├── SectorDashboardPage.jsx
│       │   │   └── UnitManagementPage.jsx
│       │   └── unit/
│       │       └── UnitDashboardPage.jsx
│       └── utils/csvExport.js
├── server/                  # Node.js + Express.js + Mongoose REST API
│   ├── .env.example
│   └── src/
│       ├── config/db.js
│       ├── middleware/auth.js
│       ├── models/
│       │   ├── Attendance.js
│       │   ├── Candidate.js
│       │   ├── Unit.js
│       │   └── User.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── sectorRoutes.js
│       │   └── unitRoutes.js
│       ├── utils/dateUtils.js
│       ├── index.js
│       └── seed.js
└── README.md
```

## Prerequisites

- **Node.js** v18+ (tested on Node v24)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas connection string

## Step-by-Step Setup Instructions

### 1. Configure Environment Variables

Copy the example environment files in both `/server` and `/client`:

```bash
# In server/
cp server/.env.example server/.env

# In client/
cp client/.env.example client/.env
```

Update `server/.env` with your `MONGO_URI` and a strong `JWT_SECRET` for production.

### 2. Install Dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 3. Seed the Database

Populate initial demo data (1 Sector Admin, 3 Units, 3 Unit Admins, sample candidates, and attendance records):

```bash
cd server
npm run seed
```

### 4. Run the Application

Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd server
npm run dev
```

**Terminal 2 — Frontend Client (`http://localhost:5173`):**
```bash
cd client
npm run dev
```

## Demo Credentials

| Role | Username | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Sector Admin** | `sectoradmin` | `Sector@123` | Full CRUD, analytics, attendance marking, CSV/print reports |
| **Unit A Admin** | `unita_admin` | `UnitA@123` | Strictly Read-Only (`GET`) for Unit A - Puthoor Town |
| **Unit B Admin** | `unitb_admin` | `UnitB@123` | Strictly Read-Only (`GET`) for Unit B - Kottakkunnu |
| **Unit C Admin** | `unitc_admin` | `UnitC@123` | Strictly Read-Only (`GET`) for Unit C - Edakkara |

## Security & RBAC Highlights

- Passwords are hashed with `bcryptjs` via Mongoose pre-save hooks.
- Stateless JWT authentication (`verifyToken`) validates sessions and loads authoritative role/unit metadata from MongoDB.
- `blockUnitAdminMutations` and `isUnitAdmin` enforce strictly **GET-only** access for `unit_admin` accounts; any `POST`, `PUT`, `PATCH`, or `DELETE` request from a Unit Admin returns `403 Forbidden`.
- `isSectorAdmin` restricts all unit creation, credential management, candidate registration, and attendance marking endpoints exclusively to `sector_admin`.
