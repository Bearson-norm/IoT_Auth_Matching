<?php
// IoT Authentication Matching System - PostgreSQL API
// RESTful API untuk production dashboard dengan PostgreSQL

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Database configuration
$host = 'localhost';
$port = '5432';
$dbname = 'iot_auth_matching';
$username = 'iot_app_user';
$password = 'secure_password_here';

try {
    $pdo = new PDO("pgsql:host=$host;port=$port;dbname=$dbname", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed: ' . $e->getMessage()]);
    exit();
}

// Get request method and path
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$path = str_replace('/api/production_api.php', '', $path);

// Route handling
switch ($method) {
    case 'POST':
        if ($path === '/production/start') {
            startProduction($pdo);
        } elseif ($path === '/production/end') {
            endProduction($pdo);
        } elseif ($path === '/production/scan') {
            recordScan($pdo);
        } elseif ($path === '/production/validate') {
            validateProduction($pdo);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Endpoint not found']);
        }
        break;
        
    case 'GET':
        if ($path === '/production/status') {
            getProductionStatus($pdo);
        } elseif ($path === '/production/summary') {
            getProductionSummary($pdo);
        } elseif ($path === '/production/roll-stats') {
            getRollStatistics($pdo);
        } elseif ($path === '/production/sku-performance') {
            getSKUPerformance($pdo);
        } elseif ($path === '/production/vendor-performance') {
            getVendorPerformance($pdo);
        } elseif ($path === '/production/daily-report') {
            getDailyReport($pdo);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Endpoint not found']);
        }
        break;
        
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

// Function to start production
function startProduction($pdo) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['manufacture_id']) || !isset($input['sku_barcode']) || 
        !isset($input['roll_number']) || !isset($input['first_authenticity_code'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing required fields']);
        return;
    }
    
    try {
        $stmt = $pdo->prepare("SELECT sp_start_production(?, ?, ?, ?)");
        $stmt->execute([
            $input['manufacture_id'],
            $input['sku_barcode'],
            $input['roll_number'],
            $input['first_authenticity_code']
        ]);
        
        $result = $stmt->fetchColumn();
        $response = json_decode($result, true);
        
        if ($response['success']) {
            http_response_code(200);
        } else {
            http_response_code(400);
        }
        
        echo json_encode($response);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

// Function to end production
function endProduction($pdo) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['manufacture_id']) || !isset($input['roll_number']) || 
        !isset($input['last_authenticity_code'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing required fields']);
        return;
    }
    
    try {
        $stmt = $pdo->prepare("SELECT sp_end_production(?, ?, ?)");
        $stmt->execute([
            $input['manufacture_id'],
            $input['roll_number'],
            $input['last_authenticity_code']
        ]);
        
        $result = $stmt->fetchColumn();
        $response = json_decode($result, true);
        
        if ($response['success']) {
            http_response_code(200);
        } else {
            http_response_code(400);
        }
        
        echo json_encode($response);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

// Function to get production status
function getProductionStatus($pdo) {
    $manufacture_id = $_GET['manufacture_id'] ?? null;
    
    if (!$manufacture_id) {
        http_response_code(400);
        echo json_encode(['error' => 'manufacture_id parameter required']);
        return;
    }
    
    try {
        $stmt = $pdo->prepare("SELECT sp_get_production_status(?)");
        $stmt->execute([$manufacture_id]);
        
        $result = $stmt->fetchColumn();
        $response = json_decode($result, true);
        
        if ($response['success']) {
            http_response_code(200);
        } else {
            http_response_code(404);
        }
        
        echo json_encode($response);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

// Function to record scan
function recordScan($pdo) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['manufacture_id']) || !isset($input['authenticity_code']) || 
        !isset($input['roll_number'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing required fields']);
        return;
    }
    
    try {
        // Validate authenticity code first
        $stmt = $pdo->prepare("SELECT sp_validate_authenticity_code(?, ?)");
        $stmt->execute([$input['authenticity_code'], $input['roll_number']]);
        $validation = json_decode($stmt->fetchColumn(), true);
        
        if (!$validation['success']) {
            http_response_code(400);
            echo json_encode($validation);
            return;
        }
        
        // Update scanner record
        $stmt = $pdo->prepare("
            UPDATE scanner_kamera 
            SET authenticity_last_scanned = ?, last_scanned_at = CURRENT_TIMESTAMP,
                scanned_quantity = (SELECT COUNT(*) FROM generate_series(
                    (SELECT authenticity_first_scanned FROM scanner_kamera WHERE manufacture_id = ? AND roll = ?),
                    ?,
                    1
                ))
            WHERE manufacture_id = ? AND roll = ?
        ");
        
        $stmt->execute([
            $input['authenticity_code'],
            $input['manufacture_id'],
            $input['roll_number'],
            $input['authenticity_code'],
            $input['manufacture_id'],
            $input['roll_number']
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Scan recorded successfully',
            'authenticity_code' => $input['authenticity_code'],
            'roll_number' => $input['roll_number']
        ]);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

// Function to validate production data
function validateProduction($pdo) {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($input['manufacture_id']) || !isset($input['sku_barcode']) || 
        !isset($input['roll_number'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing required fields']);
        return;
    }
    
    try {
        $stmt = $pdo->prepare("SELECT sp_validate_production_data(?, ?, ?)");
        $stmt->execute([
            $input['manufacture_id'],
            $input['sku_barcode'],
            $input['roll_number']
        ]);
        
        $result = $stmt->fetchColumn();
        $response = json_decode($result, true);
        
        if ($response['success']) {
            http_response_code(200);
        } else {
            http_response_code(400);
        }
        
        echo json_encode($response);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

// Function to get production summary
function getProductionSummary($pdo) {
    $manufacture_id = $_GET['manufacture_id'] ?? null;
    
    if (!$manufacture_id) {
        http_response_code(400);
        echo json_encode(['error' => 'manufacture_id parameter required']);
        return;
    }
    
    try {
        $stmt = $pdo->prepare("SELECT sp_get_production_summary(?)");
        $stmt->execute([$manufacture_id]);
        
        $result = $stmt->fetchColumn();
        $response = json_decode($result, true);
        
        if ($response['success']) {
            http_response_code(200);
        } else {
            http_response_code(404);
        }
        
        echo json_encode($response);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

// Function to get roll statistics
function getRollStatistics($pdo) {
    $roll_number = $_GET['roll_number'] ?? null;
    
    if (!$roll_number) {
        http_response_code(400);
        echo json_encode(['error' => 'roll_number parameter required']);
        return;
    }
    
    try {
        $stmt = $pdo->prepare("SELECT sp_get_roll_usage_statistics(?)");
        $stmt->execute([$roll_number]);
        
        $result = $stmt->fetchColumn();
        $response = json_decode($result, true);
        
        http_response_code(200);
        echo json_encode($response);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

// Function to get SKU performance
function getSKUPerformance($pdo) {
    $sku_barcode = $_GET['sku_barcode'] ?? null;
    
    if (!$sku_barcode) {
        http_response_code(400);
        echo json_encode(['error' => 'sku_barcode parameter required']);
        return;
    }
    
    try {
        $stmt = $pdo->prepare("SELECT sp_get_sku_performance(?)");
        $stmt->execute([$sku_barcode]);
        
        $result = $stmt->fetchColumn();
        $response = json_decode($result, true);
        
        http_response_code(200);
        echo json_encode($response);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

// Function to get vendor performance
function getVendorPerformance($pdo) {
    $vendor_name = $_GET['vendor_name'] ?? null;
    
    if (!$vendor_name) {
        http_response_code(400);
        echo json_encode(['error' => 'vendor_name parameter required']);
        return;
    }
    
    try {
        $stmt = $pdo->prepare("SELECT sp_get_vendor_performance(?)");
        $stmt->execute([$vendor_name]);
        
        $result = $stmt->fetchColumn();
        $response = json_decode($result, true);
        
        http_response_code(200);
        echo json_encode($response);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

// Function to get daily report
function getDailyReport($pdo) {
    $date = $_GET['date'] ?? date('Y-m-d');
    
    try {
        $stmt = $pdo->prepare("SELECT sp_get_daily_production_report(?)");
        $stmt->execute([$date]);
        
        $result = $stmt->fetchColumn();
        $response = json_decode($result, true);
        
        http_response_code(200);
        echo json_encode($response);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}
?>
