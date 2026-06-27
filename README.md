<<<<<<< HEAD
# Modern QR Code Attendance System

A modern, secure, and fully responsive QR Code Attendance System designed for educational institutions. This platform permits lecturers to create courses and generate dynamic, secure QR codes. Students can log in on their mobile or desktop devices and use their camera to scan the QR code to mark attendance in real-time. A Super Admin dashboard allows complete control over user roles, registrations, and system configurations.

---

## 🚀 Key Features

*   **Super Admin Portal**:
    *   Unified system overview and usage metrics.
    *   Full CRUD user management (Lecturer and Student registration, account updates, password resets, account deletion).
*   **Lecturer Portal**:
    *   Course management (module registration).
    *   Start/stop attendance sessions dynamically.
    *   Real-time scanning feedback: displays student check-ins as they happen!
    *   Excel-compatible CSV register exports.
*   **Student Portal**:
    *   In-browser HTML5 camera QR code scanner.
    *   Manual token submission backup (resilient against camera permission blocks).
    *   Personalized attendance history log.
*   **High-End Design**:
    *   Glassmorphic panels, animated colorful backdrops, dark-mode visual elements.
    *   Smooth transitions and micro-animations.

---

## 🛠️ Technology Stack

*   **Frontend**: HTML5, Vanilla CSS3 (Custom properties, grid, flexbox, backdrop filters), JavaScript (ES6+, Fetch API).
*   **Backend**: Node.js, Express.js.
*   **Database**: MySQL.
*   **Libraries**:
    *   `mysql2`: Async connection pool driver.
    *   `bcryptjs`: Secure pure-JS password hashing.
    *   `express-session`: State management for users.
    *   `qrcode`: Backend image generation.
    *   `html5-qrcode` (CDN): Client-side camera QR parser.

---

## 📦 Project Directory Structure

```text
/
├── public/                  # Static Web Assets (Frontend)
│   ├── css/
│   │   ├── style.css        # Global CSS variables, dashboard & utility styles
│   │   └── auth.css         # Authentic login design
│   ├── js/
│   │   ├── auth.js          # Authentication handler
│   │   ├── admin.js         # Super Admin controller
│   │   ├── lecturer.js      # Lecturer dashboard actions (QR generation, CSV)
│   │   └── student.js       # Student scanner and history log
│   ├── index.html           # Landing / Login Screen
│   ├── admin.html           # Super Admin Dashboard
│   ├── lecturer.html        # Lecturer Dashboard
│   └── student.html         # Student Dashboard
├── src/                     # Backend Source Code
│   ├── config/
│   │   └── db.js            # MySQL connection pool
│   ├── controllers/
│   │   ├── authController.js     # Auth routines
│   │   ├── adminController.js    # Admin user management APIs
│   │   ├── lecturerController.js # Course creation and QR generators
│   │   └── studentController.js  # QR scanning & history trackers
│   ├── middleware/
│   │   └── authMiddleware.js     # Route protection & role verification
│   └── server.js            # Express server configuration
├── .env                     # Local configuration credentials (ignored by git)
├── init-db.js               # Database schema generator and table seeder
├── package.json             # NPM dependencies & scripts
├── schema.sql               # Database layout structure
└── README.md                # Documentation
```

---

## ⚙️ Installation and Setup

### 1. Prerequisites
*   [Node.js](https://nodejs.org) (v18 or higher recommended)
*   [MySQL Server](https://dev.mysql.com/downloads/installer/) (e.g. via XAMPP, WampServer, or direct installation)

### 2. Clone and Install Dependencies
Navigate to the root project directory and run:
```bash
npm install
```

### 3. Setup Environment Variables
Verify or update the configuration details inside the `.env` file at the root directory:
```env
PORT=3000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=qrcode_attendance
SESSION_SECRET=super_secret_qrcode_attendance_key_123!
```
*Note: By default, `DB_PASSWORD` is blank (common for default local XAMPP/WAMP setups).*

### 4. Initialize the MySQL Database
Ensure your MySQL service is running, then execute the database seeder script. This script creates the database, configures the tables, and seeds default accounts:
```bash
node init-db.js
```

---

## 🏃 Running the Application

Start the web server:
```bash
npm start
```

Or run with **Nodemon** for development (autoreloads on code changes):
```bash
npm run dev
```

The system will start and be available at: **[http://localhost:3000](http://localhost:3000)**

---

## 🔑 Seeding / Demo Accounts

The database seeder script registers the following default credentials to allow immediate testing:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `` | `admin123` |
| **Lecturer** | `lecturer@attendance.com` | `lecturer123` |
| **Student** | `student@attendance.com` | `student123` |

---

## 🧪 Testing Workflow

1.  **Open two different browsers or windows** (one in Incognito/Private mode).
2.  In Window 1, log in as a **Lecturer** (`lecturer@attendance.com` / `lecturer123`).
    *   Create a course module (e.g., *CSC 401 - Advanced Software Engineering*).
    *   Click **Generate QR Attendance** to spawn a dynamic code on-screen.
3.  In Window 2, log in as a **Student** (`student@attendance.com` / `student123`).
    *   Under **Scan QR Code**, activate the camera scanner.
    *   *Alternative*: Copy the backup verification token displayed below the lecturer's QR code and paste it into the **Backup Token Entry** input. Click submit.
4.  Notice that in Window 1 (Lecturer's screen), the student's name appears **live** in the scanned student list!
5.  In Window 2 (Student's screen), the attendance logs update immediately to show the registered attendance.
6.  The Lecturer can close the window, open past registers in **Attendance History**, and export sheets as CSVs.
7.  Log in as **Super Admin** (`admin@attendance.com` / `admin123`) to view stats and manage users.
=======
# qr-code-attendance
this an  online attendance platform to track the attendance of student
>>>>>>> 5725ca557e8c7290fb9f48100c45878599580a13
