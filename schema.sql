-- Database Schema for Car Mod Shop Employee Management System

CREATE DATABASE IF NOT EXISTS car_mod_shop;
USE car_mod_shop;

-- Users Table
CREATE TABLE IF NOT EXISTS Users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('employee', 'admin', 'supervisor') NOT NULL,
    profile_info TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Jobs Table
CREATE TABLE IF NOT EXISTS Jobs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    car_model VARCHAR(255) NOT NULL,
    modification_type VARCHAR(255) NOT NULL,
    status ENUM('assigned', 'pending', 'completed') DEFAULT 'assigned',
    assigned_to INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assigned_to) REFERENCES Users(id) ON DELETE SET NULL
);

-- Daily Logs Table
CREATE TABLE IF NOT EXISTS DailyLogs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    job_id INT,
    user_id INT,
    hours_worked DECIMAL(5,2) NOT NULL,
    date DATE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (job_id) REFERENCES Jobs(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Performance Table
CREATE TABLE IF NOT EXISTS Performance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT,
    supervisor_id INT,
    rating INT CHECK (rating BETWEEN 1 AND 5),
    remarks TEXT,
    admin_approval BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES Users(id) ON DELETE CASCADE,
    FOREIGN KEY (supervisor_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Payments Table
CREATE TABLE IF NOT EXISTS Payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    employee_id INT,
    amount DECIMAL(10,2) NOT NULL,
    method ENUM('bank', 'cash') NOT NULL,
    status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
    date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES Users(id) ON DELETE CASCADE
);

-- Seed Data (Default Admin)
-- Password for admin: admin123 (hashed value will be set via backend or manually for now)
INSERT INTO Users (name, email, password, role) VALUES ('Admin User', 'admin@carmod.com', '$2b$10$vI8qO7wK6N1QZ8M8X.yXe.Qz2XfG4K3n/P5l6H7H8H9H0H1H2H3H4', 'admin');
