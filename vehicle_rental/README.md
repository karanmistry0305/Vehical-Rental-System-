# 🚗 DRIVE — Vehicle Rental System
## Setup Guide for XAMPP

---

## 📁 Project Structure

```
vehicle_rental/
├── index.html          ← Main frontend (SPA)
├── database.sql        ← Database setup
├── css/
│   └── style.css       ← All styles
├── js/
│   └── app.js          ← Frontend JavaScript
└── php/
    ├── config.php      ← DB connection settings
    ├── auth.php        ← Login / Register / Logout
    ├── vehicles.php    ← Vehicle CRUD API
    └── bookings.php    ← Booking management API
```

---

## ⚙️ Setup Steps

### Step 1: Install & Start XAMPP
1. Download XAMPP from https://www.apachefriends.org
2. Start **Apache** and **MySQL** from XAMPP Control Panel

### Step 2: Copy Project Files
Copy the entire `vehicle_rental` folder into:
- **Windows:** `C:\xampp\htdocs\vehicle_rental\`
- **Mac/Linux:** `/opt/lampp/htdocs/vehicle_rental/`

### Step 3: Create the Database
1. Open your browser and go to: `http://localhost/phpmyadmin`
2. Click **"New"** to create a new database (or let the SQL do it)
3. Click **"Import"** → **"Choose File"** → select `database.sql`
4. Click **"Go"** to import

### Step 4: Open the Application
Go to: **http://localhost/vehicle_rental/**

---

## 🔑 Default Credentials

| Role  | Email                    | Password  |
|-------|--------------------------|-----------|
| Admin | admin@rentalcar.com      | admin123  |

---

## ✨ Features

### Customer Features
- 🔍 Browse all vehicles with filters (type, status, search)
- 📋 View vehicle details
- 🔑 Book a vehicle with date selection
- 📅 View & cancel personal bookings
- 👤 Register & Login

### Admin Features
- 📊 Dashboard with stats (vehicles, bookings, revenue, customers)
- 🚗 Add, edit, delete vehicles
- 📋 View all bookings from all customers
- ✅ Manage booking status (Pending → Confirmed → Active → Completed)
- 💰 Mark bookings as paid

---

## 🗄️ Database Tables

| Table    | Purpose                          |
|----------|----------------------------------|
| users    | Customer & admin accounts        |
| vehicles | Fleet inventory                  |
| bookings | Rental bookings with status      |

---

## 🛠️ Customization

### Change Database Password
Edit `php/config.php`:
```php
define('DB_PASS', 'your_mysql_password');
```

### Add New Vehicle Types
Edit the `type` ENUM in `database.sql` and update the emoji map in `js/app.js`.

---

## 📱 Pages

| URL Hash     | Page              |
|--------------|-------------------|
| home         | Landing page      |
| vehicles     | Browse fleet      |
| my-bookings  | User bookings     |
| admin        | Admin panel       |
| login        | Sign in           |
| register     | Create account    |

---

Built with: **PHP 8+, MySQL, Vanilla JS, CSS3**
No frameworks required — pure standards!
