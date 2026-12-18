-- Blood Donor Finder — MySQL 8+ Database Schema
CREATE DATABASE IF NOT EXISTS blood_donor_finder
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE blood_donor_finder;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  role ENUM('donor', 'requester', 'admin') NOT NULL DEFAULT 'donor',
  blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
  age TINYINT UNSIGNED NOT NULL,
  weight_kg SMALLINT UNSIGNED NOT NULL,
  city VARCHAR(80) NOT NULL,
  area VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  is_available TINYINT(1) NOT NULL DEFAULT 1,
  hide_contact_publicly TINYINT(1) NOT NULL DEFAULT 1,
  last_donation_date DATE NULL,
  is_verified TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_donor_search (role, blood_group, is_available, city)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS blood_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  requester_user_id INT NULL,
  patient_name VARCHAR(100) NOT NULL,
  blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
  units_needed TINYINT UNSIGNED NOT NULL DEFAULT 1,
  urgency ENUM('Normal', 'Urgent', 'Critical') NOT NULL DEFAULT 'Urgent',
  hospital_name VARCHAR(150) NOT NULL,
  city VARCHAR(80) NOT NULL,
  area VARCHAR(100) NOT NULL,
  contact_name VARCHAR(100) NOT NULL,
  contact_phone VARCHAR(30) NOT NULL,
  notes TEXT NULL,
  status ENUM('Open', 'Matched', 'Fulfilled', 'Cancelled') NOT NULL DEFAULT 'Open',
  matched_donor_id INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_req_user FOREIGN KEY (requester_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_req_donor FOREIGN KEY (matched_donor_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_request_lookup (status, blood_group, city)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS contact_relays (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donor_id INT NOT NULL,
  blood_request_id INT NULL,
  requester_name VARCHAR(100) NOT NULL,
  requester_phone VARCHAR(30) NOT NULL,
  hospital_name VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  status ENUM('Pending', 'Accepted', 'Declined') NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_relay_donor FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_relay_request FOREIGN KEY (blood_request_id) REFERENCES blood_requests(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Sample Voluntary Donors (for local testing; password hashes should be created via /register)
INSERT IGNORE INTO users (
  full_name, email, password_hash, phone, role, blood_group,
  age, weight_kg, city, area, postal_code, is_available,
  hide_contact_publicly, last_donation_date, is_verified
) VALUES
('Ananya Rao', 'ananya.rao@example.org', 'SEEDED_PROFILE', '+91 98450 22190', 'donor', 'O-', 27, 58, 'Bengaluru', 'Indiranagar', '560038', 1, 1, '2026-06-15', 1),
('Rohan Mehta', 'rohan.mehta@example.org', 'SEEDED_PROFILE', '+91 98201 44512', 'donor', 'A+', 31, 72, 'Mumbai', 'Bandra West', '400050', 1, 1, '2026-07-02', 1),
('Priya Nair', 'priya.nair@example.org', 'SEEDED_PROFILE', '+91 98401 77310', 'donor', 'B+', 25, 56, 'Chennai', 'Adyar', '600020', 1, 1, NULL, 1),
('Karthik Verma', 'karthik.verma@example.org', 'SEEDED_PROFILE', '+91 98110 88234', 'donor', 'AB-', 34, 76, 'Delhi', 'Hauz Khas', '110016', 1, 1, '2026-05-10', 1);

INSERT INTO blood_requests (
  patient_name, blood_group, units_needed, urgency, hospital_name,
  city, area, contact_name, contact_phone, notes, status
) VALUES
('Raghavendra K.', 'O-', 2, 'Critical', 'Manipal Hospital', 'Bengaluru', 'HAL Old Airport Rd', 'Dr. Kavita Rao', '+91 98450 90112', 'Emergency surgery support within 6 hours.', 'Open'),
('Nandini Patel', 'A+', 1, 'Urgent', 'Lilavati Hospital', 'Mumbai', 'Bandra West', 'Suresh Patel', '+91 98201 33094', 'Post-operative hemoglobin support.', 'Open');
