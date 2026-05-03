# UPI SMS Auto Expense Tracker 💰
**Final Year Project** — Automatically tracks UPI transactions from SMS and shows analytics on a web dashboard.

---

## 🏗️ Architecture
```
Android App (Kotlin)  →  Node.js Backend API  →  Web Dashboard (HTML)
  Reads UPI SMS            SQLite Database         Charts & Analytics
```

---

## ⚡ Quick Start

### Step 1 — Start the Backend
```bash
cd backend
npm install
node seed.js     # Add demo data (run once)
node index.js    # Start server
```
Server runs at: **http://localhost:3000**

### Step 2 — Open the Dashboard
Open `frontend/index.html` in your browser. That's it! 🎉

### Step 3 — Run Android App
1. Open the `android/` folder in **Android Studio**
2. Click **Run** on your phone or emulator
3. Grant SMS permissions when prompted
4. Make a UPI payment → it appears in dashboard automatically!

---

## 📁 Project Structure
```
PROEJCT/
├── android/          ← Android Studio project (Kotlin + Jetpack Compose)
├── backend/          ← Node.js + Express + SQLite API
└── frontend/         ← HTML dashboard with Chart.js
```

---

## 🔑 API Key
Default: `upi-tracker-secret-key-2024`
Change it in `backend/.env` and update `ApiService.kt` + `frontend/app.js`

---

## 📱 Android → Backend Connection
- **Emulator**: Uses `10.0.2.2:3000` (maps to your PC's localhost)
- **Real Phone**: Change `BASE_URL` in `ApiService.kt` to your PC's IP
  - Find your IP: `ipconfig` → IPv4 Address (e.g. `192.168.1.5`)
  - Both phone and PC must be on **same WiFi**

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/transactions` | Add transaction (Android → Backend) |
| GET | `/api/transactions` | List all transactions |
| GET | `/api/analytics/summary` | Total spent/received/balance |
| GET | `/api/analytics/by-category` | Spending by category |
| GET | `/api/analytics/by-month` | Monthly trends |
| GET | `/api/analytics/by-day` | Daily trends (last 30 days) |
| GET | `/api/analytics/top-merchants` | Top 10 merchants |
| DELETE | `/api/transactions/:id` | Delete a transaction |
| GET | `/api/health` | Health check |

---

## 🛠️ Tech Stack
| Component | Technology |
|-----------|-----------|
| Android App | Kotlin + Jetpack Compose |
| Backend | Node.js + Express.js |
| Database | SQLite (better-sqlite3) |
| Frontend | HTML + Vanilla CSS + Chart.js |
| Auth | API Key (x-api-key header) |

---

## 📊 Dashboard Features
- ✅ Total Spent / Received / Net Balance cards
- ✅ Daily spending trend (line chart)
- ✅ Category breakdown (donut chart)
- ✅ Monthly overview (bar chart)
- ✅ Top 10 merchants (horizontal bar)
- ✅ Searchable transaction table
- ✅ Auto-refresh every 30 seconds
- ✅ Delete transactions

---

## 📱 Supported Banks
HDFC, SBI, ICICI, Axis, Kotak, Yes Bank, PNB, Union Bank, Federal Bank, IndusInd, Paytm, PhonePe, Google Pay

---

*Built with ❤️ as a Final Year Project*
