# Blood Donor Finder (Python Flask + MySQL)

A responsive web application connecting voluntary blood donors with patients and hospitals in need, built with **Python Flask**, **MySQL**, **HTML5**, **CSS3**, and **JavaScript**.

## Features

- **Donor Registration & Authentication**: Validated voluntary donor signup (age 18–65, minimum weight 50 kg, blood group selection, city/area/postal code) with `werkzeug.security` password hashing.
- **Location & Compatibility Search**: Filter donors by blood group (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`), ABO/Rh compatibility, city/area/postal code, and current availability.
- **Donor Privacy Protection**: Public search masks last names, postal codes, and hides phone numbers and emails. Patients reach out through a privacy-safe contact relay stored in MySQL.
- **Blood Request Board**: Submit urgent hospital blood requests sorted by urgency (`Critical`, `Urgent`, `Normal`) with masked coordinator contact details.
- **Donor Portal**: Donors can toggle their availability status (`Available` / `Unavailable`), update location or last donation date, and accept/decline incoming contact requests.
- **Admin Dashboard**: Protected console for verifying donor profiles, monitoring records, and updating blood request statuses.

## Project Folder Structure

```text
blood-donor-finder/
├── app.py
├── config.py
├── schema.sql
├── requirements.txt
├── .env.example
├── .gitignore
├── README.md
├── static/
│   ├── css/
│   │   └── style.css
│   └── js/
│       └── app.js
└── templates/
    ├── base.html
    ├── index.html
    ├── register.html
    ├── login.html
    ├── request_blood.html
    ├── dashboard.html
    └── admin.html
```

## Run Locally

### 1. Prerequisites
- Python 3.10+
- MySQL Server 8.0+
- Git

### 2. Create Database & Schema
```bash
mysql -u root -p < schema.sql
```

### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with your MySQL credentials, SECRET_KEY, and ADMIN_PASSCODE
```

### 4. Install Dependencies & Run Flask
```bash
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```
Open `http://127.0.0.1:5000` in your browser.

## Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: Blood Donor Finder (Flask + MySQL)"
git branch -M main
git remote add origin https://github.com/<your-username>/blood-donor-finder.git
git push -u origin main
```
