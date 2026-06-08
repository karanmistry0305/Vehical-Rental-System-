-- Vehicle Rental System Database
-- Import this file in phpMyAdmin

CREATE DATABASE IF NOT EXISTS vehicle_rental;
USE vehicle_rental;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    phone VARCHAR(20) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'customer') DEFAULT 'customer',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Vehicles table
CREATE TABLE IF NOT EXISTS vehicles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type ENUM('car', 'bike', 'truck', 'suv', 'van') NOT NULL,
    brand VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    year INT NOT NULL,
    price_per_day DECIMAL(10,2) NOT NULL,
    fuel_type ENUM('petrol', 'diesel', 'electric', 'hybrid') DEFAULT 'petrol',
    seats INT DEFAULT 5,
    transmission ENUM('manual', 'automatic') DEFAULT 'manual',
    status ENUM('available', 'rented', 'maintenance') DEFAULT 'available',
    image_url VARCHAR(255) DEFAULT '',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle_id INT NOT NULL,
    pickup_date DATE NOT NULL,
    return_date DATE NOT NULL,
    total_days INT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    pickup_location VARCHAR(200) NOT NULL,
    status ENUM('pending', 'confirmed', 'active', 'completed', 'cancelled') DEFAULT 'pending',
    payment_status ENUM('unpaid', 'paid', 'refunded') DEFAULT 'unpaid',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

-- Insert admin user (password: admin123)

INSERT INTO users (full_name, email, phone, password, role)
VALUES (
    'Admin User',
    'admin@rentalcar.com',
    '9876543210',
    '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
    'admin'
);

-- Insert sample vehicles
INSERT INTO vehicles (name, type, brand, model, year, price_per_day, fuel_type, seats, transmission, status, description) VALUES
('Swift Dzire', 'car', 'Maruti', 'Dzire', 2022, 1200.00, 'petrol', 5, 'manual', 'available', 'Comfortable sedan perfect for city and highway drives.'),
('Innova Crysta', 'suv', 'Toyota', 'Innova Crysta', 2023, 2500.00, 'diesel', 7, 'manual', 'available', 'Spacious MPV ideal for family trips and long journeys.'),
('Royal Enfield', 'bike', 'Royal Enfield', 'Classic 350', 2023, 800.00, 'petrol', 2, 'manual', 'available', 'Iconic cruiser bike for solo adventures.'),
('Creta SUV', 'suv', 'Hyundai', 'Creta', 2023, 2200.00, 'petrol', 5, 'automatic', 'available', 'Feature-loaded SUV with premium comfort.'),
('Tata Ace', 'truck', 'Tata', 'Ace', 2021, 1800.00, 'diesel', 2, 'manual', 'available', 'Mini truck for small goods transportation.'),
('Honda City', 'car', 'Honda', 'City', 2022, 1500.00, 'petrol', 5, 'automatic', 'available', 'Premium sedan with automatic transmission.'),
('Tempo Traveller', 'van', 'Force', 'Traveller', 2022, 3500.00, 'diesel', 12, 'manual', 'available', 'Perfect for group tours and outings.'),
('Activa 6G', 'bike', 'Honda', 'Activa 6G', 2023, 400.00, 'petrol', 2, 'automatic', 'available', 'Most trusted scooter for daily commutes.');
