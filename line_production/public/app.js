// Global variables for changeover
let completedProductions = [];
let selectedPreviousMO = null;

// Global variables for MO search
let moSearchTimeout = null;
let currentMOSuggestions = [];

// Global variables for MO list
let moList = [];
let ongoingMOs = [];

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    checkHealth();
    loadMOList(); // Load MO list
    loadOngoingMOs(); // Load ongoing MOs
    loadProductionInstances(); // Load production instances
    loadCompletedProductions(); // Load completed productions for changeover
    setInterval(checkHealth, 30000); // Check health every 30 seconds
    setInterval(loadMOList, 600000); // Refresh MO list every 10 minutes
});

// Health Check
async function checkHealth() {
    try {
        const response = await fetch('/api/health');
        const data = await response.json();
        
        const mqttStatus = document.getElementById('mqttStatus');
        const dbStatus = document.getElementById('dbStatus');
        
        if (mqttStatus) {
            if (data.mqtt === 'connected') {
                mqttStatus.textContent = 'MQTT: Connected';
                mqttStatus.classList.add('connected');
                mqttStatus.classList.remove('disconnected');
            } else {
                mqttStatus.textContent = 'MQTT: Disconnected';
                mqttStatus.classList.add('disconnected');
                mqttStatus.classList.remove('connected');
            }
        }
        
        if (dbStatus && data.database === 'connected') {
            dbStatus.textContent = 'Database: Connected';
            dbStatus.classList.add('connected');
        }
    } catch (error) {
        console.error('Health check failed:', error);
        const mqttStatus = document.getElementById('mqttStatus');
        if (mqttStatus) {
            mqttStatus.textContent = 'MQTT: Error';
            mqttStatus.classList.add('disconnected');
        }
    }
}

// Load MO List (3 days window)
async function loadMOList() {
    try {
        const response = await fetch('/api/mo/list');
        const result = await response.json();
        
        if (result.success) {
            moList = result.data || [];
            renderMOList(moList);
            populateMOSelects();
            document.getElementById('moLastUpdate').textContent = new Date().toLocaleTimeString('id-ID');
        } else {
            document.getElementById('moListContent').innerHTML = 
                '<div class="error">Error: ' + (result.error || 'Failed to load MO list') + '</div>';
        }
    } catch (error) {
        console.error('Error loading MO list:', error);
        document.getElementById('moListContent').innerHTML = 
            '<div class="error">Error: ' + error.message + '</div>';
    }
}

// Render MO List
function renderMOList(mos) {
    const content = document.getElementById('moListContent');
    
    if (!mos || mos.length === 0) {
        content.innerHTML = '<div class="empty">Tidak ada MO ditemukan</div>';
        return;
    }

    // Group by status
    const byStatus = {
        'on-going': mos.filter(mo => mo.status === 'on-going'),
        'idle': mos.filter(mo => mo.status === 'idle'),
        'finished': mos.filter(mo => mo.status === 'finished')
    };

    let html = '<div class="mo-list-grid">';
    
    // On-going MOs
    if (byStatus['on-going'].length > 0) {
        html += '<div class="mo-status-group"><h3>🟢 On-Going</h3>';
        byStatus['on-going'].forEach(mo => {
            html += renderMOCard(mo);
        });
        html += '</div>';
    }

    // Idle MOs
    if (byStatus['idle'].length > 0) {
        html += '<div class="mo-status-group"><h3>⚪ Idle</h3>';
        byStatus['idle'].forEach(mo => {
            html += renderMOCard(mo);
        });
        html += '</div>';
    }

    // Finished MOs
    if (byStatus['finished'].length > 0) {
        html += '<div class="mo-status-group"><h3>✅ Finished</h3>';
        byStatus['finished'].forEach(mo => {
            html += renderMOCard(mo);
        });
        html += '</div>';
    }

    html += '</div>';
    content.innerHTML = html;
}

// Render MO Card
function renderMOCard(mo) {
    const statusBadge = {
        'on-going': '<span class="badge badge-success">On-Going</span>',
        'idle': '<span class="badge badge-secondary">Idle</span>',
        'finished': '<span class="badge badge-info">Finished</span>'
    }[mo.status] || '<span class="badge">' + mo.status + '</span>';

    return `
        <div class="mo-card">
            <div class="mo-card-header">
                <strong>${mo.mo_number}</strong>
                ${statusBadge}
            </div>
            <div class="mo-card-body">
                <p><strong>SKU:</strong> ${mo.sku_name || '-'}</p>
                <p><strong>Line:</strong> ${mo.production_line || '-'}</p>
                <p><strong>Target:</strong> ${mo.quantity_target || '-'}</p>
                <p><strong>Delivery:</strong> ${mo.delivery_date || '-'}</p>
            </div>
        </div>
    `;
}

// Load Ongoing MOs
async function loadOngoingMOs() {
    try {
        const response = await fetch('/api/mo/ongoing');
        const result = await response.json();
        
        if (result.success) {
            ongoingMOs = result.data || [];
            populateOngoingMOSelects();
        }
    } catch (error) {
        console.error('Error loading ongoing MOs:', error);
    }
}

// Populate MO selects in forms
function populateMOSelects() {
    // Start production MO select
    const startMOSelect = document.getElementById('startMO');
    if (startMOSelect) {
        const currentValue = startMOSelect.value;
        startMOSelect.innerHTML = '<option value="">-- Pilih MO --</option>';
        moList.forEach(mo => {
            const option = document.createElement('option');
            option.value = mo.mo_number;
            option.textContent = `${mo.mo_number} - ${mo.sku_name || ''} (${mo.status})`;
            option.dataset.sku = mo.sku_name || '';
            option.dataset.quantity = mo.quantity_target || '';
            option.dataset.productionLine = mo.production_line || '';
            startMOSelect.appendChild(option);
        });
        if (currentValue) startMOSelect.value = currentValue;
    }

    // Changeover new MO select
    const changeoverNewMOSelect = document.getElementById('changeoverNewMO');
    if (changeoverNewMOSelect) {
        const currentValue = changeoverNewMOSelect.value;
        changeoverNewMOSelect.innerHTML = '<option value="">-- Pilih MO Baru --</option>';
        moList.forEach(mo => {
            if (mo.status !== 'finished') {
                const option = document.createElement('option');
                option.value = mo.mo_number;
                option.textContent = `${mo.mo_number} - ${mo.sku_name || ''} (${mo.status})`;
                option.dataset.sku = mo.sku_name || '';
                option.dataset.quantity = mo.quantity_target || '';
                changeoverNewMOSelect.appendChild(option);
            }
        });
        if (currentValue) changeoverNewMOSelect.value = currentValue;
    }
}

// Populate ongoing MO selects
function populateOngoingMOSelects() {
    // End production MO select
    const endMOSelect = document.getElementById('endMO');
    if (endMOSelect) {
        const currentValue = endMOSelect.value;
        endMOSelect.innerHTML = '<option value="">-- Pilih MO yang Sedang Berjalan --</option>';
        ongoingMOs.forEach(mo => {
            const option = document.createElement('option');
            option.value = mo.mo_number;
            option.textContent = `${mo.mo_number} - ${mo.sku_name || ''}`;
            option.dataset.sku = mo.sku_name || '';
            endMOSelect.appendChild(option);
        });
        if (currentValue) endMOSelect.value = currentValue;
    }

    // Changeover previous MO select
    const changeoverPreviousMOSelect = document.getElementById('changeoverPreviousMO');
    if (changeoverPreviousMOSelect) {
        const currentValue = changeoverPreviousMOSelect.value;
        changeoverPreviousMOSelect.innerHTML = '<option value="">-- Pilih MO yang Sedang Berjalan --</option>';
        ongoingMOs.forEach(mo => {
            const option = document.createElement('option');
            option.value = mo.mo_number;
            option.textContent = `${mo.mo_number} - ${mo.sku_name || ''}`;
            option.dataset.sku = mo.sku_name || '';
            changeoverPreviousMOSelect.appendChild(option);
        });
        if (currentValue) changeoverPreviousMOSelect.value = currentValue;
    }
}

// Handle MO selection in start production
function onMOSelect(moSelectId, skuInputId, quantityInputId, authInputId) {
    const select = document.getElementById(moSelectId);
    const skuInput = document.getElementById(skuInputId);
    const quantityInput = document.getElementById(quantityInputId);
    const authInput = authInputId ? document.getElementById(authInputId) : null;

    if (!select || !skuInput) return;

    const selectedOption = select.options[select.selectedIndex];
    if (selectedOption && selectedOption.value) {
        skuInput.value = selectedOption.dataset.sku || '';
        if (quantityInput) {
            quantityInput.value = selectedOption.dataset.quantity || '';
        }
    } else {
        skuInput.value = '';
        if (quantityInput) quantityInput.value = '';
    }
}

// Handle MO selection in end production
function onEndMOSelect(moSelectId, skuInputId) {
    const select = document.getElementById(moSelectId);
    const skuInput = document.getElementById(skuInputId);

    if (!select || !skuInput) return;

    const selectedOption = select.options[select.selectedIndex];
    if (selectedOption && selectedOption.value) {
        skuInput.value = selectedOption.dataset.sku || '';
    } else {
        skuInput.value = '';
    }
}

// Handle new MO selection in changeover
function onChangeoverNewMOSelect(moSelectId, skuInputId, quantityInputId) {
    const select = document.getElementById(moSelectId);
    const skuInput = document.getElementById(skuInputId);
    const quantityInput = document.getElementById(quantityInputId);

    if (!select || !skuInput) return;

    const selectedOption = select.options[select.selectedIndex];
    if (selectedOption && selectedOption.value) {
        skuInput.value = selectedOption.dataset.sku || '';
        if (quantityInput) {
            quantityInput.value = selectedOption.dataset.quantity || '';
        }
    } else {
        skuInput.value = '';
        if (quantityInput) quantityInput.value = '';
    }
}

// Load Production Instances
async function loadProductionInstances() {
    try {
        const response = await fetch('/api/production/instances?limit=50');
        const result = await response.json();
        
        if (result.success) {
            renderProductionInstances(result.data || []);
        }
    } catch (error) {
        console.error('Error loading production instances:', error);
        document.getElementById('instancesContent').innerHTML = 
            '<div class="error">Error: ' + error.message + '</div>';
    }
}

// Render Production Instances
function renderProductionInstances(instances) {
    const content = document.getElementById('instancesContent');
    
    if (!instances || instances.length === 0) {
        content.innerHTML = '<div class="empty">Tidak ada production instances</div>';
        return;
    }

    const html = `
        <table class="instances-table">
            <thead>
                <tr>
                    <th>Waktu</th>
                    <th>Tipe</th>
                    <th>MO Number</th>
                    <th>SKU</th>
                    <th>Leader</th>
                    <th>Details</th>
                </tr>
            </thead>
            <tbody>
                ${instances.map(inst => {
                    const time = formatLocalTime(inst.created_at);
                    const typeBadge = {
                        'start': '<span class="badge badge-primary">START</span>',
                        'changeover': '<span class="badge badge-warning">CHANGEOVER</span>',
                        'end': '<span class="badge badge-success">END</span>'
                    }[inst.instance_type] || inst.instance_type;

                    let details = '';
                    if (inst.instance_type === 'start') {
                        details = `Auth First: ${inst.authenticity_first || '-'}, Roll: ${inst.roll_number || '-'}`;
                    } else if (inst.instance_type === 'changeover') {
                        details = `From: ${inst.previous_mo_number || '-'}, Auth: ${inst.authenticity_initial || '-'}`;
                    } else if (inst.instance_type === 'end') {
                        details = `Auth Last: ${inst.authenticity_last || '-'}`;
                    }

                    return `
                        <tr>
                            <td>${time}</td>
                            <td>${typeBadge}</td>
                            <td>${inst.mo_number}</td>
                            <td>${inst.sku_name || '-'}</td>
                            <td>${inst.production_leader || '-'}</td>
                            <td>${details}</td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;

    content.innerHTML = html;
}

// Modal Functions
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
        
        // Reload data when opening modals
        if (modalId === 'changeoverModal') {
            loadCompletedProductions();
            loadOngoingMOs();
        } else if (modalId === 'startModal') {
            loadMOList();
        } else if (modalId === 'endModal') {
            loadOngoingMOs();
        }
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto';
        // Reset form
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
            // Reset roll number for start production
            if (modalId === 'startModal') {
                document.getElementById('startRoll').value = 1;
            }
            // Reset changeover form
            if (modalId === 'changeoverModal') {
                document.getElementById('previousInfoGroup').style.display = 'none';
                document.getElementById('rollsInfo').innerHTML = '';
                selectedPreviousMO = null;
            }
        }
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    if (event && event.target && event.target.classList && event.target.classList.contains('modal')) {
        event.target.style.display = 'none';
        document.body.style.overflow = 'auto';
    }
}

// Submit Start Production
async function submitStartProduction(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const moSelect = document.getElementById('startMO');
    const selectedOption = moSelect.options[moSelect.selectedIndex];
    
    const data = {
        production_leader: formData.get('production_leader'),
        mo_number: formData.get('mo_number'),
        sku_name: formData.get('sku_name'),
        authenticity_first: formData.get('authenticity_first'),
        roll_number: 1, // Always 1 for start
        quantity_target: formData.get('quantity_target') ? parseInt(formData.get('quantity_target')) : null,
        production_line: selectedOption ? selectedOption.dataset.productionLine : null
    };

    try {
        const response = await fetch('/api/production/start', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            showToast('Data mulai produksi berhasil dikirim!', 'success');
            closeModal('startModal');
            // Add delay to ensure database commit and data propagation
            setTimeout(() => {
                loadMOList(); // Refresh MO list
                loadOngoingMOs(); // Refresh ongoing MOs
                loadProductionInstances(); // Refresh instances
                loadCompletedProductions(); // Refresh completed productions for changeover dropdown
            }, 1500);
        } else {
            showToast('Error: ' + result.error, 'error');
        }
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Submit End Production
async function submitEndProduction(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const data = {
        production_leader: formData.get('production_leader') || null,
        mo_number: formData.get('mo_number'),
        sku_name: formData.get('sku_name') || null,
        authenticity_last: formData.get('authenticity_last'),
        roll_number: formData.get('roll_number') ? parseInt(formData.get('roll_number')) : null
    };

    try {
        const response = await fetch('/api/production/end', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            showToast('Data akhir produksi berhasil dikirim!', 'success');
            closeModal('endModal');
            // Add delay to ensure database commit and data propagation
            setTimeout(() => {
                loadMOList(); // Refresh MO list
                loadOngoingMOs(); // Refresh ongoing MOs
                loadProductionInstances(); // Refresh instances
            }, 1500);
        } else {
            showToast('Error: ' + result.error, 'error');
        }
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Load completed productions for changeover dropdown
async function loadCompletedProductions() {
    try {
        const response = await fetch('/api/production/completed?limit=100');
        const result = await response.json();
        
        if (result.success) {
            completedProductions = result.data;
            const select = document.getElementById('changeoverPreviousMO');
            if (select) {
                select.innerHTML = '<option value="">-- Pilih MO Number --</option>';
                result.data.forEach(prod => {
                    const option = document.createElement('option');
                    option.value = prod.mo_number;
                    // Show different text for completed vs active productions
                    const statusText = prod.authenticity_last 
                        ? `(Roll: ${prod.total_rolls_used || 1}, Last Auth: ${prod.authenticity_last})`
                        : `(Roll: ${prod.total_rolls_used || 1}, Active - Belum Selesai)`;
                    option.textContent = `${prod.mo_number} - ${prod.sku_name} ${statusText}`;
                    option.dataset.sku = prod.sku_name;
                    option.dataset.lastAuth = prod.authenticity_last || '';
                    option.dataset.totalRolls = prod.total_rolls_used || 1;
                    select.appendChild(option);
                });
            }
        }
    } catch (error) {
        console.error('Error loading completed productions:', error);
    }
}

// Load previous production info when MO is selected
async function loadPreviousProductionInfo() {
    const select = document.getElementById('changeoverPreviousMO');
    const previousMO = select.value;
    
    if (!previousMO) {
        document.getElementById('previousInfoGroup').style.display = 'none';
        document.getElementById('changeoverAuth').value = '';
        document.getElementById('rollsInfo').innerHTML = '';
        selectedPreviousMO = null;
        return;
    }
    
    selectedPreviousMO = previousMO;
    
    // Get MO info from cache
    const moInfo = ongoingMOs.find(mo => mo.mo_number === previousMO);
    if (moInfo) {
        document.getElementById('previousInfo').innerHTML = `
            <strong>MO:</strong> ${previousMO}<br>
            <strong>SKU:</strong> ${moInfo.sku_name || '-'}<br>
            <strong>Line:</strong> ${moInfo.production_line || '-'}
        `;
        document.getElementById('previousInfoGroup').style.display = 'block';
    }
    
    try {
        const response = await fetch(`/api/production/last-authenticity/${previousMO}`);
        
        if (!response.ok) {
            if (response.status === 404) {
                // MO not found - might be a new production that hasn't been saved yet
                const selectedOption = select.options[select.selectedIndex];
                const previousSKU = selectedOption.dataset.sku;
                const lastAuth = selectedOption.dataset.lastAuth;
                
                if (lastAuth) {
                    // Use data from dropdown if available
                    document.getElementById('previousInfo').innerHTML = `
                        <strong>MO:</strong> ${previousMO}<br>
                        <strong>SKU:</strong> ${previousSKU}<br>
                        <strong>Authenticity Terakhir:</strong> ${lastAuth || 'N/A'}<br>
                        <strong>Status:</strong> Produksi Aktif (Belum Selesai)
                    `;
                    document.getElementById('previousInfoGroup').style.display = 'block';
                    document.getElementById('changeoverAuth').value = lastAuth || '';
                    document.getElementById('rollsInfo').innerHTML = '';
                } else {
                    showToast('Data produksi untuk MO ini belum tersedia. Silakan refresh halaman.', 'warning');
                }
                return;
            }
            throw new Error(`HTTP ${response.status}`);
        }
        
        const result = await response.json();
        
        if (result.success) {
            const data = result.data;
            const selectedOption = select.options[select.selectedIndex];
            const previousSKU = selectedOption.dataset.sku;
            
            // Show previous info
            document.getElementById('previousInfo').innerHTML = `
                <strong>MO:</strong> ${previousMO}<br>
                <strong>SKU:</strong> ${previousSKU}<br>
                <strong>Authenticity Terakhir:</strong> ${data.last_authenticity_code}<br>
                <strong>Roll Terakhir:</strong> ${data.last_roll_number}<br>
                <strong>Total Rolls Digunakan:</strong> ${data.all_rolls_used.length} (${data.all_rolls_used.join(', ')})
            `;
            document.getElementById('previousInfoGroup').style.display = 'block';
            
            // Auto-fill authenticity initial
            document.getElementById('changeoverAuth').value = data.last_authenticity_code;
            
            // Show rolls info
            if (data.all_rolls_used.length > 1) {
                document.getElementById('rollsInfo').innerHTML = `
                    <strong>⚠️ Perhatian:</strong> Produksi sebelumnya menggunakan ${data.all_rolls_used.length} roll: ${data.all_rolls_used.join(', ')}. 
                    Pilih roll number yang sesuai untuk changeover ini.
                `;
                document.getElementById('rollHelpText').textContent = 
                    `Produksi sebelumnya menggunakan roll: ${data.all_rolls_used.join(', ')}. Pilih roll yang akan digunakan untuk produksi baru.`;
            } else {
                document.getElementById('rollsInfo').innerHTML = `
                    Produksi sebelumnya menggunakan 1 roll (${data.all_rolls_used[0]}). 
                    Untuk changeover, biasanya mulai dari roll 1 atau roll berikutnya.
                `;
                document.getElementById('rollHelpText').textContent = 
                    'Masukkan roll number yang akan digunakan untuk produksi baru.';
            }
        } else {
            showToast('Error: ' + result.error, 'error');
        }
    } catch (error) {
        showToast('Error loading production info: ' + error.message, 'error');
    }
}

// Load last authenticity code manually
async function loadLastAuthenticity() {
    const previousMO = document.getElementById('changeoverPreviousMO').value;
    
    if (!previousMO) {
        showToast('Pilih MO number sebelumnya terlebih dahulu', 'error');
        return;
    }
    
    await loadPreviousProductionInfo();
    showToast('Authenticity code diperbarui', 'success');
}

// Submit Changeover - Optimized
async function submitChangeover(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const previousMO = formData.get('previous_mo_number');
    const newMO = formData.get('new_mo_number');
    
    // Validation
    if (previousMO === newMO) {
        showToast('MO number baru harus berbeda dari MO number sebelumnya!', 'error');
        return;
    }
    
    const data = {
        previous_mo_number: previousMO,
        new_mo_number: newMO,
        new_sku_name: formData.get('new_sku_name'),
        authenticity_initial: formData.get('authenticity_initial'),
        roll_number: parseInt(formData.get('roll_number')),
        production_leader: formData.get('production_leader') || null
    };

    // Validate authenticity initial
    if (!data.authenticity_initial) {
        showToast('Authenticity initial tidak boleh kosong. Pilih MO number sebelumnya terlebih dahulu.', 'error');
        return;
    }

    try {
        showToast('Memproses changeover...', 'info');
        
        const response = await fetch('/api/production/changeover', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (result.success) {
            showToast('Changeover berhasil! Produksi baru telah dimulai.', 'success');
            closeModal('changeoverModal');
            // Add delay to ensure database commit and data propagation
            setTimeout(() => {
                loadMOList(); // Refresh MO list
                loadOngoingMOs(); // Refresh ongoing MOs
                loadProductionInstances(); // Refresh instances
                loadCompletedProductions(); // Refresh completed productions list
            }, 1500);
        } else {
            showToast('Error: ' + (result.error || 'Unknown error'), 'error');
        }
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Format time to local time (WIB - UTC+7) - Used by production instances
function formatLocalTime(timestamp) {
    if (!timestamp) return '-';
    
    // Handle Date object or string
    let date;
    if (timestamp instanceof Date) {
        date = timestamp;
    } else if (typeof timestamp === 'string') {
        date = new Date(timestamp);
    } else {
        // Try to convert
        date = new Date(timestamp);
    }
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
        console.warn('Invalid timestamp:', timestamp);
        return '-';
    }
    
    // Format directly in WIB timezone
    return date.toLocaleTimeString('id-ID', { 
        hour: '2-digit', 
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'Asia/Jakarta'
    });
}

// Removed: History functions (loadHistoryByDate, loadHistoryByType, showTypeSelector, viewDayDetail)
// History section has been removed from UI as per requirement

// Toast Notification
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    if (toast) {
        toast.textContent = message;
        toast.className = `toast ${type} show`;
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// ============================================
// MO Search and Auto-fill Functions
// ============================================

// Search MO with debounce
async function searchMO(moInputId, skuInputId, authInputId) {
    const moInput = document.getElementById(moInputId);
    const suggestionsId = moInputId + 'Suggestions';
    const suggestionsDiv = document.getElementById(suggestionsId);
    
    if (!moInput || !suggestionsDiv) return;
    
    const keyword = moInput.value.trim();
    
    // Clear previous timeout
    if (moSearchTimeout) {
        clearTimeout(moSearchTimeout);
    }
    
    // Hide suggestions if empty
    if (keyword.length === 0) {
        suggestionsDiv.style.display = 'none';
        return;
    }
    
    // Show loading
    suggestionsDiv.innerHTML = '<div class="loading">🔍 Mencari MO...</div>';
    suggestionsDiv.style.display = 'block';
    
    // Debounce search (wait 300ms after user stops typing)
    moSearchTimeout = setTimeout(async () => {
        try {
            const response = await fetch(`/api/warehouse/search-mo?q=${encodeURIComponent(keyword)}&limit=10`);
            const result = await response.json();
            
            if (result.success && result.data && result.data.length > 0) {
                currentMOSuggestions = result.data;
                renderMOSuggestions(suggestionsId, result.data, moInputId, skuInputId, authInputId);
            } else {
                let errorMsg = 'Tidak ada MO ditemukan';
                if (result.error) {
                    errorMsg = result.error;
                } else if (result.message) {
                    errorMsg = result.message;
                }
                suggestionsDiv.innerHTML = `<div class="no-results">${errorMsg}</div>`;
            }
        } catch (error) {
            console.error('Error searching MO:', error);
            suggestionsDiv.innerHTML = '<div class="no-results">Error: ' + error.message + '</div>';
        }
    }, 300);
}

// Render MO suggestions
function renderMOSuggestions(suggestionsId, moList, moInputId, skuInputId, authInputId) {
    const suggestionsDiv = document.getElementById(suggestionsId);
    if (!suggestionsDiv) return;
    
    if (moList.length === 0) {
        suggestionsDiv.innerHTML = '<div class="no-results">Tidak ada MO ditemukan</div>';
        return;
    }
    
    suggestionsDiv.innerHTML = moList.map((mo, index) => {
        return `
            <div class="suggestion-item" onclick="selectMO('${moInputId}', '${skuInputId}', '${authInputId}', ${index})">
                <div class="mo-number">${mo.mo_number}</div>
                <div class="mo-sku">SKU: ${mo.sku_name || 'N/A'}</div>
                <div class="mo-details">Vendor: ${mo.vendor_name || 'N/A'} | Date: ${mo.delivery_date || 'N/A'}</div>
            </div>
        `;
    }).join('');
    
    suggestionsDiv.style.display = 'block';
}

// Select MO and auto-fill SKU
async function selectMO(moInputId, skuInputId, authInputId, suggestionIndex) {
    const moInput = document.getElementById(moInputId);
    const skuInput = document.getElementById(skuInputId);
    const authInput = authInputId ? document.getElementById(authInputId) : null;
    const suggestionsId = moInputId + 'Suggestions';
    const suggestionsDiv = document.getElementById(suggestionsId);
    
    if (!moInput || !skuInput || !currentMOSuggestions[suggestionIndex]) return;
    
    const selectedMO = currentMOSuggestions[suggestionIndex];
    
    // Set MO number
    moInput.value = selectedMO.mo_number;
    
    // Hide suggestions
    if (suggestionsDiv) {
        suggestionsDiv.style.display = 'none';
    }
    
    // Get full MO details to get SKU
    try {
        const response = await fetch(`/api/warehouse/mo/${encodeURIComponent(selectedMO.mo_number)}`);
        const result = await response.json();
        
        if (result.success && result.data) {
            // Auto-fill SKU
            skuInput.value = result.data.sku_name || selectedMO.sku_name || '';
            
            // Auto-fill authenticity start if available and input exists
            if (authInput && result.data.authenticity_start) {
                authInput.value = result.data.authenticity_start;
            }
            
            showToast('MO dan SKU berhasil diisi otomatis', 'success');
        } else {
            // Fallback to suggestion data
            skuInput.value = selectedMO.sku_name || '';
            const errorMsg = result.message || result.error || 'Detail tidak ditemukan';
            showToast(`MO dipilih, tetapi ${errorMsg}`, 'warning');
        }
    } catch (error) {
        console.error('Error getting MO details:', error);
        // Fallback to suggestion data
        skuInput.value = selectedMO.sku_name || '';
        showToast('MO dipilih, tetapi terjadi error saat mengambil detail', 'warning');
    }
}

// Load MO list for today
async function loadMOList(moInputId, skuInputId, authInputId) {
    const moInput = document.getElementById(moInputId);
    const suggestionsId = moInputId + 'Suggestions';
    const suggestionsDiv = document.getElementById(suggestionsId);
    
    if (!moInput || !suggestionsDiv) return;
    
    try {
        showToast('Memuat daftar MO...', 'info');
        
        // Get today's date
        const today = new Date().toISOString().split('T')[0];
        const response = await fetch(`/api/warehouse/mo-list?date=${today}`);
        const result = await response.json();
        
        if (result.success && result.data && result.data.length > 0) {
            currentMOSuggestions = result.data;
            renderMOSuggestions(suggestionsId, result.data, moInputId, skuInputId, authInputId);
            suggestionsDiv.style.display = 'block';
            showToast(`Ditemukan ${result.data.length} MO untuk hari ini`, 'success');
        } else {
            suggestionsDiv.innerHTML = '<div class="no-results">Tidak ada MO ditemukan untuk hari ini</div>';
            suggestionsDiv.style.display = 'block';
            showToast('Tidak ada MO ditemukan untuk hari ini', 'warning');
        }
    } catch (error) {
        console.error('Error loading MO list:', error);
        showToast('Error: ' + error.message, 'error');
        if (suggestionsDiv) {
            suggestionsDiv.innerHTML = '<div class="no-results">Error memuat daftar MO</div>';
            suggestionsDiv.style.display = 'block';
        }
    }
}

// Close suggestions when clicking outside
document.addEventListener('click', function(event) {
    if (!event.target.closest('.suggestions-dropdown') && 
        !event.target.closest('input[oninput*="searchMO"]')) {
        document.querySelectorAll('.suggestions-dropdown').forEach(div => {
            div.style.display = 'none';
        });
    }
});

