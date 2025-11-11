// Set default dates (last 30 days)
document.addEventListener('DOMContentLoaded', () => {
    // Set default date range: 7 days backward from today (to match dummy data)
    const endDate = new Date();
    endDate.setHours(0, 0, 0, 0);
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 7); // 7 days backward

    document.getElementById('endDate').value = endDate.toISOString().split('T')[0];
    document.getElementById('startDate').value = startDate.toISOString().split('T')[0];
    
    console.log('[UI] Default date range set:', startDate.toISOString().split('T')[0], 'to', endDate.toISOString().split('T')[0]);

    // Load initial data
    loadAnalysis();
});

// Switch tabs
function switchTab(tabName, element) {
    // Hide all tabs
    document.querySelectorAll('.analisis-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.analisis-tab').forEach(tab => {
        tab.classList.remove('active');
    });

    // Show selected tab
    document.getElementById(tabName + 'Tab').classList.add('active');
    if (element) {
        element.classList.add('active');
    } else {
        // Find the button that was clicked
        document.querySelectorAll('.analisis-tab').forEach(btn => {
            if (btn.textContent.includes(tabName === 'overview' ? 'Overview' : tabName === 'loss' ? 'Loss Tracking' : 'Trace')) {
                btn.classList.add('active');
            }
        });
    }

    // Load data for the tab if needed
    if (tabName === 'overview') {
        loadOverview();
    } else if (tabName === 'loss') {
        loadLossTracking();
    } else if (tabName === 'trace') {
        // Don't auto-load, wait for user input
    } else if (tabName === 'data') {
        switchDataTable(); // Show the correct table based on selection
        // Don't auto-load, wait for user to click "Muat Data"
    } else if (tabName === 'authenticity') {
        setupAuthenticityTab();
    }
}

// Setup Authenticity Tab
function setupAuthenticityTab() {
    const queryType = document.getElementById('authenticityQueryType');
    const inputGroup = document.getElementById('authenticityInputGroup');
    const inputLabel = document.getElementById('authenticityInputLabel');
    const sourceGroup = document.getElementById('authenticitySourceGroup');
    const input = document.getElementById('authenticityInput');

    // Update input label and placeholder based on query type
    queryType.addEventListener('change', () => {
        const type = queryType.value;
        if (type === 'marketing_id') {
            inputLabel.textContent = 'Marketing ID';
            input.placeholder = 'Enter Marketing ID (e.g., FBAS77558981)';
            input.type = 'text';
            sourceGroup.style.display = 'block';
        } else if (type === 'serial') {
            inputLabel.textContent = 'Serial';
            input.placeholder = 'Enter Serial Number (e.g., 1300300624)';
            input.type = 'text';
            sourceGroup.style.display = 'none';
        } else if (type === 'delivery_date') {
            inputLabel.textContent = 'Delivery Date';
            input.placeholder = 'YYYY-MM-DD (e.g., 2023-05-20)';
            input.type = 'date';
            sourceGroup.style.display = 'none';
        } else if (type === 'repacking') {
            inputLabel.textContent = 'Authenticity ID';
            input.placeholder = 'Enter Authenticity ID (e.g., 01024585539)';
            input.type = 'text';
            sourceGroup.style.display = 'block';
            document.getElementById('authenticitySource').value = 'CRM';
        }
    });
}

// Query Authenticity API
async function queryAuthenticityAPI() {
    const queryType = document.getElementById('authenticityQueryType').value;
    const input = document.getElementById('authenticityInput').value;
    const limit = document.getElementById('authenticityLimit').value;
    const page = document.getElementById('authenticityPage').value;
    const source = document.getElementById('authenticitySource').value;
    const resultDiv = document.getElementById('authenticityResult');
    const resultContent = document.getElementById('authenticityResultContent');

    if (!input) {
        showToast('Please enter a value for the query', 'error');
        return;
    }

    try {
        showLoading('Querying API...');
        resultDiv.style.display = 'none';

        let url = '/api/authenticity/vendor?';
        if (queryType === 'repacking') {
            url = `/api/authenticity/repacking?authenticity_id=${encodeURIComponent(input)}`;
            if (source) {
                url += `&source=${encodeURIComponent(source)}`;
            }
        } else {
            url += `${queryType}=${encodeURIComponent(input)}`;
            url += `&limit=${limit}&page=${page}`;
            if (source && (queryType === 'marketing_id' || queryType === 'repacking')) {
                url += `&source=${encodeURIComponent(source)}`;
            }
        }

        const response = await fetch(url);
        const result = await response.json();

        hideLoading();

        if (result.success) {
            displayAuthenticityResult(result.data, queryType);
            resultDiv.style.display = 'block';
        } else {
            showToast('Error: ' + (result.error || 'Unknown error'), 'error');
        }
    } catch (error) {
        hideLoading();
        console.error('Error querying authenticity API:', error);
        showToast('Error: ' + error.message, 'error');
    }
}

// Display Authenticity Result
function displayAuthenticityResult(data, queryType) {
    const resultContent = document.getElementById('authenticityResultContent');
    
    if (!data || (Array.isArray(data) && data.length === 0)) {
        resultContent.innerHTML = '<p>No data found</p>';
        return;
    }

    let html = '<table class="data-table"><thead><tr>';
    
    if (queryType === 'repacking') {
        // Repacking data structure
        html += '<th>Repacking ID</th><th>Authenticity ID</th><th>Original</th><th>New</th><th>Status</th><th>Created At</th>';
        html += '</tr></thead><tbody>';
        
        const repacking = Array.isArray(data) ? data[0] : data;
        html += `<tr>
            <td>${repacking.repacking_id || '-'}</td>
            <td>${repacking.authenticity_id || '-'}</td>
            <td>${repacking.original_authenticity || '-'}</td>
            <td>${repacking.new_authenticity || '-'}</td>
            <td>${repacking.status || '-'}</td>
            <td>${repacking.created_at || '-'}</td>
        </tr>`;
    } else {
        // Vendor data structure
        const vendors = Array.isArray(data) ? data : (data.data || []);
        if (vendors.length === 0) {
            resultContent.innerHTML = '<p>No vendor data found</p>';
            return;
        }

        // Get all unique keys from the first vendor
        const firstVendor = vendors[0];
        const keys = Object.keys(firstVendor);
        
        keys.forEach(key => {
            html += `<th>${key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</th>`;
        });
        html += '</tr></thead><tbody>';

        vendors.forEach(vendor => {
            html += '<tr>';
            keys.forEach(key => {
                html += `<td>${vendor[key] || '-'}</td>`;
            });
            html += '</tr>';
        });
    }

    html += '</tbody></table>';
    resultContent.innerHTML = html;
}

// Test Authenticity Connection
async function testAuthenticityConnection() {
    try {
        showLoading('Testing connection...');
        const response = await fetch('/api/authenticity/test-connection');
        const result = await response.json();
        hideLoading();

        if (result.success) {
            showToast('Connection successful! ' + result.message, 'success');
        } else {
            showToast('Connection failed: ' + (result.error || result.message), 'error');
        }
    } catch (error) {
        hideLoading();
        console.error('Error testing connection:', error);
        showToast('Error: ' + error.message, 'error');
    }
}

// Reset filters
function resetFilters() {
    // Set default date range: 7 days backward from today (to match dummy data)
    const endDate = new Date();
    endDate.setHours(0, 0, 0, 0);
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 7); // 7 days backward

    document.getElementById('endDate').value = endDate.toISOString().split('T')[0];
    document.getElementById('startDate').value = startDate.toISOString().split('T')[0];
    
    console.log('[UI] Default date range set:', startDate.toISOString().split('T')[0], 'to', endDate.toISOString().split('T')[0]);
    loadAnalysis();
}

// Load all analysis
async function loadAnalysis() {
    showLoading(true);
    hideError();

    try {
        // Get active tab
        const activeTab = document.querySelector('.analisis-tab.active');
        let tabName = 'overview'; // default
        
        if (activeTab) {
            const tabText = activeTab.textContent.toLowerCase();
            if (tabText.includes('loss tracking')) {
                tabName = 'loss';
            } else if (tabText.includes('trace')) {
                tabName = 'trace';
            } else {
                tabName = 'overview';
            }
        }
        
        // Load data based on active tab
        if (tabName === 'overview') {
            await loadOverview();
        } else if (tabName === 'loss') {
            await loadLossTracking();
        } else if (tabName === 'trace') {
            // Don't auto-load trace, wait for user input
            showLoading(false);
            return;
        } else if (tabName === 'data') {
            await loadDataTable();
        }
    } catch (error) {
        showError('Gagal memuat data analisis: ' + error.message);
    } finally {
        showLoading(false);
    }
}

// Load Overview
async function loadOverview() {
    try {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;

        if (!startDate || !endDate) {
            throw new Error('Tanggal mulai dan tanggal akhir harus diisi');
        }

        const response = await fetch(`/api/analysis/production?start_date=${startDate}&end_date=${endDate}`);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
            throw new Error(errorData.error || `HTTP ${response.status}`);
        }
        
        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error || 'Failed to load overview data');
        }

        const data = result.data || [];
        
        // Calculate totals
        // For totalLeaders, we need to get the maximum number of unique leaders per day
        // since each day's total_leaders already represents unique leaders for that day
        // The "Total Leaders" in summary should show the maximum concurrent leaders in a single day
        const totals = {
            totalDays: data.length,
            totalMO: data.reduce((sum, item) => sum + (parseInt(item.total_mo) || 0), 0),
            totalLeaders: Math.max(...data.map(item => parseInt(item.total_leaders) || 0), 0),
            totalStart: data.reduce((sum, item) => sum + (parseInt(item.total_start) || 0), 0),
            totalEnd: data.reduce((sum, item) => sum + (parseInt(item.total_end) || 0), 0),
            totalChangeover: data.reduce((sum, item) => sum + (parseInt(item.total_changeover) || 0), 0)
        };

        // Render metrics
        const metricsHtml = `
            <div class="metric-item">
                <div class="metric-item-label">Total Hari</div>
                <div class="metric-item-value">${totals.totalDays}</div>
            </div>
            <div class="metric-item">
                <div class="metric-item-label">Total MO</div>
                <div class="metric-item-value">${totals.totalMO}</div>
            </div>
            <div class="metric-item">
                <div class="metric-item-label">Total Leaders</div>
                <div class="metric-item-value">${totals.totalLeaders}</div>
            </div>
            <div class="metric-item">
                <div class="metric-item-label">Total Start</div>
                <div class="metric-item-value">${totals.totalStart}</div>
            </div>
            <div class="metric-item">
                <div class="metric-item-label">Total End</div>
                <div class="metric-item-value">${totals.totalEnd}</div>
            </div>
            <div class="metric-item">
                <div class="metric-item-label">Total Changeover</div>
                <div class="metric-item-value">${totals.totalChangeover}</div>
            </div>
        `;
        document.getElementById('overviewMetrics').innerHTML = metricsHtml;

        // Render table
        const tableBody = document.getElementById('overviewTableBody');
        tableBody.innerHTML = data.map(item => `
            <tr>
                <td>${formatDate(item.production_date)}</td>
                <td>${item.total_mo || 0}</td>
                <td>${item.total_leaders || 0}</td>
                <td>${item.total_start || 0}</td>
                <td>${item.total_end || 0}</td>
                <td>${item.total_changeover || 0}</td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading overview:', error);
        showError('Gagal memuat data overview: ' + error.message);
        const tableBody = document.getElementById('overviewTableBody');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 40px; color: #c33;">Error: ' + error.message + '</td></tr>';
        }
    }
}

// Helper functions
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function formatDateTime(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    // Convert to WIB (UTC+7)
    const wibOffset = 7 * 60 * 60 * 1000;
    const wibDate = new Date(date.getTime() + wibOffset);
    
    return wibDate.toLocaleString('id-ID', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'UTC'
    });
}

function formatNumber(num, decimals = 0) {
    if (num === null || num === undefined) return '0';
    return parseFloat(num).toFixed(decimals);
}

function showLoading(show) {
    document.getElementById('loadingIndicator').style.display = show ? 'block' : 'none';
}

function showError(message) {
    const errorContainer = document.getElementById('errorContainer');
    errorContainer.innerHTML = `<div class="error-message">${message}</div>`;
    errorContainer.style.display = 'block';
}

function hideError() {
    document.getElementById('errorContainer').style.display = 'none';
}

// Loss Tracking Functions

// Sync Master Vendor
async function syncMasterVendor() {
    try {
        showLoading(true);
        const response = await fetch('/api/loss-tracking/sync-master-vendor', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        const result = await response.json();
        
        if (result.success) {
            alert(`✅ Sync berhasil! ${result.data.synced} record disinkronkan.`);
            loadLossTracking();
        } else {
            throw new Error(result.error || 'Sync gagal');
        }
    } catch (error) {
        console.error('Error syncing master vendor:', error);
        alert('❌ Error: ' + error.message);
    } finally {
        showLoading(false);
    }
}

// Generate Input Production Auth
async function generateInputProd() {
    try {
        const productionDate = prompt('Masukkan tanggal produksi (YYYY-MM-DD):');
        if (!productionDate) return;

        showLoading(true);
        const response = await fetch('/api/loss-tracking/generate-input-prod', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ production_date: productionDate })
        });
        const result = await response.json();
        
        if (result.success) {
            alert(`✅ Generate berhasil! ${result.data.generated} record dibuat.`);
            loadLossTracking();
        } else {
            throw new Error(result.error || 'Generate gagal');
        }
    } catch (error) {
        console.error('Error generating input prod:', error);
        alert('❌ Error: ' + error.message);
    } finally {
        showLoading(false);
    }
}

// Calculate All Loss
async function calculateAllLoss() {
    try {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;
        
        if (!startDate || !endDate) {
            alert('⚠️ Pilih tanggal terlebih dahulu!');
            return;
        }

        if (!confirm('Apakah Anda yakin ingin menghitung loss tracking untuk semua MO dalam periode ini?')) {
            return;
        }

        showLoading(true);
        
        // Generate input_prod_auth for all dates in range
        const dates = getDatesBetween(startDate, endDate);
        let generated = 0;
        for (const date of dates) {
            try {
                const response = await fetch('/api/loss-tracking/generate-input-prod', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ production_date: date })
                });
                const result = await response.json();
                if (result.success) {
                    generated += result.data.generated || 0;
                }
            } catch (e) {
                console.warn(`Failed to generate for ${date}:`, e);
            }
        }

        // Get production analysis to get MO list
        const prodResponse = await fetch(`/api/analysis/production?start_date=${startDate}&end_date=${endDate}`);
        const prodResult = await prodResponse.json();
        
        if (!prodResult.success) {
            throw new Error(prodResult.error || 'Failed to get production data');
        }

        // Get MO list from production data
        const moList = [];
        for (const dateData of prodResult.data || []) {
            const date = dateData.production_date;
            try {
                const moResponse = await fetch(`/api/loss-tracking/mo-list/${date}`);
                const moResult = await moResponse.json();
                if (moResult.success) {
                    for (const mo of moResult.data || []) {
                        if (!moList.find(m => m.mo_number === mo.mo_number && m.date === date)) {
                            moList.push({
                                mo_number: mo.mo_number,
                                date: date
                            });
                        }
                    }
                }
            } catch (e) {
                console.warn(`Failed to get MO list for ${date}:`, e);
            }
        }

        // Calculate loss for each MO
        let calculated = 0;
        let failed = 0;
        for (const item of moList) {
            try {
                console.log(`[UI] Calculating loss for MO: ${item.mo_number}, Date: ${item.date}`);
                const response = await fetch('/api/loss-tracking/calculate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        mo_number: item.mo_number,
                        production_date: item.date
                    })
                });
                
                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
                    throw new Error(errorData.error || `HTTP ${response.status}`);
                }
                
                const result = await response.json();
                if (result.success) {
                    calculated++;
                    console.log(`[UI] Successfully calculated for MO: ${item.mo_number}`);
                } else {
                    failed++;
                    console.warn(`[UI] Failed to calculate for ${item.mo_number}:`, result.error);
                }
            } catch (e) {
                failed++;
                console.error(`[UI] Error calculating for ${item.mo_number}:`, e);
            }
        }
        
        if (failed > 0) {
            console.warn(`[UI] ${failed} MOs failed to calculate`);
        }

        const message = `✅ Perhitungan selesai!\n- ${generated} input production auth di-generate\n- ${calculated} MO telah dihitung loss tracking-nya.${failed > 0 ? `\n- ⚠️ ${failed} MO gagal dihitung` : ''}`;
        alert(message);
        loadLossTracking();
    } catch (error) {
        console.error('Error calculating loss:', error);
        alert('❌ Error: ' + error.message);
    } finally {
        showLoading(false);
    }
}

// Load Loss Tracking (Grouped by Day)
async function loadLossTracking() {
    try {
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;

        if (!startDate || !endDate) {
            throw new Error('Tanggal mulai dan tanggal akhir harus diisi');
        }

        const response = await fetch(`/api/loss-tracking/results?start_date=${startDate}&end_date=${endDate}`);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
            throw new Error(errorData.error || `HTTP ${response.status}`);
        }
        
        const result = await response.json();

        if (!result.success) {
            throw new Error(result.error || 'Failed to load loss tracking data');
        }

        const data = result.data || [];
        const container = document.getElementById('lossTrackingContainer');
        
        if (data.length === 0) {
            container.innerHTML = '<div style="text-align: center; padding: 60px; color: #666; background: white; border-radius: 12px;">Tidak ada data loss tracking untuk periode yang dipilih</div>';
            return;
        }

        // Group data by production_date
        const groupedByDate = {};
        for (const item of data) {
            // Normalize date format (handle both Date objects and strings)
            let date = item.production_date;
            if (date instanceof Date) {
                date = date.toISOString().split('T')[0];
            } else if (typeof date === 'string') {
                date = date.split('T')[0]; // Remove time part if present
            }
            
            if (!groupedByDate[date]) {
                groupedByDate[date] = [];
            }
            groupedByDate[date].push(item);
        }

        // Sort dates descending
        const sortedDates = Object.keys(groupedByDate).sort((a, b) => new Date(b) - new Date(a));

        // Render grouped data
        container.innerHTML = sortedDates.map(date => {
            const dayData = groupedByDate[date];
            const dayTotalMO = dayData.length;
            const dayTotalLoss = dayData.reduce((sum, item) => sum + (parseFloat(item.total_loss) || 0), 0);
            const dayTotalLossPercent = dayData.reduce((sum, item) => sum + (parseFloat(item.loss_percentage) || 0), 0) / dayData.length;

            return `
                <div class="loss-day-card">
                    <div class="loss-day-header">
                        <div>
                            <div style="font-size: 20px;">📅 ${formatDate(date)}</div>
                            <div style="font-size: 13px; opacity: 0.9; margin-top: 5px;">
                                ${dayTotalMO} MO • Total Loss: ${formatNumber(dayTotalLoss, 0)} • Avg Loss: ${formatNumber(dayTotalLossPercent, 2)}%
                            </div>
                        </div>
                    </div>
                    <div class="loss-day-content">
                        ${dayData.map(item => renderLossMOCard(item)).join('')}
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading loss tracking:', error);
        showError('Gagal memuat data loss tracking: ' + error.message);
        const container = document.getElementById('lossTrackingContainer');
        if (container) {
            container.innerHTML = '<div style="text-align: center; padding: 40px; color: #c33; background: #fee; border-radius: 12px;">Error: ' + error.message + '</div>';
        }
    }
}

// Render Loss MO Card
function renderLossMOCard(item) {
    const lossVendorColor = item.loss_vendor_scan > 0 ? 'negative' : 'positive';
    const lossInputColor = item.loss_input_prod > 0 ? 'negative' : 'positive';
    const lossFinalColor = item.loss_final_scan > 0 ? 'negative' : 'positive';
    const totalLossColor = item.total_loss > 0 ? 'negative' : 'positive';
    const lossPercentColor = parseFloat(item.loss_percentage) > 0 ? 'negative' : 'positive';

    // Normalize production_date for onclick
    let prodDate = item.production_date;
    if (prodDate instanceof Date) {
        prodDate = prodDate.toISOString().split('T')[0];
    } else if (typeof prodDate === 'string') {
        prodDate = prodDate.split('T')[0];
    }
    
    // Escape single quotes for onclick
    const moNumberEscaped = (item.manufacturing_order_id || '').replace(/'/g, "\\'");
    const prodDateEscaped = (prodDate || '').replace(/'/g, "\\'");

    return `
        <div class="loss-mo-card">
            <div class="loss-mo-header">
                <div>
                    <div class="loss-mo-title">${item.manufacturing_order_id || '-'}</div>
                    <div class="loss-mo-sku">SKU: ${item.sku_name || '-'} • Leader: ${item.production_leader || '-'}</div>
                </div>
                <div class="loss-mo-actions">
                    <button class="btn-small" onclick="calculateSingleLoss('${moNumberEscaped}', '${prodDateEscaped}')">🔄 Recalculate</button>
                </div>
            </div>
            
            <div class="loss-details-grid">
                <div class="loss-detail-item">
                    <div class="loss-detail-label">Master Vendor Qty</div>
                    <div class="loss-detail-value">${formatNumber(item.master_vendor_qty || 0, 0)}</div>
                </div>
                <div class="loss-detail-item">
                    <div class="loss-detail-label">Input Production Qty</div>
                    <div class="loss-detail-value">${formatNumber(item.input_prod_qty || 0, 0)}</div>
                </div>
                <div class="loss-detail-item">
                    <div class="loss-detail-label">Vendor Scan Qty</div>
                    <div class="loss-detail-value">${formatNumber(item.vendor_scan_qty || 0, 0)}</div>
                </div>
                <div class="loss-detail-item">
                    <div class="loss-detail-label">Final Scan Qty</div>
                    <div class="loss-detail-value">${formatNumber(item.final_scan_qty || 0, 0)}</div>
                </div>
            </div>

            <table class="loss-table-mini">
                <thead>
                    <tr>
                        <th>Loss Type</th>
                        <th>Quantity</th>
                        <th>Percentage</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>Loss Vendor Scan</td>
                        <td class="loss-detail-value ${lossVendorColor}">${formatNumber(item.loss_vendor_scan || 0, 0)}</td>
                        <td>-</td>
                    </tr>
                    <tr>
                        <td>Loss Input Production</td>
                        <td class="loss-detail-value ${lossInputColor}">${formatNumber(item.loss_input_prod || 0, 0)}</td>
                        <td>-</td>
                    </tr>
                    <tr>
                        <td>Loss Final Scan</td>
                        <td class="loss-detail-value ${lossFinalColor}">${formatNumber(item.loss_final_scan || 0, 0)}</td>
                        <td>-</td>
                    </tr>
                    <tr style="font-weight: bold; background: #f8f9fa;">
                        <td>Total Loss</td>
                        <td class="loss-detail-value ${totalLossColor}">${formatNumber(item.total_loss || 0, 0)}</td>
                        <td class="loss-detail-value ${lossPercentColor}">${formatNumber(item.loss_percentage, 2)}%</td>
                    </tr>
                </tbody>
            </table>
        </div>
    `;
}

// Calculate Single Loss
async function calculateSingleLoss(moNumber, productionDate) {
    try {
        showLoading(true);
        const response = await fetch('/api/loss-tracking/calculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                mo_number: moNumber,
                production_date: productionDate
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
            throw new Error(errorData.error || `HTTP ${response.status}`);
        }
        
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error || 'Failed to calculate loss tracking');
        }
        
        alert(`✅ Loss tracking berhasil dihitung untuk MO: ${moNumber}`);
        
        // Reload loss tracking data to show updated results
        await loadLossTracking();
    } catch (error) {
        console.error('Error calculating single loss:', error);
        alert('❌ Error: ' + error.message);
    } finally {
        showLoading(false);
    }
}

// Trace Authenticity
async function traceAuthenticity() {
    try {
        const moNumber = document.getElementById('traceMONumber')?.value?.trim() || '';
        const authenticityNumber = document.getElementById('traceAuthenticity')?.value?.trim();
        
        if (!authenticityNumber) {
            alert('⚠️ Masukkan nomor authenticity terlebih dahulu!');
            return;
        }

        const startDate = document.getElementById('startDate')?.value;
        const endDate = document.getElementById('endDate')?.value;

        console.log('[Trace] MO:', moNumber, 'Authenticity:', authenticityNumber);

        showLoading(true);
        hideError();
        
        let url = `/api/loss-tracking/trace?authenticity=${encodeURIComponent(authenticityNumber)}`;
        if (startDate) url += `&start_date=${startDate}`;
        if (endDate) url += `&end_date=${endDate}`;
        if (moNumber) url += `&mo_number=${encodeURIComponent(moNumber)}`;

        console.log('[Trace] Fetching:', url);
        
        const response = await fetch(url);
        console.log('[Trace] Response status:', response.status);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }));
            throw new Error(errorData.error || `HTTP ${response.status}`);
        }

        const result = await response.json();
        console.log('[Trace] Result:', result);

        if (!result.success) {
            throw new Error(result.error || 'Failed to trace authenticity');
        }

        const data = result.data || [];
        const tableBody = document.getElementById('traceTableBody');
        
        if (!tableBody) {
            throw new Error('Trace table body not found');
        }
        
        if (data.length === 0) {
            const searchInfo = moNumber ? `MO: ${moNumber}, Authenticity: ${authenticityNumber}` : `Authenticity: ${authenticityNumber}`;
            tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 40px;">Tidak ada data ditemukan untuk ${searchInfo}</td></tr>`;
            return;
        }

        console.log('[Trace] Rendering', data.length, 'records');
        tableBody.innerHTML = data.map(item => `
            <tr>
                <td><span style="padding: 4px 8px; border-radius: 4px; background: ${getSourceColor(item.source)}; color: white; font-size: 0.85em;">${item.source}</span></td>
                <td>${item.roll || '-'}</td>
                <td>${item.authenticity_label || '-'}</td>
                <td>${item.marketing_code || '-'}</td>
                <td>${formatDate(item.tanggal_kirim)}</td>
                <td>${item.nama_vendor || '-'}</td>
                <td>${formatDateTime(item.created_at)}</td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('[Trace] Error tracing authenticity:', error);
        console.error('[Trace] Error stack:', error.stack);
        showError('Gagal trace authenticity: ' + error.message);
    } finally {
        showLoading(false);
    }
}

// Data Tables Functions
let currentTableData = []; // Store current table data for filtering

function switchDataTable() {
    const selectedTable = document.getElementById('dataTableSelect').value;
    
    // Hide all tables
    document.querySelectorAll('.data-table-container').forEach(container => {
        container.style.display = 'none';
    });
    
    // Show selected table
    const tableMap = {
        'master-vendor': 'masterVendorTable',
        'master-vendor-auth': 'masterVendorAuthTable',
        'input-prod-auth': 'inputProdAuthTable',
        'vendor-scan': 'vendorScanTable',
        'final-scan': 'finalScanTable'
    };
    
    const tableId = tableMap[selectedTable];
    if (tableId) {
        document.getElementById(tableId).style.display = 'block';
    }
    
    // Show/hide filter name input based on table
    const filterNameGroup = document.getElementById('filterNameGroup');
    const tablesWithNameFilter = ['master-vendor', 'master-vendor-auth', 'input-prod-auth'];
    if (tablesWithNameFilter.includes(selectedTable)) {
        filterNameGroup.style.display = 'block';
    } else {
        filterNameGroup.style.display = 'none';
        document.getElementById('filterNameInput').value = '';
    }
    
    // Clear filter and re-apply if data exists
    if (currentTableData.length > 0) {
        filterDataTable();
    }
}

function filterDataTable() {
    const filterValue = document.getElementById('filterNameInput').value.toLowerCase().trim();
    const selectedTable = document.getElementById('dataTableSelect').value;
    
    let tableBodyId = '';
    let renderFunction = null;
    let filterField = '';
    
    switch(selectedTable) {
        case 'master-vendor':
            tableBodyId = 'masterVendorTableBody';
            renderFunction = renderMasterVendor;
            filterField = 'nama_vendor';
            break;
        case 'master-vendor-auth':
            tableBodyId = 'masterVendorAuthTableBody';
            renderFunction = renderMasterVendorAuth;
            filterField = 'nama_vendor';
            break;
        case 'input-prod-auth':
            tableBodyId = 'inputProdAuthTableBody';
            renderFunction = renderInputProdAuth;
            filterField = 'production_leader';
            break;
        default:
            return; // No filter for other tables
    }
    
    if (!tableBodyId || !renderFunction) return;
    
    // Filter data
    let filteredData = currentTableData;
    if (filterValue) {
        filteredData = currentTableData.filter(item => {
            const fieldValue = (item[filterField] || '').toString().toLowerCase();
            return fieldValue.includes(filterValue);
        });
    }
    
    // Render filtered data
    const tableBody = document.getElementById(tableBodyId);
    if (tableBody) {
        if (filteredData.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="10" style="text-align: center; padding: 40px;">Tidak ada data yang sesuai dengan filter</td></tr>';
        } else {
            tableBody.innerHTML = filteredData.map(renderFunction).join('');
        }
    }
}

async function loadDataTable() {
    const selectedTable = document.getElementById('dataTableSelect')?.value;
    if (!selectedTable) {
        console.error('No table selected');
        return;
    }
    
    showLoading(true);
    hideError();
    
    try {
        const startDate = document.getElementById('startDate')?.value;
        const endDate = document.getElementById('endDate')?.value;
        
        let url = '';
        let tableBodyId = '';
        let renderFunction = null;
        let colSpan = 10;
        
        switch(selectedTable) {
            case 'master-vendor':
                url = `/api/data/master-vendor?limit=100`;
                tableBodyId = 'masterVendorTableBody';
                renderFunction = renderMasterVendor;
                colSpan = 7;
                break;
            case 'master-vendor-auth':
                url = `/api/data/master-vendor-auth?limit=100`;
                tableBodyId = 'masterVendorAuthTableBody';
                renderFunction = renderMasterVendorAuth;
                colSpan = 7;
                break;
            case 'input-prod-auth':
                url = `/api/data/input-prod-auth?limit=100`;
                if (startDate && endDate) {
                    url += `&start_date=${startDate}&end_date=${endDate}`;
                }
                tableBodyId = 'inputProdAuthTableBody';
                renderFunction = renderInputProdAuth;
                colSpan = 10;
                break;
            case 'vendor-scan':
                url = `/api/data/vendor-scan?limit=100`;
                if (startDate && endDate) {
                    url += `&start_date=${startDate}&end_date=${endDate}`;
                }
                tableBodyId = 'vendorScanTableBody';
                renderFunction = renderVendorScan;
                colSpan = 5;
                break;
            case 'final-scan':
                url = `/api/data/final-scan?limit=100`;
                if (startDate && endDate) {
                    url += `&start_date=${startDate}&end_date=${endDate}`;
                }
                tableBodyId = 'finalScanTableBody';
                renderFunction = renderFinalScan;
                colSpan = 5;
                break;
            default:
                throw new Error('Unknown table type: ' + selectedTable);
        }
        
        console.log('[Data Table] Loading:', selectedTable, 'URL:', url);
        
        const response = await fetch(url);
        console.log('[Data Table] Response status:', response.status);
        
        if (!response.ok) {
            const errorText = await response.text();
            let errorData;
            try {
                errorData = JSON.parse(errorText);
            } catch (e) {
                errorData = { error: errorText || `HTTP ${response.status}` };
            }
            throw new Error(errorData.error || `HTTP ${response.status}`);
        }
        
        const result = await response.json();
        console.log('[Data Table] Result:', result);
        
        if (!result.success) {
            throw new Error(result.error || 'Failed to load data');
        }
        
        // Store data for filtering
        currentTableData = result.data || [];
        console.log('[Data Table] Loaded', currentTableData.length, 'records');
        
        const tableBody = document.getElementById(tableBodyId);
        if (!tableBody) {
            throw new Error('Table body element not found: ' + tableBodyId);
        }
        
        if (!renderFunction) {
            throw new Error('Render function not found for: ' + selectedTable);
        }
        
        if (currentTableData.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align: center; padding: 40px;">Tidak ada data</td></tr>`;
        } else {
            // Apply filter if exists
            const filterValue = document.getElementById('filterNameInput')?.value?.toLowerCase().trim() || '';
            let dataToRender = currentTableData;
            
            if (filterValue) {
                let filterField = '';
                switch(selectedTable) {
                    case 'master-vendor':
                    case 'master-vendor-auth':
                        filterField = 'nama_vendor';
                        break;
                    case 'input-prod-auth':
                        filterField = 'production_leader';
                        break;
                }
                
                if (filterField) {
                    dataToRender = currentTableData.filter(item => {
                        const fieldValue = (item[filterField] || '').toString().toLowerCase();
                        return fieldValue.includes(filterValue);
                    });
                    console.log('[Data Table] Filtered to', dataToRender.length, 'records');
                }
            }
            
            if (dataToRender.length === 0) {
                tableBody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align: center; padding: 40px;">Tidak ada data yang sesuai dengan filter</td></tr>`;
            } else {
                tableBody.innerHTML = dataToRender.map(renderFunction).join('');
                console.log('[Data Table] Rendered', dataToRender.length, 'rows');
            }
        }
        
    } catch (error) {
        console.error('[Data Table] Error loading data table:', error);
        console.error('[Data Table] Error stack:', error.stack);
        showError('Gagal memuat data: ' + error.message);
    } finally {
        showLoading(false);
    }
}

function renderMasterVendor(item) {
    return `
        <tr>
            <td>${item.id}</td>
            <td>${item.roll || '-'}</td>
            <td>${item.authenticity_code || '-'}</td>
            <td>${item.marketing_code || '-'}</td>
            <td>${formatDate(item.tanggal_kirim)}</td>
            <td>${item.nama_vendor || '-'}</td>
            <td>${formatDateTime(item.created_at)}</td>
        </tr>
    `;
}

function renderMasterVendorAuth(item) {
    return `
        <tr>
            <td>${item.id}</td>
            <td>${item.roll || '-'}</td>
            <td>${item.authenticity || 0}</td>
            <td>${item.marketing_code || '-'}</td>
            <td>${formatDate(item.tanggal_kirim)}</td>
            <td>${item.nama_vendor || '-'}</td>
            <td>${formatDateTime(item.created_at)}</td>
        </tr>
    `;
}

function renderInputProdAuth(item) {
    // Calculate quantity: (auth_last - auth_first + 1)
    const authFirst = parseInt(item.authenticity_first_scanned) || 0;
    const authLast = parseInt(item.authenticity_last_scanned) || 0;
    const quantity = authLast >= authFirst ? (authLast - authFirst + 1) : 0;
    
    return `
        <tr>
            <td>${item.id}</td>
            <td>${item.manufacture_order_id || '-'}</td>
            <td>${item.sku_name || '-'}</td>
            <td>${item.authenticity_first_scanned || '-'}</td>
            <td>${item.authenticity_last_scanned || '-'}</td>
            <td>${quantity.toLocaleString('id-ID')}</td>
            <td>${formatDateTime(item.first_scanned_at)}</td>
            <td>${formatDateTime(item.last_scanned_at)}</td>
            <td>${item.production_leader || '-'}</td>
            <td>${item.roll_number || '-'}</td>
        </tr>
    `;
}

function renderVendorScan(item) {
    return `
        <tr>
            <td>${item.id}</td>
            <td>${item.manufacturing_order_id || '-'}</td>
            <td>${item.authenticity_label || '-'}</td>
            <td><span style="color: ${item.status === 'OK' ? '#28a745' : '#dc3545'}">${item.status || '-'}</span></td>
            <td>${formatDateTime(item.scanned_at)}</td>
            <td>${formatDateTime(item.created_at)}</td>
        </tr>
    `;
}

function renderFinalScan(item) {
    return `
        <tr>
            <td>${item.id}</td>
            <td>${item.manufacturing_order_id || '-'}</td>
            <td>${item.sku_name || '-'}</td>
            <td>${item.count_product || 0}</td>
            <td>${formatDateTime(item.scanned_at)}</td>
            <td>${formatDateTime(item.created_at)}</td>
        </tr>
    `;
}

// Helper function for source color
function getSourceColor(source) {
    const colors = {
        'master_vendor': '#4a5568',
        'input_prod': '#48bb78',
        'vendor_scan': '#ed8936',
        'final_scan': '#4299e1'
    };
    return colors[source] || '#718096';
}

// Helper function to get dates between two dates
function getDatesBetween(startDate, endDate) {
    const dates = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dates.push(d.toISOString().split('T')[0]);
    }
    
    return dates;
}

