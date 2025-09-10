<?php
// Mengatur header untuk mengizinkan akses lintas domain (CORS)
// Ini penting agar JavaScript dari domain lain (atau bahkan dari file lokal) bisa mengakses API ini
header('Content-Type: application/json'); // Memberi tahu klien bahwa respons adalah JSON
header('Access-Control-Allow-Origin: *'); // Mengizinkan akses dari domain manapun (untuk pengembangan, ganti dengan domain spesifik di produksi)
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE'); // Mengizinkan metode HTTP tertentu
header('Access-Control-Allow-Headers: Content-Type'); // Mengizinkan header Content-Type

// Memuat file konfigurasi database
require_once 'config.php';

// Mendapatkan metode permintaan HTTP (GET, POST, dll.)
$method = $_SERVER['REQUEST_METHOD'];

// API ini dirancang untuk menerima permintaan POST untuk semua operasi data
if ($method === 'POST') {
    // Mengambil body permintaan (yang diharapkan dalam format JSON)
    $input = json_decode(file_get_contents('php://input'), true);
    
    // Memeriksa apakah 'action' ditentukan dalam permintaan
    if (isset($input['action'])) {
        switch ($input['action']) {
            case 'save_data':
                // Memanggil fungsi saveData untuk menyimpan atau memperbarui data
                saveData($pdo, $input);
                break;
            case 'load_data':
                // Memanggil fungsi loadData untuk memuat data
                loadData($pdo, $input);
                break;
            default:
                // Jika 'action' tidak valid
                echo json_encode(['status' => 'error', 'message' => 'Aksi tidak valid']);
        }
    } else {
        // Jika 'action' tidak ditentukan
        echo json_encode(['status' => 'error', 'message' => 'Aksi tidak ditentukan']);
    }
} else {
    // Jika metode permintaan bukan POST
    echo json_encode(['status' => 'error', 'message' => 'Metode tidak diizinkan']);
}

/**
 * Fungsi untuk menyimpan atau memperbarui data pegawai berdasarkan kategori.
 * Data lama dengan kategori yang sama akan dihapus dan diganti dengan data baru.
 *
 * @param PDO $pdo Objek koneksi PDO.
 * @param array $data Data yang diterima dari permintaan POST.
 *                    Diharapkan memiliki kunci 'kategori' dan 'data'.
 */
function saveData($pdo, $data) {
    try {
        // Memulai transaksi untuk memastikan operasi atomik
        $pdo->beginTransaction();

        // Hapus data lama dengan kategori yang sama
        // Ini memastikan bahwa setiap kategori hanya memiliki satu entri data JSON
        $deleteStmt = $pdo->prepare("DELETE FROM pegawai WHERE kategori = :kategori");
        $deleteStmt->execute([':kategori' => $data['kategori']]);
        
        // Simpan data baru
        // Kolom 'data' akan menyimpan array data Excel yang di-encode menjadi string JSON
        $insertStmt = $pdo->prepare("INSERT INTO pegawai (kategori, data) VALUES (:kategori, :data)");
        $insertStmt->execute([
            ':kategori' => $data['kategori'],
            ':data' => json_encode($data['data']) // Mengubah array PHP menjadi string JSON
        ]);
        
        // Commit transaksi jika semua operasi berhasil
        $pdo->commit();
        echo json_encode(['status' => 'success', 'message' => 'Data berhasil disimpan']);
    } catch (PDOException $e) {
        // Rollback transaksi jika terjadi error
        $pdo->rollBack();
        echo json_encode(['status' => 'error', 'message' => 'Gagal menyimpan data: ' . $e->getMessage()]);
    }
}

/**
 * Fungsi untuk memuat data pegawai berdasarkan kategori.
 *
 * @param PDO $pdo Objek koneksi PDO.
 * @param array $data Data yang diterima dari permintaan POST.
 *                    Diharapkan memiliki kunci 'kategori'.
 */
function loadData($pdo, $data) {
    try {
        // Menyiapkan statement SQL untuk memilih kolom 'data' dari tabel 'pegawai'
        // berdasarkan 'kategori'
        $stmt = $pdo->prepare("SELECT data FROM pegawai WHERE kategori = :kategori");
        $stmt->execute([':kategori' => $data['kategori']]);
        
        // Mengambil hasil sebagai array asosiatif
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($result) {
            // Jika data ditemukan, dekode string JSON menjadi array PHP
            echo json_encode([
                'status' => 'success', 
                'data' => json_decode($result['data'], true) // Mengubah string JSON menjadi array PHP
            ]);
        } else {
            // Jika tidak ada data untuk kategori tersebut, kembalikan array kosong
            echo json_encode(['status' => 'success', 'data' => []]);
        }
    } catch (PDOException $e) {
        // Menangani error jika gagal memuat data
        echo json_encode(['status' => 'error', 'message' => 'Gagal memuat data: ' . $e->getMessage()]);
    }
}
?>