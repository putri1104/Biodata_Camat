// Variabel global
let allData = {
    ASN: [],
    Honorer: [],
    Kepling: []
};
let currentCategory = 'ASN';
let isAdmin = false;
let excelData = [];
let currentEditCategory = null;
let currentEditId = null;

// Fungsi untuk menampilkan notifikasi
function showNotification(message, type) {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.style.display = 'block';
    
    setTimeout(() => {
        notification.style.display = 'none';
    }, 3000);
}

// Fungsi untuk menampilkan modal
function showModal(modalId) {
    document.getElementById(modalId).style.display = 'flex';
}

// Fungsi untuk menyembunyikan modal
function hideModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// Fungsi untuk login admin
function login() {
    const password = document.getElementById('adminPassword').value;
    // Password sederhana untuk demo (dalam aplikasi nyata, gunakan autentikasi yang lebih aman)
    if (password === 'admin123') {
        isAdmin = true;
        document.getElementById('publicView').style.display = 'none';
        document.getElementById('adminPanel').style.display = 'block';
        hideModal('loginModal');
        showNotification('Login berhasil', 'success');
        // Tampilkan search bar admin setelah login
        document.getElementById('adminSearchContainer').style.display = 'flex';
        // Render data awal untuk admin panel
        showAdminCategory('ASN');
    } else {
        showNotification('Password salah', 'error');
    }
}

// Fungsi untuk logout
function logout() {
    isAdmin = false;
    document.getElementById('publicView').style.display = 'block';
    document.getElementById('adminPanel').style.display = 'none';
    showNotification('Logout berhasil', 'success');
    // Sembunyikan search bar admin setelah logout
    document.getElementById('adminSearchContainer').style.display = 'none';
    // Render data awal untuk public view
    showCategory('ASN');
}

// Fungsi untuk menampilkan kategori data (tampilan publik)
async function showCategory(category) { // Tambahkan async
    currentCategory = category;
    
    // Update tombol kategori aktif
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.classList.remove('btn-active');
    });
    
    // event.target bisa null jika dipanggil dari initializeData
    const targetButton = event ? event.target : document.querySelector(`.category-btn.btn-${category.toLowerCase()}`);
    if (targetButton) {
        targetButton.classList.add('btn-active');
    }
    
    // Muat data dari database
    await loadDataFromAPI(category); // Panggil fungsi loadDataFromAPI
    
    // Tampilkan data
    renderTable(category, 'tableContainer', false);
    // Tampilkan search bar jika ada data
    if (allData[category].length > 0) {
        document.getElementById('publicSearchContainer').style.display = 'flex';
    } else {
        document.getElementById('publicSearchContainer').style.display = 'none';
    }
    document.getElementById('publicSearchInput').value = ''; // Clear search input
}

// Fungsi untuk menampilkan kategori data (tampilan admin)
async function showAdminCategory(category) { // Tambahkan async
    currentCategory = category;
    
    // Update tombol kategori aktif
    document.querySelectorAll('.category-btn').forEach(btn => {
        btn.classList.remove('btn-active');
    });
    
    // event.target bisa null jika dipanggil dari login
    const targetButton = event ? event.target : document.querySelector(`.admin-panel .category-btn.btn-${category.toLowerCase()}`);
    if (targetButton) {
        targetButton.classList.add('btn-active');
    }
    
    // Muat data dari database
    await loadDataFromAPI(category); // Panggil fungsi loadDataFromAPI
    
    // Tampilkan data
    renderTable(category, 'adminTableContainer', true);
    // Tampilkan search bar jika ada data
    if (allData[category].length > 0) {
        document.getElementById('adminSearchContainer').style.display = 'flex';
    } else {
        document.getElementById('adminSearchContainer').style.display = 'none';
    }
    document.getElementById('adminSearchInput').value = ''; // Clear search input
}

// Fungsi untuk merender tabel data
function renderTable(category, containerId, isAdminView, filteredData = null) {
    const container = document.getElementById(containerId);
    const dataToRender = filteredData || allData[category];
    
    if (dataToRender.length === 0) {
        container.innerHTML = '<p class="no-data">Belum ada data. Silakan impor data dari Excel.</p>';
        // Sembunyikan search bar jika tidak ada data
        if (isAdminView) {
            document.getElementById('adminSearchContainer').style.display = 'none';
        } else {
            document.getElementById('publicSearchContainer').style.display = 'none';
        }
        return;
    }
    
    // Tampilkan search bar jika ada data
    if (isAdminView) {
        document.getElementById('adminSearchContainer').style.display = 'flex';
    } else {
        document.getElementById('publicSearchContainer').style.display = 'flex';
    }

    // Ambil headers dari data pertama
    const headers = Object.keys(dataToRender[0]);
    
    // Buat tabel
    let tableHTML = `<table class="excel-table">
        <thead>
            <tr>
                ${headers.map(header => `<th>${header}</th>`).join('')}
                ${isAdminView ? '<th>Aksi</th>' : ''}
            </tr>
        </thead>
        <tbody>`;
    
    // Tambahkan baris data
    dataToRender.forEach((row, index) => {
        // Find the original index to ensure correct edit/delete operations
        // Perhatikan: originalIndex ini hanya berfungsi jika filteredData adalah subset dari allData[category]
        // Untuk operasi edit/delete, kita akan menggunakan index dari dataToRender dan kemudian mencari di allData[category]
        const originalIndex = allData[category].findIndex(item => JSON.stringify(item) === JSON.stringify(row));
        tableHTML += `<tr>
            ${headers.map(header => `<td>${row[header]}</td>`).join('')}
            ${isAdminView ? `
                <td class="action-buttons">
                    <button class="btn btn-edit" onclick="showEditModal('${category}', ${originalIndex})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-delete" onclick="deleteData('${category}', ${originalIndex})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            ` : ''}
        </tr>`;
    });
    
    tableHTML += `</tbody></table>`;
    container.innerHTML = tableHTML;
}

// Fungsi untuk memfilter tabel berdasarkan input pencarian
function filterTable(searchInputId, containerId, isAdminView) {
    const searchInput = document.getElementById(searchInputId);
    const filter = searchInput.value.toLowerCase();
    const category = currentCategory;
    const data = allData[category];
    
    const filteredData = data.filter(row => {
        // Asumsi kolom 'Nama' ada atau cari di semua kolom string
        // Anda bisa menyesuaikan ini jika nama kolomnya berbeda (misal: 'Nama Pegawai')
        const nameField = row['Nama'] || row['NAMA'] || row['nama']; // Coba beberapa variasi nama kolom
        if (nameField) {
            return String(nameField).toLowerCase().includes(filter);
        }
        // Jika tidak ada kolom nama yang jelas, cari di semua nilai string
        return Object.values(row).some(value => 
            String(value).toLowerCase().includes(filter)
        );
    });
    
    renderTable(category, containerId, isAdminView, filteredData);
}


// Fungsi untuk menampilkan modal impor
function showImportModal() {
    // Reset form
    document.getElementById('excelFile').value = '';
    document.getElementById('previewStep').style.display = 'none';
    document.getElementById('importButton').disabled = true;
    
    showModal('importModal');
}

// Fungsi untuk menangani upload file Excel
document.getElementById('excelFile').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Ambil sheet pertama
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        
        // Konversi ke JSON
        excelData = XLSX.utils.sheet_to_json(worksheet);
        
        // Tampilkan pratinjau
        showPreview(excelData);
    };
    reader.readAsArrayBuffer(file);
});

// Fungsi untuk menampilkan pratinjau data
function showPreview(data) {
    if (data.length === 0) return;
    
    const previewStep = document.getElementById('previewStep');
    const previewTable = document.getElementById('previewTable');
    const headers = Object.keys(data[0]);
    
    // Buat header tabel
    let previewHTML = `<tr>${headers.map(header => `<th>${header}</th>`).join('')}</tr>`;
    
    // Batasi hanya 5 baris untuk pratinjau
    const previewData = data.slice(0, 5);
    previewData.forEach(row => {
        previewHTML += `<tr>${headers.map(header => `<td>${row[header]}</td>`).join('')}</tr>`;
    });
    
    previewTable.innerHTML = previewHTML;
    previewStep.style.display = 'block';
    document.getElementById('importButton').disabled = false;
}

// Fungsi untuk mengimpor data
async function importData() { // Tambahkan async
    const category = document.getElementById('importCategory').value;
    
    // Simpan data ke variabel lokal
    allData[category] = excelData;
    
    // Kirim data ke API untuk disimpan di database
    const success = await saveDataToAPI(category, excelData); // Panggil fungsi saveDataToAPI
    
    if (success) {
        // Render ulang tampilan dengan kategori yang diimpor
        currentCategory = category;
        
        if (isAdmin) {
            showAdminCategory(category);
        } else {
            showCategory(category);
        }
        
        hideModal('importModal');
        
        showNotification(
            `Impor selesai: ${excelData.length} data ditambahkan ke kategori ${category}`,
            'success'
        );
        // Tampilkan search bar setelah impor
        if (isAdmin) {
            document.getElementById('adminSearchContainer').style.display = 'flex';
        } else {
            document.getElementById('publicSearchContainer').style.display = 'flex';
        }
    } else {
        showNotification('Gagal mengimpor data ke database.', 'error');
    }
}

// Fungsi untuk menampilkan modal edit
function showEditModal(category, index) {
    currentEditCategory = category;
    currentEditId = index;
    
    const data = allData[category][index];
    const headers = Object.keys(data);
    
    let formHTML = '';
    headers.forEach(header => {
        formHTML += `
            <div class="form-group">
                <label for="edit-${header}">${header}</label>
                <input type="text" id="edit-${header}" value="${data[header] || ''}">
            </div>
        `;
    });
    
    document.getElementById('editFormContainer').innerHTML = formHTML;
    showModal('editModal');
}

// Fungsi untuk menyimpan edit
async function saveEdit() { // Tambahkan async
    if (currentEditCategory === null || currentEditId === null) return;
    
    const data = allData[currentEditCategory][currentEditId];
    const headers = Object.keys(data);
    
    headers.forEach(header => {
        const value = document.getElementById(`edit-${header}`).value;
        allData[currentEditCategory][currentEditId][header] = value;
    });
    
    // Kirim data yang diperbarui ke API
    const success = await saveDataToAPI(currentEditCategory, allData[currentEditCategory]); // Panggil fungsi saveDataToAPI
    
    if (success) {
        // Perbarui tampilan
        if (isAdmin) {
            showAdminCategory(currentEditCategory);
        } else {
            showCategory(currentEditCategory);
        }
        
        hideModal('editModal');
        showNotification('Data berhasil diperbarui', 'success');
        
        // Reset variabel edit
        currentEditCategory = null;
        currentEditId = null;
    } else {
        showNotification('Gagal memperbarui data di database.', 'error');
    }
}

// Fungsi untuk menghapus data
async function deleteData(category, index) { // Tambahkan async
    if (confirm('Apakah Anda yakin ingin menghapus data ini?')) {
        allData[category].splice(index, 1);
        
        // Kirim data yang diperbarui ke API setelah penghapusan
        const success = await saveDataToAPI(category, allData[category]); // Panggil fungsi saveDataToAPI
        
        if (success) {
            // Perbarui tampilan
            if (isAdmin) {
                showAdminCategory(category);
            } else {
                showCategory(category);
            }
            
            showNotification('Data berhasil dihapus', 'success');
        } else {
            showNotification('Gagal menghapus data dari database.', 'error');
        }
    }
}

// Fungsi untuk menampilkan modal tambah baris
function showAddRowModal() {
    // Ambil daftar kolom dari data pertama (jika ada)
    const columns = allData[currentCategory].length > 0 
        ? Object.keys(allData[currentCategory][0]) 
        : [];
    
    if (columns.length === 0) {
        showNotification('Tidak ada kolom. Silakan impor data terlebih dahulu.', 'error');
        return;
    }
    
    let formHTML = '';
    columns.forEach(column => {
        formHTML += `
            <div class="form-group">
                <label for="new-${column}">${column}</label>
                <input type="text" id="new-${column}" value="">
            </div>
        `;
    });
    
    document.getElementById('addRowFormContainer').innerHTML = formHTML;
    showModal('addRowModal');
}

// Fungsi untuk menyimpan baris baru
async function saveNewRow() { // Tambahkan async
    // Ambil daftar kolom dari data pertama (jika ada)
    const columns = allData[currentCategory].length > 0 
        ? Object.keys(allData[currentCategory][0]) 
        : [];
    
    if (columns.length === 0) {
        showNotification('Tidak ada kolom. Silakan impor data terlebih dahulu.', 'error');
        hideModal('addRowModal');
        return;
    }
    
    // Buat objek data baru
    const newData = {};
    columns.forEach(column => {
        newData[column] = document.getElementById(`new-${column}`).value;
    });
    
    // Tambahkan ke data lokal
    allData[currentCategory].push(newData);
    
    // Kirim data yang diperbarui ke API
    const success = await saveDataToAPI(currentCategory, allData[currentCategory]); // Panggil fungsi saveDataToAPI
    
    if (success) {
        // Perbarui tampilan
        showAdminCategory(currentCategory);
        
        hideModal('addRowModal');
        showNotification('Data baru berhasil ditambahkan', 'success');
    } else {
        showNotification('Gagal menambahkan data baru ke database.', 'error');
    }
}

// --- FUNGSI KOMUNIKASI DENGAN API PHP ---

// Fungsi untuk menyimpan data ke API
async function saveDataToAPI(category, data) {
    try {
        const response = await fetch('api.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'save_data',
                kategori: category,
                data: data
            })
        });
        const result = await response.json();
        if (result.status === 'success') {
            return true;
        } else {
            console.error('API Save Error:', result.message);
            showNotification(`Error: ${result.message}`, 'error');
            return false;
        }
    } catch (e) {
        console.error('Fetch Save Error:', e);
        showNotification('Terjadi kesalahan jaringan saat menyimpan data.', 'error');
        return false;
    }
}

// Fungsi untuk memuat data dari API
async function loadDataFromAPI(category) {
    try {
        const response = await fetch('api.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                action: 'load_data',
                kategori: category
            })
        });
        const result = await response.json();
        if (result.status === 'success') {
            allData[category] = result.data || []; // Pastikan selalu array
            return true;
        } else {
            console.error('API Load Error:', result.message);
            showNotification(`Error: ${result.message}`, 'error');
            return false;
        }
    } catch (e) {
        console.error('Fetch Load Error:', e);
        showNotification('Terjadi kesalahan jaringan saat memuat data.', 'error');
        return false;
    }
}

// --- END FUNGSI KOMUNIKASI DENGAN API PHP ---


// Fungsi untuk memuat data dari API saat halaman dimuat
async function initializeData() { // Tambahkan async
    // Event listener untuk ikon login
    document.getElementById('loginIcon').addEventListener('click', () => {
        showModal('loginModal');
    });
    
    // Event listener untuk file input
    document.getElementById('excelFile').addEventListener('change', handleExcelUpload);
    
    // Muat data awal untuk kategori ASN dari API
    // Tidak perlu lagi loadFromStorage() karena data akan diambil dari API
    await showCategory('ASN'); // Panggil showCategory yang sudah memuat dari API
}

// Fungsi untuk menangani upload file Excel
function handleExcelUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        // Ambil sheet pertama
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        
        // Konversi ke JSON
        excelData = XLSX.utils.sheet_to_json(worksheet);
        
        // Tampilkan pratinjau
        showPreview(excelData);
    };
    reader.readAsArrayBuffer(file);
}

// Panggil fungsi inisialisasi saat halaman dimuat
window.addEventListener('DOMContentLoaded', initializeData);
