# TaskFlow — Team Task Manager

A full-stack web application for team project management with role-based access control (Admin/Member).

![Node.js](https://img.shields.io/badge/Node.js-18+-green) ![Express](https://img.shields.io/badge/Express-4.x-blue) ![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-brightgreen)

## 🚀 Features

- **Authentication** — Signup & Login with JWT tokens
- **Role-Based Access Control** — Admin and Member roles with distinct permissions
- **Project Management** — Create, update, delete projects (Admin only)
- **Team Management** — Add/remove members to projects by email
- **Task Management** — Create, assign, and track tasks with Kanban board
- **Dashboard** — Overview stats (total, in-progress, done, overdue tasks)
- **Status Tracking** — Todo → In Progress → Done workflow
- **Priority Levels** — Low, Medium, High task priorities
- **Due Dates** — Set deadlines with overdue detection
- **Responsive Design** — Works on desktop and mobile

## 🔐 Role Permissions

| Action | Admin | Member |
|--------|-------|--------|
| Create project | ✅ | ❌ |
| Update/Delete project | ✅ (owner) | ❌ |
| Add/Remove members | ✅ (owner) | ❌ |
| Create task | ✅ | ✅ |
| Update task status | ✅ | ✅ |
| Delete task | ✅ | ❌ |
| View dashboard | ✅ | ✅ |

## ⚙️ Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB (Mongoose ODM)
- **Auth**: JSON Web Tokens (JWT) + bcryptjs
- **Frontend**: Vanilla HTML, CSS, JavaScript
- **Deployment**: Railway

## 📦 Setup

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier works)

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd Role-based-Access

# Install dependencies
npm install

# Create .env file
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret

# Start development server
npm run dev
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Server port (default: 3000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for JWT signing |
| `NODE_ENV` | `development` or `production` |

## 🌐 API Endpoints

### Auth
- `POST /api/auth/signup` — Register
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Current user

### Projects
- `GET /api/projects` — List projects
- `POST /api/projects` — Create project (Admin)
- `GET /api/projects/:id` — Get project
- `PUT /api/projects/:id` — Update project (Admin/Owner)
- `DELETE /api/projects/:id` — Delete project (Admin/Owner)
- `POST /api/projects/:id/members` — Add member (Admin/Owner)
- `DELETE /api/projects/:id/members/:userId` — Remove member (Admin/Owner)

### Tasks
- `GET /api/tasks/dashboard` — Dashboard stats
- `GET /api/tasks/project/:projectId` — List project tasks
- `POST /api/tasks` — Create task
- `PUT /api/tasks/:id` — Update task
- `DELETE /api/tasks/:id` — Delete task (Admin)

## 🚀 Deployment (Railway)

1. Push code to GitHub
2. Go to [Railway](https://railway.app) and create new project
3. Deploy from GitHub repo
4. Add environment variables in Railway dashboard:
   - `MONGODB_URI` — Your MongoDB Atlas connection string
   - `JWT_SECRET` — A secure random string
   - `NODE_ENV` — `production`
5. Railway auto-detects Node.js and runs `npm start`
6. Generate a domain under Settings → Networking

## 📁 Project Structure

```
├── server/
│   ├── config/db.js          # MongoDB connection
│   ├── middleware/auth.js     # JWT authentication
│   ├── middleware/rbac.js     # Role authorization
│   ├── models/               # Mongoose schemas
│   ├── controllers/          # Business logic
│   ├── routes/               # API routes
│   └── server.js             # Entry point
├── client/
│   ├── index.html            # Auth page
│   ├── dashboard.html        # Dashboard
│   ├── project.html          # Project detail
│   ├── css/styles.css        # Design system
│   └── js/                   # Frontend logic
├── package.json
├── Procfile
└── README.md
```

## 📄 License

ISC
