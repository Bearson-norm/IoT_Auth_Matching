-- IoT Authentication Matching System - PostgreSQL Stored Procedures
-- Stored procedures untuk production dashboard

-- Connect to database
\c iot_auth_matching;

-- Function to start production
CREATE OR REPLACE FUNCTION sp_start_production(
    p_manufacture_id VARCHAR(50),
    p_sku_barcode VARCHAR(50),
    p_roll_number VARCHAR(50),
    p_first_authenticity_code INTEGER
)
RETURNS JSON AS $$
DECLARE
    result JSON;
    roll_exists BOOLEAN;
    sku_exists BOOLEAN;
BEGIN
    -- Check if roll exists in master_vendor
    SELECT EXISTS(SELECT 1 FROM master_vendor WHERE roll = p_roll_number) INTO roll_exists;
    
    -- Check if SKU exists in sku_roll_mapping
    SELECT EXISTS(SELECT 1 FROM sku_roll_mapping WHERE SKU_barcode = p_sku_barcode AND roll = p_roll_number) INTO sku_exists;
    
    IF NOT roll_exists THEN
        result := json_build_object(
            'success', false,
            'message', 'Roll number not found in master vendor',
            'error_code', 'ROLL_NOT_FOUND'
        );
        RETURN result;
    END IF;
    
    IF NOT sku_exists THEN
        result := json_build_object(
            'success', false,
            'message', 'SKU not found in roll mapping',
            'error_code', 'SKU_NOT_FOUND'
        );
        RETURN result;
    END IF;
    
    -- Insert production record
    INSERT INTO line_produksi (manufacture_id, SKU_barcode, first_authenticity_code, roll, expected_quantity)
    SELECT 
        p_manufacture_id,
        p_sku_barcode,
        p_first_authenticity_code,
        p_roll_number,
        expected_quantity
    FROM sku_roll_mapping 
    WHERE SKU_barcode = p_sku_barcode AND roll = p_roll_number;
    
    result := json_build_object(
        'success', true,
        'message', 'Production started successfully',
        'manufacture_id', p_manufacture_id,
        'sku_barcode', p_sku_barcode,
        'roll_number', p_roll_number,
        'first_authenticity_code', p_first_authenticity_code
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to end production
CREATE OR REPLACE FUNCTION sp_end_production(
    p_manufacture_id VARCHAR(50),
    p_roll_number VARCHAR(50),
    p_last_authenticity_code INTEGER
)
RETURNS JSON AS $$
DECLARE
    result JSON;
    production_exists BOOLEAN;
    expected_qty INTEGER;
    scanned_qty INTEGER;
    loss_qty INTEGER;
    loss_percentage DECIMAL(5,2);
BEGIN
    -- Check if production exists
    SELECT EXISTS(SELECT 1 FROM line_produksi WHERE manufacture_id = p_manufacture_id AND roll = p_roll_number) INTO production_exists;
    
    IF NOT production_exists THEN
        result := json_build_object(
            'success', false,
            'message', 'Production record not found',
            'error_code', 'PRODUCTION_NOT_FOUND'
        );
        RETURN result;
    END IF;
    
    -- Update production record
    UPDATE line_produksi 
    SET last_authenticity_code = p_last_authenticity_code,
        updated_at = CURRENT_TIMESTAMP
    WHERE manufacture_id = p_manufacture_id AND roll = p_roll_number;
    
    -- Insert scanner record
    INSERT INTO scanner_kamera (manufacture_id, authenticity_last_scanned, last_scanned_at, roll, scanned_quantity)
    SELECT 
        p_manufacture_id,
        p_last_authenticity_code,
        CURRENT_TIMESTAMP,
        p_roll_number,
        (p_last_authenticity_code - first_authenticity_code + 1)
    FROM line_produksi 
    WHERE manufacture_id = p_manufacture_id AND roll = p_roll_number;
    
    -- Calculate loss
    SELECT 
        lp.expected_quantity,
        sk.scanned_quantity,
        (lp.expected_quantity - sk.scanned_quantity),
        ROUND(((lp.expected_quantity - sk.scanned_quantity)::DECIMAL / lp.expected_quantity * 100), 2)
    INTO expected_qty, scanned_qty, loss_qty, loss_percentage
    FROM line_produksi lp
    JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
    WHERE lp.manufacture_id = p_manufacture_id AND lp.roll = p_roll_number;
    
    -- Insert loss tracking
    INSERT INTO loss_tracking (manufacture_id, roll, expected_quantity, scanned_quantity, loss_quantity, loss_percentage, loss_reason)
    VALUES (p_manufacture_id, p_roll_number, expected_qty, scanned_qty, loss_qty, loss_percentage, 'Production completed');
    
    result := json_build_object(
        'success', true,
        'message', 'Production ended successfully',
        'manufacture_id', p_manufacture_id,
        'roll_number', p_roll_number,
        'last_authenticity_code', p_last_authenticity_code,
        'expected_quantity', expected_qty,
        'scanned_quantity', scanned_qty,
        'loss_quantity', loss_qty,
        'loss_percentage', loss_percentage
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to get production status
CREATE OR REPLACE FUNCTION sp_get_production_status(p_manufacture_id VARCHAR(50))
RETURNS JSON AS $$
DECLARE
    result JSON;
    production_record RECORD;
BEGIN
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
        CASE 
            WHEN sk.last_scanned_at IS NOT NULL THEN 'COMPLETED'
            WHEN sk.first_scanned_at IS NOT NULL THEN 'IN_PROGRESS'
            ELSE 'STARTED'
        END as status
    INTO production_record
    FROM line_produksi lp
    LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
    WHERE lp.manufacture_id = p_manufacture_id
    ORDER BY lp.created_at DESC
    LIMIT 1;
    
    IF production_record IS NULL THEN
        result := json_build_object(
            'success', false,
            'message', 'Production record not found',
            'error_code', 'PRODUCTION_NOT_FOUND'
        );
    ELSE
        result := json_build_object(
            'success', true,
            'data', json_build_object(
                'manufacture_id', production_record.manufacture_id,
                'sku_barcode', production_record.SKU_barcode,
                'roll', production_record.roll,
                'first_authenticity_code', production_record.first_authenticity_code,
                'last_authenticity_code', production_record.last_authenticity_code,
                'expected_quantity', production_record.expected_quantity,
                'authenticity_first_scanned', production_record.authenticity_first_scanned,
                'authenticity_last_scanned', production_record.authenticity_last_scanned,
                'scanned_quantity', production_record.scanned_quantity,
                'first_scanned_at', production_record.first_scanned_at,
                'last_scanned_at', production_record.last_scanned_at,
                'status', production_record.status
            )
        );
    END IF;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to validate authenticity code
CREATE OR REPLACE FUNCTION sp_validate_authenticity_code(
    p_authenticity_code INTEGER,
    p_roll_number VARCHAR(50)
)
RETURNS JSON AS $$
DECLARE
    result JSON;
    code_exists BOOLEAN;
    roll_start INTEGER;
    roll_end INTEGER;
BEGIN
    -- Get roll range
    SELECT roll_start_code, roll_end_code
    INTO roll_start, roll_end
    FROM master_vendor 
    WHERE roll = p_roll_number 
    LIMIT 1;
    
    IF roll_start IS NULL OR roll_end IS NULL THEN
        result := json_build_object(
            'success', false,
            'message', 'Roll number not found',
            'error_code', 'ROLL_NOT_FOUND'
        );
        RETURN result;
    END IF;
    
    -- Check if code is in range
    IF p_authenticity_code < roll_start OR p_authenticity_code > roll_end THEN
        result := json_build_object(
            'success', false,
            'message', 'Authenticity code out of range',
            'error_code', 'CODE_OUT_OF_RANGE',
            'roll_start', roll_start,
            'roll_end', roll_end
        );
        RETURN result;
    END IF;
    
    -- Check if code exists in master vendor
    SELECT EXISTS(SELECT 1 FROM master_vendor WHERE roll = p_roll_number AND authenticity_code = p_authenticity_code) INTO code_exists;
    
    IF NOT code_exists THEN
        result := json_build_object(
            'success', false,
            'message', 'Authenticity code not found in master vendor',
            'error_code', 'CODE_NOT_FOUND'
        );
        RETURN result;
    END IF;
    
    result := json_build_object(
        'success', true,
        'message', 'Authenticity code is valid',
        'authenticity_code', p_authenticity_code,
        'roll_number', p_roll_number,
        'roll_start', roll_start,
        'roll_end', roll_end
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to validate production data
CREATE OR REPLACE FUNCTION sp_validate_production_data(
    p_manufacture_id VARCHAR(50),
    p_sku_barcode VARCHAR(50),
    p_roll_number VARCHAR(50)
)
RETURNS JSON AS $$
DECLARE
    result JSON;
    validation_errors TEXT[] := '{}';
    roll_exists BOOLEAN;
    sku_exists BOOLEAN;
    production_exists BOOLEAN;
BEGIN
    -- Check if roll exists
    SELECT EXISTS(SELECT 1 FROM master_vendor WHERE roll = p_roll_number) INTO roll_exists;
    IF NOT roll_exists THEN
        validation_errors := array_append(validation_errors, 'Roll number not found in master vendor');
    END IF;
    
    -- Check if SKU exists
    SELECT EXISTS(SELECT 1 FROM sku_roll_mapping WHERE SKU_barcode = p_sku_barcode AND roll = p_roll_number) INTO sku_exists;
    IF NOT sku_exists THEN
        validation_errors := array_append(validation_errors, 'SKU not found in roll mapping');
    END IF;
    
    -- Check if production already exists
    SELECT EXISTS(SELECT 1 FROM line_produksi WHERE manufacture_id = p_manufacture_id) INTO production_exists;
    IF production_exists THEN
        validation_errors := array_append(validation_errors, 'Production with this manufacture ID already exists');
    END IF;
    
    IF array_length(validation_errors, 1) > 0 THEN
        result := json_build_object(
            'success', false,
            'message', 'Validation failed',
            'errors', validation_errors
        );
    ELSE
        result := json_build_object(
            'success', true,
            'message', 'Validation passed'
        );
    END IF;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to get production summary
CREATE OR REPLACE FUNCTION sp_get_production_summary(p_manufacture_id VARCHAR(50))
RETURNS JSON AS $$
DECLARE
    result JSON;
    summary_record RECORD;
BEGIN
    SELECT 
        lp.manufacture_id,
        lp.SKU_barcode,
        lp.roll,
        lp.expected_quantity,
        sk.scanned_quantity,
        lt.loss_quantity,
        lt.loss_percentage,
        lp.created_at as production_started_at,
        sk.last_scanned_at as production_completed_at,
        EXTRACT(EPOCH FROM (sk.last_scanned_at - lp.created_at))/3600 as production_duration_hours
    INTO summary_record
    FROM line_produksi lp
    LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
    LEFT JOIN loss_tracking lt ON lp.manufacture_id = lt.manufacture_id AND lp.roll = lt.roll
    WHERE lp.manufacture_id = p_manufacture_id;
    
    IF summary_record IS NULL THEN
        result := json_build_object(
            'success', false,
            'message', 'Production summary not found',
            'error_code', 'SUMMARY_NOT_FOUND'
        );
    ELSE
        result := json_build_object(
            'success', true,
            'data', json_build_object(
                'manufacture_id', summary_record.manufacture_id,
                'sku_barcode', summary_record.SKU_barcode,
                'roll', summary_record.roll,
                'expected_quantity', summary_record.expected_quantity,
                'scanned_quantity', summary_record.scanned_quantity,
                'loss_quantity', summary_record.loss_quantity,
                'loss_percentage', summary_record.loss_percentage,
                'production_started_at', summary_record.production_started_at,
                'production_completed_at', summary_record.production_completed_at,
                'production_duration_hours', summary_record.production_duration_hours
            )
        );
    END IF;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to get roll usage statistics
CREATE OR REPLACE FUNCTION sp_get_roll_usage_statistics(p_roll_number VARCHAR(50))
RETURNS JSON AS $$
DECLARE
    result JSON;
    stats_record RECORD;
BEGIN
    SELECT 
        p_roll_number as roll,
        COUNT(DISTINCT lp.manufacture_id) as total_productions,
        SUM(lp.expected_quantity) as total_expected,
        SUM(sk.scanned_quantity) as total_scanned,
        SUM(lt.loss_quantity) as total_loss,
        AVG(lt.loss_percentage) as avg_loss_percentage,
        MIN(lp.created_at) as first_usage,
        MAX(lp.created_at) as last_usage
    INTO stats_record
    FROM line_produksi lp
    LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
    LEFT JOIN loss_tracking lt ON lp.manufacture_id = lt.manufacture_id AND lp.roll = lt.roll
    WHERE lp.roll = p_roll_number;
    
    result := json_build_object(
        'success', true,
        'data', json_build_object(
            'roll', stats_record.roll,
            'total_productions', stats_record.total_productions,
            'total_expected', stats_record.total_expected,
            'total_scanned', stats_record.total_scanned,
            'total_loss', stats_record.total_loss,
            'avg_loss_percentage', stats_record.avg_loss_percentage,
            'first_usage', stats_record.first_usage,
            'last_usage', stats_record.last_usage
        )
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to get SKU performance
CREATE OR REPLACE FUNCTION sp_get_sku_performance(p_sku_barcode VARCHAR(50))
RETURNS JSON AS $$
DECLARE
    result JSON;
    performance_record RECORD;
BEGIN
    SELECT 
        p_sku_barcode as sku_barcode,
        COUNT(DISTINCT lp.manufacture_id) as total_productions,
        COUNT(DISTINCT lp.roll) as total_rolls_used,
        SUM(lp.expected_quantity) as total_expected,
        SUM(sk.scanned_quantity) as total_scanned,
        SUM(lt.loss_quantity) as total_loss,
        AVG(lt.loss_percentage) as avg_loss_percentage,
        MIN(lp.created_at) as first_production,
        MAX(lp.created_at) as last_production
    INTO performance_record
    FROM line_produksi lp
    LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
    LEFT JOIN loss_tracking lt ON lp.manufacture_id = lt.manufacture_id AND lp.roll = lt.roll
    WHERE lp.SKU_barcode = p_sku_barcode;
    
    result := json_build_object(
        'success', true,
        'data', json_build_object(
            'sku_barcode', performance_record.sku_barcode,
            'total_productions', performance_record.total_productions,
            'total_rolls_used', performance_record.total_rolls_used,
            'total_expected', performance_record.total_expected,
            'total_scanned', performance_record.total_scanned,
            'total_loss', performance_record.total_loss,
            'avg_loss_percentage', performance_record.avg_loss_percentage,
            'first_production', performance_record.first_production,
            'last_production', performance_record.last_production
        )
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to get vendor performance
CREATE OR REPLACE FUNCTION sp_get_vendor_performance(p_vendor_name VARCHAR(100))
RETURNS JSON AS $$
DECLARE
    result JSON;
    vendor_record RECORD;
BEGIN
    SELECT 
        p_vendor_name as vendor_name,
        COUNT(DISTINCT mv.roll) as total_rolls,
        SUM(mv.total_codes_in_roll) as total_codes_provided,
        COUNT(DISTINCT lp.manufacture_id) as total_productions,
        SUM(lp.expected_quantity) as total_expected,
        SUM(sk.scanned_quantity) as total_scanned,
        SUM(lt.loss_quantity) as total_loss,
        AVG(lt.loss_percentage) as avg_loss_percentage
    INTO vendor_record
    FROM master_vendor mv
    LEFT JOIN line_produksi lp ON mv.roll = lp.roll
    LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
    LEFT JOIN loss_tracking lt ON lp.manufacture_id = lt.manufacture_id AND lp.roll = lt.roll
    WHERE mv.nama_vendor = p_vendor_name;
    
    result := json_build_object(
        'success', true,
        'data', json_build_object(
            'vendor_name', vendor_record.vendor_name,
            'total_rolls', vendor_record.total_rolls,
            'total_codes_provided', vendor_record.total_codes_provided,
            'total_productions', vendor_record.total_productions,
            'total_expected', vendor_record.total_expected,
            'total_scanned', vendor_record.scanned_quantity,
            'total_loss', vendor_record.total_loss,
            'avg_loss_percentage', vendor_record.avg_loss_percentage
        )
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to get daily production report
CREATE OR REPLACE FUNCTION sp_get_daily_production_report(p_date DATE)
RETURNS JSON AS $$
DECLARE
    result JSON;
    report_data JSON;
BEGIN
    SELECT json_agg(
        json_build_object(
            'manufacture_id', lp.manufacture_id,
            'sku_barcode', lp.SKU_barcode,
            'roll', lp.roll,
            'expected_quantity', lp.expected_quantity,
            'scanned_quantity', sk.scanned_quantity,
            'loss_quantity', lt.loss_quantity,
            'loss_percentage', lt.loss_percentage,
            'production_started_at', lp.created_at,
            'production_completed_at', sk.last_scanned_at
        )
    ) INTO report_data
    FROM line_produksi lp
    LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
    LEFT JOIN loss_tracking lt ON lp.manufacture_id = lt.manufacture_id AND lp.roll = lt.roll
    WHERE DATE(lp.created_at) = p_date;
    
    result := json_build_object(
        'success', true,
        'date', p_date,
        'data', COALESCE(report_data, '[]'::json)
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to get completed productions for changeover
CREATE OR REPLACE FUNCTION sp_get_completed_productions(p_limit INTEGER DEFAULT 50)
RETURNS JSON AS $$
DECLARE
    result JSON;
    productions JSON;
BEGIN
    SELECT json_agg(
        json_build_object(
            'manufacture_id', lp.manufacture_id,
            'sku_barcode', lp.SKU_barcode,
            'first_authenticity_code', lp.first_authenticity_code,
            'last_authenticity_code', lp.last_authenticity_code,
            'roll', lp.roll,
            'expected_quantity', lp.expected_quantity,
            'scanned_quantity', sk.scanned_quantity,
            'total_rolls_used', (
                SELECT COUNT(DISTINCT roll) 
                FROM line_produksi 
                WHERE manufacture_id = lp.manufacture_id
            ),
            'completed_at', sk.last_scanned_at
        )
    ) INTO productions
    FROM line_produksi lp
    INNER JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
    WHERE sk.last_scanned_at IS NOT NULL
    ORDER BY sk.last_scanned_at DESC
    LIMIT p_limit;
    
    result := json_build_object(
        'success', true,
        'data', COALESCE(productions, '[]'::json)
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to get last authenticity code for changeover
CREATE OR REPLACE FUNCTION sp_get_last_authenticity_for_changeover(p_manufacture_id VARCHAR(50))
RETURNS JSON AS $$
DECLARE
    result JSON;
    last_auth_record RECORD;
    all_rolls TEXT[];
BEGIN
    -- Get the last authenticity code and roll from the most recent completed production
    SELECT 
        lp.manufacture_id,
        lp.SKU_barcode,
        lp.roll,
        lp.last_authenticity_code,
        sk.authenticity_last_scanned,
        sk.last_scanned_at
    INTO last_auth_record
    FROM line_produksi lp
    INNER JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
    WHERE lp.manufacture_id = p_manufacture_id
      AND sk.last_scanned_at IS NOT NULL
    ORDER BY sk.last_scanned_at DESC
    LIMIT 1;
    
    IF last_auth_record IS NULL THEN
        result := json_build_object(
            'success', false,
            'message', 'No completed production found for this manufacture_id',
            'error_code', 'PRODUCTION_NOT_FOUND'
        );
        RETURN result;
    END IF;
    
    -- Get all rolls used for this manufacture_id
    SELECT ARRAY_AGG(DISTINCT roll::TEXT ORDER BY roll::TEXT) INTO all_rolls
    FROM line_produksi
    WHERE manufacture_id = p_manufacture_id;
    
    result := json_build_object(
        'success', true,
        'data', json_build_object(
            'manufacture_id', last_auth_record.manufacture_id,
            'sku_barcode', last_auth_record.SKU_barcode,
            'last_roll', last_auth_record.roll,
            'last_authenticity_code', COALESCE(last_auth_record.authenticity_last_scanned, last_auth_record.last_authenticity_code),
            'all_rolls_used', all_rolls,
            'total_rolls', array_length(all_rolls, 1),
            'completed_at', last_auth_record.last_scanned_at
        )
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to perform changeover
CREATE OR REPLACE FUNCTION sp_changeover_production(
    p_previous_manufacture_id VARCHAR(50),
    p_new_manufacture_id VARCHAR(50),
    p_new_sku_barcode VARCHAR(50),
    p_roll_number VARCHAR(50),
    p_first_authenticity_code INTEGER,
    p_production_leader VARCHAR(100) DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
    result JSON;
    previous_info RECORD;
    roll_exists BOOLEAN;
    sku_exists BOOLEAN;
    new_production_id INTEGER;
BEGIN
    -- Validate that previous manufacture_id exists and is completed
    SELECT 
        lp.manufacture_id,
        lp.SKU_barcode,
        lp.roll,
        COALESCE(sk.authenticity_last_scanned, lp.last_authenticity_code) as last_auth
    INTO previous_info
    FROM line_produksi lp
    LEFT JOIN scanner_kamera sk ON lp.manufacture_id = sk.manufacture_id AND lp.roll = sk.roll
    WHERE lp.manufacture_id = p_previous_manufacture_id
    ORDER BY sk.last_scanned_at DESC NULLS LAST, lp.created_at DESC
    LIMIT 1;
    
    IF previous_info IS NULL THEN
        result := json_build_object(
            'success', false,
            'message', 'Previous manufacture_id not found',
            'error_code', 'PREVIOUS_MANUFACTURE_ID_NOT_FOUND'
        );
        RETURN result;
    END IF;
    
    -- Validate that new manufacture_id doesn't exist
    IF EXISTS(SELECT 1 FROM line_produksi WHERE manufacture_id = p_new_manufacture_id) THEN
        result := json_build_object(
            'success', false,
            'message', 'New manufacture_id already exists',
            'error_code', 'MANUFACTURE_ID_EXISTS'
        );
        RETURN result;
    END IF;
    
    -- Check if roll exists in master_vendor
    SELECT EXISTS(SELECT 1 FROM master_vendor WHERE roll = p_roll_number) INTO roll_exists;
    
    IF NOT roll_exists THEN
        result := json_build_object(
            'success', false,
            'message', 'Roll number not found in master vendor',
            'error_code', 'ROLL_NOT_FOUND'
        );
        RETURN result;
    END IF;
    
    -- Check if SKU exists in sku_roll_mapping
    SELECT EXISTS(SELECT 1 FROM sku_roll_mapping WHERE SKU_barcode = p_new_sku_barcode AND roll = p_roll_number) INTO sku_exists;
    
    IF NOT sku_exists THEN
        result := json_build_object(
            'success', false,
            'message', 'SKU not found in roll mapping',
            'error_code', 'SKU_NOT_FOUND'
        );
        RETURN result;
    END IF;
    
    -- Create new production record
    INSERT INTO line_produksi (
        manufacture_id, 
        SKU_barcode, 
        first_authenticity_code, 
        roll, 
        expected_quantity
    )
    SELECT 
        p_new_manufacture_id,
        p_new_sku_barcode,
        p_first_authenticity_code,
        p_roll_number,
        expected_quantity
    FROM sku_roll_mapping 
    WHERE SKU_barcode = p_new_sku_barcode AND roll = p_roll_number
    RETURNING id INTO new_production_id;
    
    result := json_build_object(
        'success', true,
        'message', 'Changeover completed successfully. New production started.',
        'data', json_build_object(
            'previous_production', json_build_object(
                'manufacture_id', previous_info.manufacture_id,
                'sku_barcode', previous_info.SKU_barcode,
                'last_roll', previous_info.roll,
                'last_authenticity_code', previous_info.last_auth
            ),
            'new_production', json_build_object(
                'id', new_production_id,
                'manufacture_id', p_new_manufacture_id,
                'sku_barcode', p_new_sku_barcode,
                'roll', p_roll_number,
                'first_authenticity_code', p_first_authenticity_code
            )
        )
    );
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Grant function permissions
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO iot_app_user;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO iot_report_user;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO iot_admin;
