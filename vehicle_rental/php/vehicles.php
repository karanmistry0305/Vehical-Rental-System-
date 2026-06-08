<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_POST['action'] ?? $_GET['action'] ?? '';

switch ($action) {
    case 'get_all':
        getVehicles();
        break;
    case 'get_one':
        getVehicle($_GET['id'] ?? 0);
        break;
    case 'add':
        addVehicle();
        break;
    case 'update':
        updateVehicle();
        break;
    case 'delete':
        deleteVehicle($_POST['id'] ?? 0);
        break;
    default:
        getVehicles();
}

function getVehicles() {
    $conn = getConnection();
    $type = $_GET['type'] ?? '';
    $status = $_GET['status'] ?? 'available';
    $search = $_GET['search'] ?? '';

    $sql = "SELECT * FROM vehicles WHERE 1=1";
    $params = [];
    $types = "";

    if (!empty($type) && $type !== 'all') {
        $sql .= " AND type = ?";
        $params[] = $type;
        $types .= "s";
    }

    if (!empty($status) && $status !== 'all') {
        $sql .= " AND status = ?";
        $params[] = $status;
        $types .= "s";
    }

    if (!empty($search)) {
        $sql .= " AND (name LIKE ? OR brand LIKE ? OR model LIKE ?)";
        $searchTerm = "%$search%";
        $params[] = $searchTerm;
        $params[] = $searchTerm;
        $params[] = $searchTerm;
        $types .= "sss";
    }

    $sql .= " ORDER BY created_at DESC";

    if (!empty($params)) {
        $stmt = $conn->prepare($sql);
        $stmt->bind_param($types, ...$params);
        $stmt->execute();
        $result = $stmt->get_result();
    } else {
        $result = $conn->query($sql);
    }

    $vehicles = [];
    while ($row = $result->fetch_assoc()) {
        $vehicles[] = $row;
    }

    echo json_encode(['success' => true, 'data' => $vehicles]);
    $conn->close();
}

function getVehicle($id) {
    $conn = getConnection();
    $stmt = $conn->prepare("SELECT * FROM vehicles WHERE id = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        echo json_encode(['success' => false, 'message' => 'Vehicle not found']);
        return;
    }

    echo json_encode(['success' => true, 'data' => $result->fetch_assoc()]);
    $conn->close();
}

function addVehicle() {
    if (!isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'admin') {
        echo json_encode(['success' => false, 'message' => 'Unauthorized']);
        return;
    }

    $conn = getConnection();
    $name = trim($_POST['name'] ?? '');
    $type = $_POST['type'] ?? '';
    $brand = trim($_POST['brand'] ?? '');
    $model = trim($_POST['model'] ?? '');
    $year = intval($_POST['year'] ?? 0);
    $price_per_day = floatval($_POST['price_per_day'] ?? 0);
    $fuel_type = $_POST['fuel_type'] ?? 'petrol';
    $seats = intval($_POST['seats'] ?? 5);
    $transmission = $_POST['transmission'] ?? 'manual';
    $status = $_POST['status'] ?? 'available';
    $description = trim($_POST['description'] ?? '');
    $image_url = trim($_POST['image_url'] ?? '');

    if (empty($name) || empty($type) || empty($brand) || $year == 0 || $price_per_day == 0) {
        echo json_encode(['success' => false, 'message' => 'Required fields missing']);
        return;
    }

    $stmt = $conn->prepare("INSERT INTO vehicles (name, type, brand, model, year, price_per_day, fuel_type, seats, transmission, status, description, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("ssssiidsssss", $name, $type, $brand, $model, $year, $price_per_day, $fuel_type, $seats, $transmission, $status, $description, $image_url);

    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Vehicle added successfully', 'id' => $conn->insert_id]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to add vehicle']);
    }
    $conn->close();
}

function updateVehicle() {
    if (!isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'admin') {
        echo json_encode(['success' => false, 'message' => 'Unauthorized']);
        return;
    }

    $conn = getConnection();
    $id = intval($_POST['id'] ?? 0);
    $name = trim($_POST['name'] ?? '');
    $type = $_POST['type'] ?? '';
    $brand = trim($_POST['brand'] ?? '');
    $model = trim($_POST['model'] ?? '');
    $year = intval($_POST['year'] ?? 0);
    $price_per_day = floatval($_POST['price_per_day'] ?? 0);
    $fuel_type = $_POST['fuel_type'] ?? 'petrol';
    $seats = intval($_POST['seats'] ?? 5);
    $transmission = $_POST['transmission'] ?? 'manual';
    $status = $_POST['status'] ?? 'available';
    $description = trim($_POST['description'] ?? '');
    $image_url = trim($_POST['image_url'] ?? '');

    $stmt = $conn->prepare("UPDATE vehicles SET name=?, type=?, brand=?, model=?, year=?, price_per_day=?, fuel_type=?, seats=?, transmission=?, status=?, description=?, image_url=? WHERE id=?");
    $stmt->bind_param("ssssiidsssssi", $name, $type, $brand, $model, $year, $price_per_day, $fuel_type, $seats, $transmission, $status, $description, $image_url, $id);

    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Vehicle updated successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to update vehicle']);
    }
    $conn->close();
}

function deleteVehicle($id) {
    if (!isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'admin') {
        echo json_encode(['success' => false, 'message' => 'Unauthorized']);
        return;
    }

    $conn = getConnection();
    $stmt = $conn->prepare("DELETE FROM vehicles WHERE id = ?");
    $stmt->bind_param("i", $id);

    if ($stmt->execute()) {
        echo json_encode(['success' => true, 'message' => 'Vehicle deleted successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to delete vehicle']);
    }
    $conn->close();
}
?>
