<?php
// Konfigurasi koneksi database MySQL
$host = 'localhost'; // Biasanya 'localhost' jika database berada di server yang sama
$dbname = 'camat'; // Ganti dengan nama database Anda
$username = 'root'; // Ganti dengan username database Anda (misal: 'root' untuk XAMPP/WAMP default)
$password = ''; // Ganti dengan password database Anda (kosong untuk XAMPP/WAMP default)

try {
    // Membuat instance PDO (PHP Data Objects) untuk koneksi ke database
    // PDO menyediakan antarmuka yang konsisten untuk mengakses database
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    
    // Mengatur atribut PDO untuk mode error.
    // PDO::ERRMODE_EXCEPTION akan membuat PDO melempar PDOException jika terjadi error,
    // yang memudahkan penanganan error.
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // echo "Koneksi database berhasil!"; // Baris ini bisa dihapus setelah pengujian
} catch (PDOException $e) {
    // Menangkap PDOException jika koneksi gagal
    // Menghentikan eksekusi skrip dan menampilkan pesan error
    die("Koneksi database gagal: " . $e->getMessage());
}
?>