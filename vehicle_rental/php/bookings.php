<?php
require_once 'config.php';

$action = $_POST['action'] ?? $_GET['action'] ?? '';

switch ($action) {
    case 'create':
        createBooking();
        break;
    case 'get_user':
        getUserBookings();
        break;
    case 'get_all':
        getAllBookings();
        break;
    case 'update_status':
        updateBookingStatus();
        break;
    case 'cancel':
        cancelBooking();
        break;
    case 'stats':
        getDashboardStats();
        break;
    default:
        echo json_encode(['success' => false, 'message' => 'Invalid action']);
}

function createBooking() {
    if (!isset($_SESSION['user_id'])) {
        echo json_encode(['success' => false, 'message' => 'Please login to book a vehicle']);
        return;
    }

    $conn = getConnection();
    $user_id = $_SESSION['user_id'];
    $vehicle_id = intval($_POST['vehicle_id'] ?? 0);
    $pickup_date = $_POST['pickup_date'] ?? '';
    $return_date = $_POST['return_date'] ?? '';
    $pickup_location = trim($_POST['pickup_location'] ?? '');
    $notes = trim($_POST['notes'] ?? '');

    if (empty($vehicle_id) || empty($pickup_date) || empty($return_date) || empty($pickup_location)) {
        echo json_encode(['success' => false, 'message' => 'All fields are required']);
        return;
    }

    $pickup = new DateTime($pickup_date);
    $return = new DateTime($return_date);
    $today = new DateTime('today');

    if ($pickup < $today) {
        echo json_encode(['success' => false, 'message' => 'Pickup date cannot be in the past']);
        return;
    }

    if ($return <= $pickup) {
        echo json_encode(['success' => false, 'message' => 'Return date must be after pickup date']);
        return;
    }

    $total_days = $pickup->diff($return)->days;

    // Check vehicle availability
    $stmt = $conn->prepare("SELECT price_per_day, status FROM vehicles WHERE id = ?");
    $stmt->bind_param("i", $vehicle_id);
    $stmt->execute();
    $vehicle = $stmt->get_result()->fetch_assoc();

    if (!$vehicle || $vehicle['status'] !== 'available') {
        echo json_encode(['success' => false, 'message' => 'Vehicle is not available']);
        return;
    }

    // Check for conflicting bookings
    $stmt = $conn->prepare("SELECT id FROM bookings WHERE vehicle_id = ? AND status NOT IN ('cancelled','completed') AND pickup_date < ? AND return_date > ?");
    $stmt->bind_param("iss", $vehicle_id, $return_date, $pickup_date);
    $stmt->execute();
    if ($stmt->get_result()->num_rows > 0) {
        echo json_encode(['success' => false, 'message' => 'Vehicle is already booked for these dates']);
        return;
    }

    $total_amount = $vehicle['price_per_day'] * $total_days;

    $stmt = $conn->prepare("INSERT INTO bookings (user_id, vehicle_id, pickup_date, return_date, total_days, total_amount, pickup_location, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("iissidss", $user_id, $vehicle_id, $pickup_date, $return_date, $total_days, $total_amount, $pickup_location, $notes);

    if ($stmt->execute()) {
        // Update vehicle status
        $conn->query("UPDATE vehicles SET status='rented' WHERE id=$vehicle_id");
        echo json_encode([
            'success' => true,
            'message' => 'Booking confirmed successfully!',
            'booking_id' => $conn->insert_id,
            'total_amount' => $total_amount,
            'total_days' => $total_days
        ]);
    } else {
        echo json_encode(['success' => false, 'message' => 'Booking failed. Try again.']);
    }
    $conn->close();
}

function getUserBookings() {
    if (!isset($_SESSION['user_id'])) {
        echo json_encode(['success' => false, 'message' => 'Not logged in']);
        return;
    }

    $conn = getConnection();
    $user_id = $_SESSION['user_id'];

    $sql = "SELECT b.*, v.name as vehicle_name, v.brand, v.model, v.type, v.image_url
            FROM bookings b
            JOIN vehicles v ON b.vehicle_id = v.id
            WHERE b.user_id = ?
            ORDER BY b.created_at DESC";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param("i", $user_id);
    $stmt->execute();
    $result = $stmt->get_result();

    $bookings = [];
    while ($row = $result->fetch_assoc()) {
        $bookings[] = $row;
    }

    echo json_encode(['success' => true, 'data' => $bookings]);
    $conn->close();
}

function getAllBookings() {
    if (!isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'admin') {
        echo json_encode(['success' => false, 'message' => 'Unauthorized']);
        return;
    }

    $conn = getConnection();
    $sql = "SELECT b.*, v.name as vehicle_name, v.brand, v.type,
                   u.full_name as customer_name, u.email as customer_email, u.phone
            FROM bookings b
            JOIN vehicles v ON b.vehicle_id = v.id
            JOIN users u ON b.user_id = u.id
            ORDER BY b.created_at DESC";

    $result = $conn->query($sql);
    $bookings = [];
    while ($row = $result->fetch_assoc()) {
        $bookings[] = $row;
    }

    echo json_encode(['success' => true, 'data' => $bookings]);
    $conn->close();
}

function updateBookingStatus() {
    if (!isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'admin') {
        echo json_encode(['success' => false, 'message' => 'Unauthorized']);
        return;
    }

    $conn = getConnection();
    $id = intval($_POST['id'] ?? 0);
    $status = $_POST['status'] ?? '';
    $payment_status = $_POST['payment_status'] ?? '';

    $sql = "UPDATE bookings SET status=?";
    $params = [$status];
    $types = "s";

    if (!empty($payment_status)) {
        $sql .= ", payment_status=?";
        $params[] = $payment_status;
        $types .= "s";
    }

    $sql .= " WHERE id=?";
    $params[] = $id;
    $types .= "i";

    $stmt = $conn->prepare($sql);
    $stmt->bind_param($types, ...$params);

    if ($stmt->execute()) {
        // If completed or cancelled, set vehicle to available
        if ($status === 'completed' || $status === 'cancelled') {
            $booking = $conn->query("SELECT vehicle_id FROM bookings WHERE id=$id")->fetch_assoc();
            if ($booking) {
                $conn->query("UPDATE vehicles SET status='available' WHERE id=" . $booking['vehicle_id']);
            }
        }
        echo json_encode(['success' => true, 'message' => 'Status updated successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Update failed']);
    }
    $conn->close();
}

function cancelBooking() {
    if (!isset($_SESSION['user_id'])) {
        echo json_encode(['success' => false, 'message' => 'Not logged in']);
        return;
    }

    $conn = getConnection();
    $id = intval($_POST['id'] ?? 0);
    $user_id = $_SESSION['user_id'];

    // Verify ownership unless admin
    $check_sql = "SELECT vehicle_id, status FROM bookings WHERE id=? AND user_id=?";
    $stmt = $conn->prepare($check_sql);
    $stmt->bind_param("ii", $id, $user_id);
    $stmt->execute();
    $booking = $stmt->get_result()->fetch_assoc();

    if (!$booking) {
        echo json_encode(['success' => false, 'message' => 'Booking not found']);
        return;
    }

    if ($booking['status'] === 'cancelled') {
        echo json_encode(['success' => false, 'message' => 'Booking already cancelled']);
        return;
    }

    $stmt = $conn->prepare("UPDATE bookings SET status='cancelled' WHERE id=?");
    $stmt->bind_param("i", $id);

    if ($stmt->execute()) {
        $conn->query("UPDATE vehicles SET status='available' WHERE id=" . $booking['vehicle_id']);
        echo json_encode(['success' => true, 'message' => 'Booking cancelled successfully']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Cancellation failed']);
    }
    $conn->close();
}

function getDashboardStats() {
    if (!isset($_SESSION['user_role']) || $_SESSION['user_role'] !== 'admin') {
        echo json_encode(['success' => false, 'message' => 'Unauthorized']);
        return;
    }

    $conn = getConnection();

    $stats = [];

    // Total vehicles
    $stats['total_vehicles'] = $conn->query("SELECT COUNT(*) as c FROM vehicles")->fetch_assoc()['c'];
    $stats['available_vehicles'] = $conn->query("SELECT COUNT(*) as c FROM vehicles WHERE status='available'")->fetch_assoc()['c'];
    $stats['rented_vehicles'] = $conn->query("SELECT COUNT(*) as c FROM vehicles WHERE status='rented'")->fetch_assoc()['c'];

    // Total bookings
    $stats['total_bookings'] = $conn->query("SELECT COUNT(*) as c FROM bookings")->fetch_assoc()['c'];
    $stats['pending_bookings'] = $conn->query("SELECT COUNT(*) as c FROM bookings WHERE status='pending'")->fetch_assoc()['c'];
    $stats['active_bookings'] = $conn->query("SELECT COUNT(*) as c FROM bookings WHERE status='active'")->fetch_assoc()['c'];

    // Revenue
    $stats['total_revenue'] = $conn->query("SELECT COALESCE(SUM(total_amount),0) as r FROM bookings WHERE payment_status='paid'")->fetch_assoc()['r'];
    $stats['monthly_revenue'] = $conn->query("SELECT COALESCE(SUM(total_amount),0) as r FROM bookings WHERE payment_status='paid' AND MONTH(created_at)=MONTH(NOW()) AND YEAR(created_at)=YEAR(NOW())")->fetch_assoc()['r'];

    // Total customers
    $stats['total_customers'] = $conn->query("SELECT COUNT(*) as c FROM users WHERE role='customer'")->fetch_assoc()['c'];

    echo json_encode(['success' => true, 'data' => $stats]);
    $conn->close();
}
?>
