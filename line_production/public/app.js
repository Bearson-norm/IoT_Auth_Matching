// Global variables
let currentHistoryType = 'start';

// Global variables for changeover
let completedProductions = [];
let selectedPreviousMO = null;

// Global variables for MO search
let moSearchTimeout = null;
let currentMOSuggestions = [];

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    checkHealth();
    loadHistoryByDate(); // Load history by date by default
    loadCompletedProductions(); // Load completed productions for changeover
    setInterval(checkHealth, 30000); // Check health every 30 seconds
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

// Modal Functions
function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block';
        document.body.style.overflow = 'hidden';
        
        // Reload completed productions when opening changeover modal
        if (modalId === 'changeoverModal') {
            loadCompletedProductions();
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
    
    // Close type selector when clicking outside
    const typeSelector = document.getElementById('typeSelector');
    const byTypeBtn = document.getElementById('byTypeBtn');
    if (typeSelector && byTypeBtn && 
        !typeSelector.contains(event.target) && 
        !byTypeBtn.contains(event.target) &&
        typeSelector.style.display === 'block') {
        typeSelector.style.display = 'none';
    }
}

// Submit Start Production
async function submitStartProduction(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const data = {
        production_leader: formData.get('production_leader'),
        mo_number: formData.get('mo_number'),
        sku_name: formData.get('sku_name'),
        authenticity_first: formData.get('authenticity_first'),
        roll_number: 1 // Always 1 for start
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
            // Also add cache-busting parameter to force fresh data
            setTimeout(() => {
                // Force refresh by adding timestamp to prevent caching
                const timestamp = new Date().getTime();
                loadHistoryByDate(); // Refresh history to show new data
                loadCompletedProductions(); // Refresh completed productions for changeover dropdown
            }, 1500); // Increased delay to 1.5 seconds for better reliability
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
        production_leader: formData.get('production_leader'),
        mo_number: formData.get('mo_number'),
        sku_name: formData.get('sku_name'),
        authenticity_last: formData.get('authenticity_last'),
        roll_number: parseInt(formData.get('roll_number'))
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
                loadHistoryByDate(); // Refresh history to show new data
            }, 1500); // Increased delay to 1.5 seconds for better reliability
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
                loadHistoryByDate(); // Refresh history to show new data
                loadCompletedProductions(); // Refresh completed productions list
            }, 1000); // Increased delay to 1 second for better reliability
        } else {
            showToast('Error: ' + (result.error || 'Unknown error'), 'error');
        }
    } catch (error) {
        showToast('Error: ' + error.message, 'error');
    }
}

// Load History by Date (Card-based)
async function loadHistoryByDate() {
    try {
        // Hide type selector
        document.getElementById('typeSelector').style.display = 'none';
        
        // Update active button
        document.getElementById('byDateBtn').classList.add('active');
        document.getElementById('byTypeBtn').classList.remove('active');
        
        console.log('[UI] Loading history by date...');
        // Add cache-busting parameter to ensure fresh data
        const timestamp = new Date().getTime();
        const response = await fetch(`/api/history/by-date?limit=30&_t=${timestamp}`);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            console.error('[UI] API Error:', response.status, errorData);
            throw new Error(errorData.error || `HTTP ${response.status}`);
        }
        
        const result = await response.json();
        console.log('[UI] History data received:', result);
        
        const historyContent = document.getElementById('historyContent');
        
        if (result.success && result.data && result.data.length > 0) {
            console.log(`[UI] Received ${result.data.length} days of history data`);
            
            // Filter to show only last 5 days from today
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            // Process and filter data
            const processedData = result.data.map(dayData => {
                // Normalize date to YYYY-MM-DD format
                let dateStr = dayData.date;
                if (dateStr.includes('T')) {
                    dateStr = dateStr.split('T')[0];
                }
                const dateMatch = dateStr.match(/^(\d{4}-\d{2}-\d{2})/);
                if (dateMatch) {
                    dateStr = dateMatch[1];
                }
                
                const dayDate = new Date(dateStr + 'T00:00:00');
                dayDate.setHours(0, 0, 0, 0);
                
                // Calculate difference in days (can be negative for future dates, positive for past dates)
                const diffTime = today - dayDate;
                const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
                
                // Count total activities for this day
                const totalActivities = (dayData.start?.length || 0) + (dayData.end?.length || 0) + (dayData.changeover?.length || 0);
                
                return {
                    ...dayData,
                    normalizedDate: dateStr,
                    dayDate: dayDate,
                    diffDays: diffDays,
                    totalActivities: totalActivities
                };
            });
            
            console.log(`[UI] Processed ${processedData.length} days. Today: ${today.toISOString().split('T')[0]}`);
            processedData.forEach(item => {
                console.log(`[UI] Date: ${item.normalizedDate}, diffDays: ${item.diffDays}, activities: ${item.totalActivities}`);
            });
            
            // Filter to only include days from today to 4 days ago (total 5 days)
            // Include today (diffDays = 0) and up to 4 days ago (diffDays <= 4)
            // Also include days with activities even if they're slightly outside the range (to handle timezone issues)
            // and sort by date descending (newest first)
            const filteredData = processedData
                .filter(item => {
                    // Include if within 5 days range (today to 4 days ago)
                    // diffDays: 0 = today, 1 = yesterday, 2 = 2 days ago, etc.
                    // We want: 0, 1, 2, 3, 4 (total 5 days)
                    const withinRange = item.diffDays >= 0 && item.diffDays <= 4;
                    
                    // Also include days with activities that are close to the range (buffer for timezone issues)
                    // This ensures we don't miss any days that should be visible
                    const hasActivities = item.totalActivities > 0;
                    const nearRange = hasActivities && item.diffDays >= -1 && item.diffDays <= 5;
                    
                    const include = withinRange || nearRange;
                    
                    if (!include) {
                        console.log(`[UI] Excluding date ${item.normalizedDate} (diffDays: ${item.diffDays}, activities: ${item.totalActivities})`);
                    } else {
                        console.log(`[UI] Including date ${item.normalizedDate} (diffDays: ${item.diffDays}, activities: ${item.totalActivities})`);
                    }
                    return include;
                })
                .sort((a, b) => b.dayDate - a.dayDate); // Sort descending (newest first)
            
            // Take top 5 days, but prioritize days with activities
            // If we have more than 5 days, keep the most recent ones that have activities
            const topDays = filteredData.slice(0, 5);
            
            console.log(`[UI] Filtered to ${filteredData.length} days, showing top ${topDays.length} days (showing last 5 days including today)`);
            
            if (topDays.length === 0) {
                historyContent.innerHTML = '<div class="empty-history">Belum ada riwayat produksi dalam 5 hari terakhir</div>';
                return;
            }
            
            historyContent.innerHTML = topDays.map(dayData => {
                // Use normalized date from processed data
                const dateStr = dayData.normalizedDate || dayData.date;
                const date = dayData.dayDate || new Date(dateStr + 'T00:00:00');
                const formattedDateStr = date.toLocaleDateString('id-ID', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric'
                });
                
                // Helper function to get timestamp for sorting
                const getTimestamp = (item) => {
                    const ts = item.created_at || item.timestamp;
                    return ts ? new Date(ts).getTime() : 0;
                };
                
                // Sort all activities by time (newest first)
                const allActivities = [];
                
                // Add start activities
                if (dayData.start && dayData.start.length > 0) {
                    dayData.start.forEach(item => {
                        allActivities.push({ ...item, type: 'start' });
                    });
                }
                
                // Add changeover activities
                if (dayData.changeover && dayData.changeover.length > 0) {
                    dayData.changeover.forEach(item => {
                        allActivities.push({ ...item, type: 'changeover' });
                    });
                }
                
                // Add end activities
                if (dayData.end && dayData.end.length > 0) {
                    dayData.end.forEach(item => {
                        allActivities.push({ ...item, type: 'end' });
                    });
                }
                
                // Sort all activities by time (newest first)
                allActivities.sort((a, b) => getTimestamp(b) - getTimestamp(a));
                
                const totalActivities = allActivities.length;
                
                // Group activities by type for display
                const startActivities = allActivities.filter(a => a.type === 'start');
                const changeoverActivities = allActivities.filter(a => a.type === 'changeover');
                const endActivities = allActivities.filter(a => a.type === 'end');
                
                let activitiesHtml = '';
                
                // Start Productions (sorted by time)
                if (startActivities.length > 0) {
                    activitiesHtml += `
                        <div class="activity-group">
                            <h4 class="activity-group-title">📊 Mulai Produksi (${startActivities.length})</h4>
                            ${startActivities.map(item => {
                                const time = formatLocalTime(item.created_at || item.timestamp);
                                return `
                                    <div class="activity-item activity-start">
                                        <div class="activity-header">
                                            <span class="activity-time">${time}</span>
                                            <span class="activity-badge badge-start">START</span>
                                        </div>
                                        <div class="activity-details">
                                            <p><strong>MO:</strong> ${item.mo_number}</p>
                                            <p><strong>SKU:</strong> ${item.sku_name}</p>
                                            <p><strong>Leader:</strong> ${item.production_leader || '-'}</p>
                                            <p><strong>Auth First:</strong> ${item.authenticity_first}</p>
                                            <p><strong>Roll:</strong> ${item.roll_number}</p>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `;
                }
                
                // Changeovers (sorted by time)
                if (changeoverActivities.length > 0) {
                    activitiesHtml += `
                        <div class="activity-group">
                            <h4 class="activity-group-title">🔄 Changeover (${changeoverActivities.length})</h4>
                            ${changeoverActivities.map(item => {
                                const time = formatLocalTime(item.created_at || item.timestamp);
                                return `
                                    <div class="activity-item activity-changeover">
                                        <div class="activity-header">
                                            <span class="activity-time">${time}</span>
                                            <span class="activity-badge badge-changeover">CHANGEOVER</span>
                                        </div>
                                        <div class="activity-details">
                                            <p><strong>MO Sebelumnya:</strong> ${item.previous_mo_number || '-'}</p>
                                            <p><strong>MO Baru:</strong> ${item.new_mo_number || '-'}</p>
                                            <p><strong>SKU Sebelumnya:</strong> ${item.previous_sku_name || '-'}</p>
                                            <p><strong>SKU Baru:</strong> ${item.new_sku_name || '-'}</p>
                                            <p><strong>Auth Initial:</strong> ${item.authenticity_initial}</p>
                                            <p><strong>Roll:</strong> ${item.roll_number}</p>
                                            ${item.production_leader ? `<p><strong>Leader:</strong> ${item.production_leader}</p>` : ''}
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `;
                }
                
                // End Productions (sorted by time)
                if (endActivities.length > 0) {
                    activitiesHtml += `
                        <div class="activity-group">
                            <h4 class="activity-group-title">✅ Akhir Produksi (${endActivities.length})</h4>
                            ${endActivities.map(item => {
                                const time = formatLocalTime(item.created_at || item.timestamp);
                                return `
                                    <div class="activity-item activity-end">
                                        <div class="activity-header">
                                            <span class="activity-time">${time}</span>
                                            <span class="activity-badge badge-end">END</span>
                                        </div>
                                        <div class="activity-details">
                                            <p><strong>MO:</strong> ${item.mo_number}</p>
                                            <p><strong>SKU:</strong> ${item.sku_name}</p>
                                            <p><strong>Leader:</strong> ${item.production_leader || '-'}</p>
                                            <p><strong>Auth Last:</strong> ${item.authenticity_last}</p>
                                            <p><strong>Roll (Unused):</strong> ${item.roll_number}</p>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    `;
                }
                
                if (!activitiesHtml) {
                    activitiesHtml = '<p class="no-activities">Tidak ada aktivitas pada hari ini</p>';
                }
                
                // Get earliest and latest activity time for the day
                // Time range shows: earliest activity time - latest activity time
                // IMPORTANT: We need to compare times in the same timezone (WIB) to get correct order
                let earliestTime = null;
                let latestTime = null;
                if (allActivities.length > 0) {
                    const timestamps = allActivities.map(a => getTimestamp(a)).filter(t => t > 0);
                    if (timestamps.length > 0) {
                        const minTimestamp = Math.min(...timestamps);
                        const maxTimestamp = Math.max(...timestamps);
                        earliestTime = new Date(minTimestamp);
                        latestTime = new Date(maxTimestamp);
                        
                        // Convert to WIB timezone for comparison
                        // WIB is UTC+7, so we add 7 hours to get local time
                        const earliestWIB = new Date(earliestTime.getTime() + (7 * 60 * 60 * 1000));
                        const latestWIB = new Date(latestTime.getTime() + (7 * 60 * 60 * 1000));
                        
                        // Get time components in WIB
                        const earliestHours = earliestWIB.getUTCHours();
                        const earliestMinutes = earliestWIB.getUTCMinutes();
                        const earliestSeconds = earliestWIB.getUTCSeconds();
                        const latestHours = latestWIB.getUTCHours();
                        const latestMinutes = latestWIB.getUTCMinutes();
                        const latestSeconds = latestWIB.getUTCSeconds();
                        
                        // Compare times in WIB to ensure correct order
                        const earliestTimeValue = earliestHours * 3600 + earliestMinutes * 60 + earliestSeconds;
                        const latestTimeValue = latestHours * 3600 + latestMinutes * 60 + latestSeconds;
                        
                        // If times are reversed (earliest > latest in WIB), swap them
                        if (earliestTimeValue > latestTimeValue) {
                            [earliestTime, latestTime] = [latestTime, earliestTime];
                            console.warn(`[UI] Warning: Time range was reversed for ${dateStr} (WIB comparison), swapped`);
                        }
                        
                        // Debug logging
                        console.log(`[UI] Day ${dateStr}: earliest=${earliestTime.toISOString()} (${formatLocalTime(earliestTime)}), latest=${latestTime.toISOString()} (${formatLocalTime(latestTime)})`);
                    }
                }
                
                // Format time range: earliest - latest (e.g., "08.00.00 - 17.00.00")
                // This shows the time span of all activities on this day
                // IMPORTANT: earliest must come first, then latest
                let timeRange = '';
                if (earliestTime && latestTime) {
                    const earliestFormatted = formatLocalTime(earliestTime);
                    const latestFormatted = formatLocalTime(latestTime);
                    
                    // Final check: ensure earliest time value is less than latest time value
                    // Compare formatted times (formatLocalTime returns "HH.MM.SS" format)
                    const earliestParts = earliestFormatted.split('.').map(p => parseInt(p));
                    const latestParts = latestFormatted.split('.').map(p => parseInt(p));
                    const earliestSeconds = earliestParts[0] * 3600 + earliestParts[1] * 60 + (earliestParts[2] || 0);
                    const latestSeconds = latestParts[0] * 3600 + latestParts[1] * 60 + (latestParts[2] || 0);
                    
                    if (earliestSeconds <= latestSeconds) {
                        timeRange = `${earliestFormatted} - ${latestFormatted}`;
                    } else {
                        // If reversed, swap them
                        timeRange = `${latestFormatted} - ${earliestFormatted}`;
                        console.warn(`[UI] Time range was reversed for ${dateStr} (formatted comparison), corrected`);
                    }
                }
                
                return `
                    <div class="history-day-card" onclick="viewDayDetail('${dateStr}')">
                        <div class="day-card-header">
                            <div>
                                <h3 class="day-date">${formattedDateStr}</h3>
                                ${timeRange ? `<div class="day-time-range">🕐 ${timeRange}</div>` : ''}
                            </div>
                            <span class="day-badge">${totalActivities} Aktivitas</span>
                        </div>
                        <div class="day-activities">
                            ${activitiesHtml}
                        </div>
                        <div class="card-footer">
                            <button class="btn-detail" onclick="event.stopPropagation(); viewDayDetail('${dateStr}')">
                                📋 Lihat Detail
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            console.log('[UI] No history data found');
            historyContent.innerHTML = '<div class="empty-history">Belum ada riwayat produksi</div>';
        }
    } catch (error) {
        console.error('[UI] Error loading history by date:', error);
        const historyContent = document.getElementById('historyContent');
        historyContent.innerHTML = 
            `<div class="empty-history">
                <p>Error memuat riwayat: ${error.message}</p>
                <p style="font-size: 0.8em; color: #999;">Cek console untuk detail error</p>
            </div>`;
    }
}

// Show type selector
function showTypeSelector() {
    const selector = document.getElementById('typeSelector');
    selector.style.display = selector.style.display === 'none' ? 'block' : 'none';
}

// Load History by Type (Legacy view)
async function loadHistoryByType(type) {
    currentHistoryType = type;
    
    // Hide type selector
    document.getElementById('typeSelector').style.display = 'none';
    
    // Update active button
    document.getElementById('byDateBtn').classList.remove('active');
    document.getElementById('byTypeBtn').classList.add('active');
    
    try {
        const response = await fetch(`/api/history/${type}?limit=20`);
        const result = await response.json();
        
        const historyContent = document.getElementById('historyContent');
        
        if (result.success && result.data.length > 0) {
            historyContent.innerHTML = result.data.map(item => {
                const timestamp = new Date(item.timestamp).toLocaleString('id-ID');
                let content = '';
                
                if (type === 'start') {
                    content = `
                        <div class="history-item">
                            <h4>📊 Start Production #${item.id}</h4>
                            <p><strong>Production Leader:</strong> ${item.production_leader}</p>
                            <p><strong>MO Number:</strong> ${item.mo_number}</p>
                            <p><strong>SKU:</strong> ${item.sku_name}</p>
                            <p><strong>Authenticity First:</strong> ${item.authenticity_first}</p>
                            <p><strong>Roll Number:</strong> ${item.roll_number}</p>
                            <p class="timestamp">${timestamp}</p>
                        </div>
                    `;
                } else if (type === 'end') {
                    content = `
                        <div class="history-item">
                            <h4>✅ End Production #${item.id}</h4>
                            <p><strong>Production Leader:</strong> ${item.production_leader}</p>
                            <p><strong>MO Number:</strong> ${item.mo_number}</p>
                            <p><strong>SKU:</strong> ${item.sku_name}</p>
                            <p><strong>Authenticity Last:</strong> ${item.authenticity_last}</p>
                            <p><strong>Roll Number (Unused):</strong> ${item.roll_number}</p>
                            <p class="timestamp">${timestamp}</p>
                        </div>
                    `;
                } else if (type === 'changeover') {
                    content = `
                        <div class="history-item">
                            <h4>🔄 Changeover #${item.id}</h4>
                            <p><strong>MO Sebelumnya:</strong> ${item.previous_mo_number || item.mo_number || 'N/A'}</p>
                            <p><strong>MO Baru:</strong> ${item.new_mo_number || item.mo_number || 'N/A'}</p>
                            <p><strong>SKU Sebelumnya:</strong> ${item.previous_sku_name || 'N/A'}</p>
                            <p><strong>SKU Baru:</strong> ${item.new_sku_name || item.sku_name || 'N/A'}</p>
                            <p><strong>Authenticity Initial:</strong> ${item.authenticity_initial}</p>
                            <p><strong>Roll Number:</strong> ${item.roll_number}</p>
                            ${item.production_leader ? `<p><strong>Production Leader:</strong> ${item.production_leader}</p>` : ''}
                            <p class="timestamp">${timestamp}</p>
                        </div>
                    `;
                }
                
                return content;
            }).join('');
        } else {
            historyContent.innerHTML = '<div class="empty-history">Belum ada riwayat</div>';
        }
    } catch (error) {
        console.error('Error loading history:', error);
        document.getElementById('historyContent').innerHTML = 
            '<div class="empty-history">Error memuat riwayat</div>';
    }
}

// Legacy function for backward compatibility
async function loadHistory(type) {
    await loadHistoryByType(type);
}

// Format time to local time (WIB - UTC+7)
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

// View day detail - navigate to detail page
function viewDayDetail(date) {
    // Store date in sessionStorage for detail page
    sessionStorage.setItem('selectedDate', date);
    // Navigate to detail page
    window.location.href = `detail.html?date=${date}`;
}

// Note: Tab buttons are now handled by onclick handlers in HTML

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

