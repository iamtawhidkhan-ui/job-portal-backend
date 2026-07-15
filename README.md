# CareerPath — Backend API

The backend REST API for **CareerPath**, a full-stack MERN job portal connecting job seekers with verified employers. Built as a final assignment project.

**Author:** Tawhidul Islam

## Project Overview

CareerPath's backend handles authentication, job postings, applications (including custom employer-defined requirements and file uploads), company profiles with computed badges, saved jobs, and user-submitted testimonials. It's built with strict role separation (`employer` / `jobseeker`), JWT authentication, and ownership-checked access control throughout.

## Technologies Used

- **Node.js** & **Express** — REST API framework
- **MongoDB** with **Mongoose** — database and ODM
- **JWT (jsonwebtoken)** — authentication
- **bcryptjs** — password hashing
- **Multer** — file uploads (CVs, profile photos, company cover images)
- **Helmet** — security headers
- **express-rate-limit** — brute-force / abuse protection
- **CORS** — cross-origin request handling

## Installation Guide

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd job-portal-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables** — copy `.env.example` to `.env` and fill in real values:
   ```bash
   cp .env.example .env
   ```
   ```env
   PORT=5000
   NODE_ENV=development
   MONGO_URI=your_mongodb_atlas_connection_string
   JWT_SECRET=a_long_random_string
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   ```
   Generate a strong `JWT_SECRET` with:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. **Run the server**
   ```bash
   npm run dev    # development, with auto-restart
   npm start      # production
   ```

   The API runs at `http://localhost:5000` by default. Confirm it's working at `http://localhost:5000/api/health`.

## API Overview

| Base Route | Purpose |
|---|---|
| `/api/auth` | Register, login |
| `/api/users` | Profile view/update, profile photo |
| `/api/jobs` | Job CRUD, search/filter, duplicate |
| `/api/applications` | Apply, withdraw, status management, bulk actions |
| `/api/saved-jobs` | Bookmark jobs |
| `/api/companies` | Company profiles and computed badges |
| `/api/testimonials` | User-submitted testimonials |

## Live Demo

- **API:** https://job-portal-backend-poyk.onrender.com
- **Frontend:** https://job-portal-frontend-nine-beta.vercel.app
