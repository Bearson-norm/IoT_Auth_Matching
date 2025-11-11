-- IoT Authentication Matching System - PostgreSQL Database Schema
-- Database schema untuk PostgreSQL

-- Create database (run this separately)
-- CREATE DATABASE iot_auth_matching;

-- Connect to database
\c iot_auth_matching;

-- Create users
CREATE USER iot_app_user WITH PASSWORD 'secure_password_here';
CREATE USER iot_report_user WITH PASSWORD 'report_password_here';
CREATE USER iot_admin WITH PASSWORD 'admin_password_here';

-- Grant permissions
GRANT CONNECT ON DATABASE iot_auth_matching TO iot_app_user;
GRANT CONNECT ON DATABASE iot_auth_matching TO iot_report_user;
GRANT CONNECT ON DATABASE iot_auth_matching TO iot_admin;

-- Create tables
CREATE TABLE IF NOT EXISTS master_vendor (
    id SERIAL PRIMARY KEY,
    roll VARCHAR(50) NOT NULL,
    authenticity_code INTEGER NOT NULL,
    marketing_code VARCHAR(50),
    tanggal_kirim DATE,
    nama_vendor VARCHAR(100),
    roll_start_code INTEGER,
    roll_end_code INTEGER,
    total_codes_in_roll INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS warehouse_rm (
    id SERIAL PRIMARY KEY,
    transfer_id VARCHAR(50) NOT NULL,
    authenticity_code INTEGER NOT NULL,
    transfer_date DATE,
    roll VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS line_produksi (
    id SERIAL PRIMARY KEY,
    manufacture_id VARCHAR(50) NOT NULL,
    SKU_barcode VARCHAR(50) NOT NULL,
    first_authenticity_code INTEGER,
    last_authenticity_code INTEGER,
    roll VARCHAR(50),
    expected_quantity INTEGER,
    total_expected_quantity INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS scanner_kamera (
    id SERIAL PRIMARY KEY,
    manufacture_id VARCHAR(50) NOT NULL,
    authenticity_first_scanned INTEGER,
    authenticity_last_scanned INTEGER,
    first_scanned_at TIMESTAMP,
    last_scanned_at TIMESTAMP,
    roll VARCHAR(50),
    scanned_quantity INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sku_roll_mapping (
    id SERIAL PRIMARY KEY,
    SKU_barcode VARCHAR(50) NOT NULL,
    roll VARCHAR(50) NOT NULL,
    roll_sequence INTEGER NOT NULL,
    first_authenticity_code INTEGER,
    last_authenticity_code INTEGER,
    expected_quantity INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(SKU_barcode, roll, roll_sequence)
);

CREATE TABLE IF NOT EXISTS loss_tracking (
    id SERIAL PRIMARY KEY,
    manufacture_id VARCHAR(50) NOT NULL,
    roll VARCHAR(50),
    expected_quantity INTEGER,
    scanned_quantity INTEGER,
    loss_quantity INTEGER,
    loss_percentage DECIMAL(5,2),
    loss_reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_master_vendor_roll ON master_vendor(roll);
CREATE INDEX IF NOT EXISTS idx_master_vendor_authenticity ON master_vendor(authenticity_code);
CREATE INDEX IF NOT EXISTS idx_warehouse_rm_transfer_id ON warehouse_rm(transfer_id);
CREATE INDEX IF NOT EXISTS idx_warehouse_rm_authenticity ON warehouse_rm(authenticity_code);
CREATE INDEX IF NOT EXISTS idx_line_produksi_manufacture_id ON line_produksi(manufacture_id);
CREATE INDEX IF NOT EXISTS idx_line_produksi_sku ON line_produksi(SKU_barcode);
CREATE INDEX IF NOT EXISTS idx_scanner_kamera_manufacture_id ON scanner_kamera(manufacture_id);
CREATE INDEX IF NOT EXISTS idx_sku_roll_mapping_sku ON sku_roll_mapping(SKU_barcode);
CREATE INDEX IF NOT EXISTS idx_sku_roll_mapping_roll ON sku_roll_mapping(roll);
CREATE INDEX IF NOT EXISTS idx_loss_tracking_manufacture_id ON loss_tracking(manufacture_id);
CREATE INDEX IF NOT EXISTS idx_loss_tracking_roll ON loss_tracking(roll);

-- Grant table permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO iot_app_user;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO iot_report_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO iot_admin;

-- Grant sequence permissions
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO iot_app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO iot_report_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO iot_admin;

-- Create view for complete authenticity flow
CREATE OR REPLACE VIEW v_complete_authenticity_flow AS
SELECT 
    lp.manufacture_id,
    lp.SKU_barcode,
    lp.roll,
    lp.first_authenticity_code,
    lp.last_authenticity_code,
    lp.expected_quantity,
    sk.authenticity_first_scanned,
    sk.authenticity_last_scanned,
    sk.scanned_quantity,
    sk.first_scanned_at,
    sk.last_scanned_at,
    lt.loss_quantity,
    lt.loss_percentage,
    lt.loss_reason,
    CASE 
        WHEN lp.expected_quantity IS NOT NULL AND sk.scanned_quantity IS NOT NULL 
        THEN ROUND(((lp.expected_quantity - sk.scanned_quantity)::DECIMAL / lp.expected_quantity * 100), 2)
        ELSE NULL 
    END AS calculated_loss_percentage
FROM line_produksi lp
LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
LEFT JOIN loss_tracking lt ON lp.manufacture_id = lt.manufacture_id AND lp.roll = lt.roll;

-- Grant view permissions
GRANT SELECT ON v_complete_authenticity_flow TO iot_app_user;
GRANT SELECT ON v_complete_authenticity_flow TO iot_report_user;
GRANT ALL PRIVILEGES ON v_complete_authenticity_flow TO iot_admin;

-- Create audit trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_master_vendor_updated_at BEFORE UPDATE ON master_vendor FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_warehouse_rm_updated_at BEFORE UPDATE ON warehouse_rm FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_line_produksi_updated_at BEFORE UPDATE ON line_produksi FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_scanner_kamera_updated_at BEFORE UPDATE ON scanner_kamera FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sku_roll_mapping_updated_at BEFORE UPDATE ON sku_roll_mapping FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_loss_tracking_updated_at BEFORE UPDATE ON loss_tracking FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data
INSERT INTO master_vendor (roll, authenticity_code, marketing_code, tanggal_kirim, nama_vendor, roll_start_code, roll_end_code, total_codes_in_roll) VALUES
('ROLL001', 1, 'MC001', '2024-01-15', 'Vendor A', 1, 10000, 10000),
('ROLL001', 2, 'MC001', '2024-01-15', 'Vendor A', 1, 10000, 10000),
('ROLL001', 3, 'MC001', '2024-01-15', 'Vendor A', 1, 10000, 10000),
('ROLL002', 1, 'MC002', '2024-01-16', 'Vendor B', 1, 557, 557),
('ROLL002', 2, 'MC002', '2024-01-16', 'Vendor B', 1, 557, 557);

INSERT INTO warehouse_rm (transfer_id, authenticity_code, transfer_date, roll) VALUES
('TR001', 1, '2024-01-16', 'ROLL001'),
('TR001', 2, '2024-01-16', 'ROLL001'),
('TR001', 3, '2024-01-16', 'ROLL001'),
('TR002', 1, '2024-01-17', 'ROLL002'),
('TR002', 2, '2024-01-17', 'ROLL002');

INSERT INTO sku_roll_mapping (SKU_barcode, roll, roll_sequence, first_authenticity_code, last_authenticity_code, expected_quantity) VALUES
('SKU-001', 'ROLL001', 1, 1, 10000, 10000),
('SKU-001', 'ROLL002', 2, 1, 557, 557);

INSERT INTO line_produksi (manufacture_id, SKU_barcode, first_authenticity_code, last_authenticity_code, roll, expected_quantity, total_expected_quantity) VALUES
('MFG001', 'SKU-001', 1, 10000, 'ROLL001', 10000, 10557),
('MFG002', 'SKU-001', 1, 557, 'ROLL002', 557, 10557);

INSERT INTO scanner_kamera (manufacture_id, authenticity_first_scanned, authenticity_last_scanned, first_scanned_at, last_scanned_at, roll, scanned_quantity) VALUES
('MFG001', 1, 9950, '2024-01-17 08:00:00', '2024-01-17 16:30:00', 'ROLL001', 9950),
('MFG002', 1, 550, '2024-01-17 08:00:00', '2024-01-17 16:30:00', 'ROLL002', 550);

INSERT INTO loss_tracking (manufacture_id, roll, expected_quantity, scanned_quantity, loss_quantity, loss_percentage, loss_reason) VALUES
('MFG001', 'ROLL001', 10000, 9950, 50, 0.50, 'Production waste'),
('MFG002', 'ROLL002', 557, 550, 7, 1.26, 'Quality control rejection');

-- Create comments
COMMENT ON TABLE master_vendor IS 'Master data vendor dengan roll authenticity codes';
COMMENT ON TABLE warehouse_rm IS 'Data transfer dari warehouse RM';
COMMENT ON TABLE line_produksi IS 'Data produksi di line produksi';
COMMENT ON TABLE scanner_kamera IS 'Data scanning dari kamera scanner';
COMMENT ON TABLE sku_roll_mapping IS 'Mapping SKU dengan multiple rolls';
COMMENT ON TABLE loss_tracking IS 'Tracking loss produksi per roll';

COMMENT ON VIEW v_complete_authenticity_flow IS 'View lengkap untuk tracking authenticity flow dengan loss analysis';
