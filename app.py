from datetime import date, datetime
from functools import wraps
import hmac
import re
import secrets

from flask import (
    Flask,
    abort,
    flash,
    jsonify,
    redirect,
    render_template,
    request,
    session,
    url_for,
)
import mysql.connector
from werkzeug.security import check_password_hash, generate_password_hash

from config import Config

app = Flask(__name__)
app.config.from_object(Config)

BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"]
URGENCIES = ["Normal", "Urgent", "Critical"]
REQUEST_STATUSES = ["Open", "Matched", "Fulfilled", "Cancelled"]

COMPATIBLE_DONORS = {
    "O-": ["O-"],
    "O+": ["O+", "O-"],
    "A-": ["A-", "O-"],
    "A+": ["A+", "A-", "O+", "O-"],
    "B-": ["B-", "O-"],
    "B+": ["B+", "B-", "O+", "O-"],
    "AB-": ["AB-", "A-", "B-", "O-"],
    "AB+": ["AB+", "AB-", "A+", "A-", "B+", "B-", "O+", "O-"],
}


def get_db():
    return mysql.connector.connect(
        host=app.config["MYSQL_HOST"],
        port=app.config["MYSQL_PORT"],
        user=app.config["MYSQL_USER"],
        password=app.config["MYSQL_PASSWORD"],
        database=app.config["MYSQL_DATABASE"],
    )


def get_csrf_token():
    if "csrf_token" not in session:
        session["csrf_token"] = secrets.token_urlsafe(32)
    return session["csrf_token"]


app.jinja_env.globals["csrf_token"] = get_csrf_token


def verify_csrf():
    sent = request.form.get("csrf_token", "")
    stored = session.get("csrf_token", "")
    if not stored or not hmac.compare_digest(sent, stored):
        abort(403, description="Invalid or missing CSRF token.")


def mask_name(full_name: str) -> str:
    parts = full_name.strip().split()
    if len(parts) <= 1:
        return full_name.strip()
    return f"{parts[0]} {parts[-1][0].upper()}."


def mask_postal(postal: str) -> str:
    p = postal.strip()
    return f"{p[:3]}***" if len(p) > 3 else p


def mask_phone(phone: str) -> str:
    digits = re.sub(r"\D", "", phone)
    return f"•••• ••• {digits[-4:]}" if len(digits) >= 4 else "••••"


def is_eligible(last_donation_date) -> bool:
    if not last_donation_date:
        return True
    if isinstance(last_donation_date, str):
        try:
            last_donation_date = datetime.strptime(last_donation_date, "%Y-%m-%d").date()
        except ValueError:
            return True
    return (date.today() - last_donation_date).days >= 90


def login_required(f):
    @wraps(f)
    def wrapped(*args, **kwargs):
        if "user_id" not in session:
            flash("Please sign in to access your donor dashboard.", "error")
            return redirect(url_for("login"))
        return f(*args, **kwargs)

    return wrapped


def admin_required(f):
    @wraps(f)
    def wrapped(*args, **kwargs):
        if not session.get("is_admin"):
            flash("Administrator sign-in required.", "error")
            return redirect(url_for("admin_login"))
        return f(*args, **kwargs)

    return wrapped


@app.route("/")
def index():
    blood_group = request.args.get("blood_group", "ALL").strip()
    location = request.args.get("location", "").strip()
    available_only = request.args.get("available_only", "1") == "1"
    include_compatible = request.args.get("include_compatible", "1") == "1"

    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    clauses = ["role = 'donor'"]
    params = []

    if blood_group != "ALL" and blood_group in BLOOD_GROUPS:
        target_groups = COMPATIBLE_DONORS[blood_group] if include_compatible else [blood_group]
        placeholders = ", ".join(["%s"] * len(target_groups))
        clauses.append(f"blood_group IN ({placeholders})")
        params.extend(target_groups)

    if location:
        like_term = f"%{location}%"
        clauses.append("(LOWER(city) LIKE LOWER(%s) OR LOWER(area) LIKE LOWER(%s) OR LOWER(postal_code) LIKE LOWER(%s))")
        params.extend([like_term, like_term, like_term])

    if available_only:
        clauses.append("is_available = 1")

    query = f"""
        SELECT id, full_name, blood_group, city, area, postal_code,
               is_available, hide_contact_publicly, last_donation_date, is_verified
        FROM users
        WHERE {' AND '.join(clauses)}
        ORDER BY is_available DESC, is_verified DESC, id DESC
    """
    cursor.execute(query, tuple(params))
    rows = cursor.fetchall()

    donors = []
    for row in rows:
        donors.append(
            {
                "id": row["id"],
                "display_name": mask_name(row["full_name"]) if row["hide_contact_publicly"] else row["full_name"],
                "blood_group": row["blood_group"],
                "city": row["city"],
                "area": row["area"],
                "postal_code_masked": mask_postal(row["postal_code"]) if row["hide_contact_publicly"] else row["postal_code"],
                "is_available": bool(row["is_available"]),
                "is_verified": bool(row["is_verified"]),
                "eligible": is_eligible(row["last_donation_date"]),
                "match_type": "exact" if blood_group == "ALL" or row["blood_group"] == blood_group else "compatible",
            }
        )

    cursor.execute("SELECT COUNT(*) AS total FROM users WHERE role = 'donor'")
    total_donors = cursor.fetchone()["total"]
    cursor.execute("SELECT COUNT(*) AS avail FROM users WHERE role = 'donor' AND is_available = 1")
    available_donors = cursor.fetchone()["avail"]
    cursor.execute("SELECT COUNT(*) AS open_req FROM blood_requests WHERE status IN ('Open', 'Matched')")
    open_requests = cursor.fetchone()["open_req"]

    cursor.close()
    conn.close()

    return render_template(
        "index.html",
        donors=donors,
        blood_groups=BLOOD_GROUPS,
        selected_group=blood_group,
        location=location,
        available_only=available_only,
        include_compatible=include_compatible,
        stats={
            "total_donors": total_donors,
            "available_donors": available_donors,
            "open_requests": open_requests,
        },
    )


@app.route("/api/donors")
def api_donors():
    blood_group = request.args.get("blood_group", "ALL").strip()
    location = request.args.get("location", "").strip()
    available_only = request.args.get("available_only", "1") == "1"
    include_compatible = request.args.get("include_compatible", "1") == "1"

    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    clauses = ["role = 'donor'"]
    params = []

    if blood_group != "ALL" and blood_group in BLOOD_GROUPS:
        groups = COMPATIBLE_DONORS[blood_group] if include_compatible else [blood_group]
        placeholders = ", ".join(["%s"] * len(groups))
        clauses.append(f"blood_group IN ({placeholders})")
        params.extend(groups)

    if location:
        like_term = f"%{location}%"
        clauses.append("(LOWER(city) LIKE LOWER(%s) OR LOWER(area) LIKE LOWER(%s) OR LOWER(postal_code) LIKE LOWER(%s))")
        params.extend([like_term, like_term, like_term])

    if available_only:
        clauses.append("is_available = 1")

    cursor.execute(
        f"""
        SELECT id, full_name, blood_group, city, area, postal_code,
               is_available, hide_contact_publicly, last_donation_date, is_verified
        FROM users
        WHERE {' AND '.join(clauses)}
        ORDER BY is_available DESC, is_verified DESC, id DESC
        """,
        tuple(params),
    )
    rows = cursor.fetchall()
    cursor.close()
    conn.close()

    return jsonify(
        {
            "donors": [
                {
                    "id": r["id"],
                    "display_name": mask_name(r["full_name"]) if r["hide_contact_publicly"] else r["full_name"],
                    "blood_group": r["blood_group"],
                    "city": r["city"],
                    "area": r["area"],
                    "postal_code_masked": mask_postal(r["postal_code"]) if r["hide_contact_publicly"] else r["postal_code"],
                    "is_available": bool(r["is_available"]),
                    "is_verified": bool(r["is_verified"]),
                    "eligible": is_eligible(r["last_donation_date"]),
                }
                for r in rows
            ]
        }
    )


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        verify_csrf()
        full_name = request.form.get("full_name", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")
        phone = request.form.get("phone", "").strip()
        blood_group = request.form.get("blood_group", "")
        city = request.form.get("city", "").strip()
        area = request.form.get("area", "").strip()
        postal_code = request.form.get("postal_code", "").strip()
        last_donation_date = request.form.get("last_donation_date", "").strip() or None
        hide_contact = 1 if request.form.get("hide_contact_publicly") == "on" else 0

        try:
            age = int(request.form.get("age", "0"))
            weight_kg = int(request.form.get("weight_kg", "0"))
        except ValueError:
            flash("Age and weight must be valid numbers.", "error")
            return render_template("register.html", blood_groups=BLOOD_GROUPS)

        if len(full_name) < 2 or not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$", email):
            flash("Please provide a valid full name and email address.", "error")
            return render_template("register.html", blood_groups=BLOOD_GROUPS)
        if len(password) < 8:
            flash("Password must be at least 8 characters.", "error")
            return render_template("register.html", blood_groups=BLOOD_GROUPS)
        if len(re.sub(r"\D", "", phone)) < 8 or blood_group not in BLOOD_GROUPS:
            flash("Please enter a valid phone number and blood group.", "error")
            return render_template("register.html", blood_groups=BLOOD_GROUPS)
        if age < 18 or age > 65 or weight_kg < 50:
            flash("Voluntary donors must be aged 18–65 and weigh at least 50 kg.", "error")
            return render_template("register.html", blood_groups=BLOOD_GROUPS)
        if len(city) < 2 or len(area) < 2 or len(postal_code) < 3:
            flash("City, area, and postal code are required.", "error")
            return render_template("register.html", blood_groups=BLOOD_GROUPS)

        conn = get_db()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
        if cursor.fetchone():
            cursor.close()
            conn.close()
            flash("An account with this email already exists.", "error")
            return render_template("register.html", blood_groups=BLOOD_GROUPS)

        pw_hash = generate_password_hash(password)
        cursor.execute(
            """
            INSERT INTO users (
              full_name, email, password_hash, phone, role, blood_group,
              age, weight_kg, city, area, postal_code, is_available,
              hide_contact_publicly, last_donation_date, is_verified
            ) VALUES (%s, %s, %s, %s, 'donor', %s, %s, %s, %s, %s, %s, 1, %s, %s, 0)
            """,
            (
                full_name,
                email,
                pw_hash,
                phone,
                blood_group,
                age,
                weight_kg,
                city,
                area,
                postal_code,
                hide_contact,
                last_donation_date,
            ),
        )
        conn.commit()
        user_id = cursor.lastrowid
        cursor.close()
        conn.close()

        session["user_id"] = user_id
        session["user_name"] = full_name
        flash("Registration complete. Welcome to Blood Donor Finder!", "success")
        return redirect(url_for("dashboard"))

    return render_template("register.html", blood_groups=BLOOD_GROUPS)


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        verify_csrf()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        conn = get_db()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT id, full_name, password_hash, role FROM users WHERE email = %s", (email,))
        user = cursor.fetchone()
        cursor.close()
        conn.close()

        if not user or not check_password_hash(user["password_hash"], password):
            flash("Invalid email or password.", "error")
            return render_template("login.html")

        session["user_id"] = user["id"]
        session["user_name"] = user["full_name"]
        if user["role"] == "admin":
            session["is_admin"] = True
        flash("Signed in successfully.", "success")
        return redirect(url_for("dashboard"))

    return render_template("login.html")


@app.route("/logout")
def logout():
    session.clear()
    flash("You have been signed out.", "success")
    return redirect(url_for("index"))


@app.route("/request-blood", methods=["GET", "POST"])
def request_blood():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    if request.method == "POST":
        verify_csrf()
        patient_name = request.form.get("patient_name", "").strip()
        blood_group = request.form.get("blood_group", "")
        urgency = request.form.get("urgency", "Urgent")
        hospital_name = request.form.get("hospital_name", "").strip()
        city = request.form.get("city", "").strip()
        area = request.form.get("area", "").strip() or city
        contact_name = request.form.get("contact_name", "").strip()
        contact_phone = request.form.get("contact_phone", "").strip()
        notes = request.form.get("notes", "").strip()

        try:
            units_needed = int(request.form.get("units_needed", "1"))
        except ValueError:
            units_needed = 0

        if (
            len(patient_name) < 2
            or blood_group not in BLOOD_GROUPS
            or urgency not in URGENCIES
            or units_needed < 1
            or units_needed > 20
            or len(hospital_name) < 2
            or len(city) < 2
            or len(contact_name) < 2
            or len(re.sub(r"\D", "", contact_phone)) < 8
        ):
            flash("Please complete all required blood request fields accurately.", "error")
        else:
            cursor.execute(
                """
                INSERT INTO blood_requests (
                  requester_user_id, patient_name, blood_group, units_needed,
                  urgency, hospital_name, city, area, contact_name, contact_phone, notes, status
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'Open')
                """,
                (
                    session.get("user_id"),
                    patient_name,
                    blood_group,
                    units_needed,
                    urgency,
                    hospital_name,
                    city,
                    area,
                    contact_name,
                    contact_phone,
                    notes,
                ),
            )
            conn.commit()
            flash("Blood request posted to the emergency board.", "success")
            cursor.close()
            conn.close()
            return redirect(url_for("request_blood"))

    cursor.execute(
        """
        SELECT id, patient_name, blood_group, units_needed, urgency,
               hospital_name, city, area, contact_name, contact_phone, notes, status, created_at
        FROM blood_requests
        ORDER BY FIELD(status, 'Open', 'Matched', 'Fulfilled', 'Cancelled'),
                 FIELD(urgency, 'Critical', 'Urgent', 'Normal'),
                 id DESC
        """
    )
    requests_list = cursor.fetchall()
    for r in requests_list:
        r["contact_phone_masked"] = mask_phone(r["contact_phone"])

    cursor.close()
    conn.close()
    return render_template("request_blood.html", requests=requests_list, blood_groups=BLOOD_GROUPS)


@app.route("/relay/<int:donor_id>", methods=["POST"])
def submit_relay(donor_id: int):
    verify_csrf()
    requester_name = request.form.get("requester_name", "").strip()
    requester_phone = request.form.get("requester_phone", "").strip()
    hospital_name = request.form.get("hospital_name", "").strip()
    message = request.form.get("message", "").strip()

    if len(requester_name) < 2 or len(re.sub(r"\D", "", requester_phone)) < 8 or len(hospital_name) < 2 or len(message) < 5:
        flash("Please complete all contact request fields.", "error")
        return redirect(url_for("index"))

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO contact_relays (donor_id, requester_name, requester_phone, hospital_name, message, status)
        VALUES (%s, %s, %s, %s, %s, 'Pending')
        """,
        (donor_id, requester_name, requester_phone, hospital_name, message),
    )
    conn.commit()
    cursor.close()
    conn.close()
    flash("Contact request relayed securely. The donor will review and respond.", "success")
    return redirect(url_for("index"))


@app.route("/dashboard", methods=["GET", "POST"])
@login_required
def dashboard():
    user_id = session["user_id"]
    conn = get_db()
    cursor = conn.cursor(dictionary=True)

    if request.method == "POST":
        verify_csrf()
        city = request.form.get("city", "").strip()
        area = request.form.get("area", "").strip()
        postal_code = request.form.get("postal_code", "").strip()
        phone = request.form.get("phone", "").strip()
        last_donation_date = request.form.get("last_donation_date", "").strip() or None
        hide_contact = 1 if request.form.get("hide_contact_publicly") == "on" else 0

        cursor.execute(
            """
            UPDATE users
            SET city = %s, area = %s, postal_code = %s, phone = %s,
                last_donation_date = %s, hide_contact_publicly = %s
            WHERE id = %s
            """,
            (city, area, postal_code, phone, last_donation_date, hide_contact, user_id),
        )
        conn.commit()
        flash("Profile and privacy settings updated.", "success")

    cursor.execute("SELECT * FROM users WHERE id = %s", (user_id,))
    user = cursor.fetchone()
    cursor.execute("SELECT * FROM contact_relays WHERE donor_id = %s ORDER BY id DESC", (user_id,))
    relays = cursor.fetchall()

    cursor.close()
    conn.close()
    return render_template("dashboard.html", user=user, relays=relays, eligible=is_eligible(user["last_donation_date"]))


@app.route("/dashboard/toggle-availability", methods=["POST"])
@login_required
def toggle_availability():
    verify_csrf()
    user_id = session["user_id"]
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE users SET is_available = NOT is_available WHERE id = %s", (user_id,))
    conn.commit()
    cursor.close()
    conn.close()
    flash("Availability status updated.", "success")
    return redirect(url_for("dashboard"))


@app.route("/dashboard/relay/<int:relay_id>", methods=["POST"])
@login_required
def respond_relay(relay_id: int):
    verify_csrf()
    status = request.form.get("status", "")
    if status not in ("Accepted", "Declined"):
        abort(400)
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        "UPDATE contact_relays SET status = %s WHERE id = %s AND donor_id = %s",
        (status, relay_id, session["user_id"]),
    )
    conn.commit()
    cursor.close()
    conn.close()
    flash(f"Contact request marked {status}.", "success")
    return redirect(url_for("dashboard"))


@app.route("/admin/login", methods=["GET", "POST"])
def admin_login():
    if request.method == "POST":
        verify_csrf()
        passcode = request.form.get("passcode", "")
        configured = app.config.get("ADMIN_PASSCODE", "")
        if not configured:
            flash("Set ADMIN_PASSCODE in your .env file to enable admin login.", "error")
            return render_template("admin.html", needs_login=True)
        if hmac.compare_digest(passcode, configured):
            session["is_admin"] = True
            return redirect(url_for("admin_dashboard"))
        flash("Invalid administrator passcode.", "error")
    return render_template("admin.html", needs_login=True)


@app.route("/admin")
@admin_required
def admin_dashboard():
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM users ORDER BY id DESC")
    donors = cursor.fetchall()
    cursor.execute("SELECT * FROM blood_requests ORDER BY id DESC")
    requests_list = cursor.fetchall()
    cursor.close()
    conn.close()
    return render_template(
        "admin.html",
        needs_login=False,
        donors=donors,
        requests=requests_list,
        statuses=REQUEST_STATUSES,
    )


@app.route("/admin/donor/<int:donor_id>/verify", methods=["POST"])
@admin_required
def admin_verify_donor(donor_id: int):
    verify_csrf()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE users SET is_verified = NOT is_verified WHERE id = %s", (donor_id,))
    conn.commit()
    cursor.close()
    conn.close()
    return redirect(url_for("admin_dashboard"))


@app.route("/admin/donor/<int:donor_id>/delete", methods=["POST"])
@admin_required
def admin_delete_donor(donor_id: int):
    verify_csrf()
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM users WHERE id = %s", (donor_id,))
    conn.commit()
    cursor.close()
    conn.close()
    return redirect(url_for("admin_dashboard"))


@app.route("/admin/request/<int:req_id>/status", methods=["POST"])
@admin_required
def admin_update_request_status(req_id: int):
    verify_csrf()
    status = request.form.get("status", "")
    if status not in REQUEST_STATUSES:
        abort(400)
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("UPDATE blood_requests SET status = %s WHERE id = %s", (status, req_id))
    conn.commit()
    cursor.close()
    conn.close()
    return redirect(url_for("admin_dashboard"))


if __name__ == "__main__":
    app.run(debug=app.config.get("ENV") == "development", port=5000)
