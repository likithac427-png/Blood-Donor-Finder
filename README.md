# Blood Donor Finder (Python Flask + MySQL)

A responsive web application connecting voluntary blood donors with patients and hospitals in need, built using **Python Flask, MySQL, HTML5, CSS3, and JavaScript**.

## Features

- **Donor Registration & Authentication:** Validated voluntary donor signup with password hashing.
- **Location & Compatibility Search:** Search donors by blood group, city, area, postal code and availability.
- **Donor Privacy Protection:** Protects donor contact details during public searches.
- **Blood Request Board:** Submit and view hospital blood requests based on urgency.
- **Donor Portal:** Donors can manage their availability, location and donation details.
- **Admin Dashboard:** Admin can verify donor profiles and manage blood requests.

## Technologies Used

- Python
- Flask
- MySQL
- HTML5
- CSS3
- JavaScript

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

## Run Locally (Windows)

### 1. Prerequisites

- Python 3.10 or above
- MySQL Server 8.0 or above

### 2. Create the Database

```bash
mysql -u root -p < schema.sql
```

### 3. Configure Environment Variables

Create a `.env` file using `.env.example` as a reference.

Add your MySQL credentials, SECRET_KEY and ADMIN_PASSCODE.

Do not upload your actual `.env` file to GitHub.

### 4. Create a Virtual Environment

```powershell
python -m venv venv
```

### 5. Activate the Virtual Environment

```powershell
.\venv\Scripts\Activate.ps1
```

### 6. Install Dependencies

```powershell
pip install -r requirements.txt
```

### 7. Run the Application

```powershell
python app.py
```

Open the following address in your browser:

`http://127.0.0.1:5000`

**Note:** The application must be running locally to access this address. Public deployment is not currently configured.

## GitHub Repository

[Blood Donor Finder – GitHub](https://github.com/likithac427-png/Blood-Donor-Finder)

## Project Development

Developed using Google AI Studio.

**AI Development Tool:** [Google AI Studio](https://aistudio.google.com/)

