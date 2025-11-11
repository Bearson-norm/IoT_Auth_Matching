// Detail page script
document.addEventListener('DOMContentLoaded', function() {
    // Get date from URL parameter or sessionStorage
    const urlParams = new URLSearchParams(window.location.search);
    let date = urlParams.get('date') || sessionStorage.getItem('selectedDate');
    
    if (!date) {
        showError('Tanggal tidak ditemukan. Silakan kembali ke halaman utama.');
        return;
    }
    
    // Normalize date to YYYY-MM-DD format
    // Handle ISO datetime format (e.g., "2025-11-08T17:00:00.000Z")
    if (date.includes('T')) {
        date = date.split('T')[0];
    }
    // Ensure format is YYYY-MM-DD
    const dateMatch = date.match(/^(\d{4}-\d{2}-\d{2})/);
    if (dateMatch) {
        date = dateMatch[1];
    } else {
        // Try to parse and format
        const dateObj = new Date(date);
        if (!isNaN(dateObj.getTime())) {
            date = dateObj.toISOString().split('T')[0];
        } else {
            showError('Format tanggal tidak valid.');
            return;
        }
    }
    
    // Display date
    const dateObj = new Date(date + 'T00:00:00');
    const dateStr = dateObj.toLocaleDateString('id-ID', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    document.getElementById('detailDate').textContent = dateStr;
    
    // Load detail data
    loadDayDetail(date);
});

async function loadDayDetail(date) {
    try {
        const response = await fetch(`/api/history/detail/${date}`);
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || `HTTP ${response.status}`);
        }
        
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error || 'Failed to load data');
        }
        
        const data = result.data;
        
        // Debug logging
        console.log('Detail data received:', data);
        console.log('Data type:', typeof data);
        console.log('Is array:', Array.isArray(data));
        
        // Validate data exists
        if (!data) {
            throw new Error('Data tidak ditemukan');
        }
        
        // Hide loading
        document.getElementById('loadingIndicator').style.display = 'none';
        
        // Show content
        document.getElementById('detailContent').style.display = 'block';
        
        // Handle data structure - could be array directly or object with leaders property
        let leaders = [];
        if (Array.isArray(data)) {
            leaders = data;
        } else if (data && data.leaders && Array.isArray(data.leaders)) {
            leaders = data.leaders;
        } else if (data && data.summary) {
            // If data has summary but no leaders, try to extract from data
            leaders = Object.values(data).filter(item => 
                item && typeof item === 'object' && item.production_leader
            );
        } else if (data && typeof data === 'object') {
            // Try to extract leaders from object values
            leaders = Object.values(data).filter(item => 
                item && typeof item === 'object' && (item.production_leader || item.start || item.end || item.changeover)
            );
        }
        
        // Calculate summary
        let totalStart = 0;
        let totalEnd = 0;
        let totalChangeover = 0;
        
        leaders.forEach(leader => {
            totalStart += (leader.start || []).length;
            totalEnd += (leader.end || []).length;
            totalChangeover += (leader.changeover || []).length;
        });
        
        const summary = {
            total_activities: totalStart + totalEnd + totalChangeover,
            total_start: totalStart,
            total_end: totalEnd,
            total_changeover: totalChangeover,
            total_leaders: leaders.length
        };
        
        // Update summary - ensure elements exist
        const totalActivitiesEl = document.getElementById('totalActivities');
        const totalStartEl = document.getElementById('totalStart');
        const totalChangeoverEl = document.getElementById('totalChangeover');
        const totalEndEl = document.getElementById('totalEnd');
        const totalLeadersEl = document.getElementById('totalLeaders');
        
        if (totalActivitiesEl) totalActivitiesEl.textContent = summary.total_activities || 0;
        if (totalStartEl) totalStartEl.textContent = summary.total_start || 0;
        if (totalChangeoverEl) totalChangeoverEl.textContent = summary.total_changeover || 0;
        if (totalEndEl) totalEndEl.textContent = summary.total_end || 0;
        if (totalLeadersEl) totalLeadersEl.textContent = summary.total_leaders || 0;
        
        // Render by production leader
        renderByLeaders(leaders);
        
    } catch (error) {
        console.error('Error loading day detail:', error);
        console.error('Error details:', {
            message: error.message,
            stack: error.stack,
            data: error.data
        });
        const loadingIndicator = document.getElementById('loadingIndicator');
        if (loadingIndicator) {
            loadingIndicator.style.display = 'none';
        }
        showError('Error memuat data: ' + error.message);
    }
}

// Functions removed - now using renderByLeaders instead

function renderByLeaders(leaders) {
    const container = document.getElementById('leadersSection');
    
    if (!leaders || leaders.length === 0) {
        container.innerHTML = '<div class="detail-section"><p class="no-activities">Tidak ada data produksi</p></div>';
        return;
    }
    
    container.innerHTML = leaders.map(leaderData => {
        const leader = leaderData.production_leader || 'Unknown';
        
        // Calculate summary from available data
        const startCount = (leaderData.start && Array.isArray(leaderData.start)) ? leaderData.start.length : 0;
        const endCount = (leaderData.end && Array.isArray(leaderData.end)) ? leaderData.end.length : 0;
        const changeoverCount = (leaderData.changeover && Array.isArray(leaderData.changeover)) ? leaderData.changeover.length : 0;
        const totalActivities = startCount + endCount + changeoverCount;
        
        // Use provided summary if available, otherwise calculate
        const summary = leaderData.summary || {
            total_activities: totalActivities,
            total_start: startCount,
            total_end: endCount,
            total_changeover: changeoverCount
        };
        
        let activitiesHtml = '';
        
        // Start Productions
        if (leaderData.start && leaderData.start.length > 0) {
            activitiesHtml += `
                <div class="activity-group">
                    <h4 class="activity-group-title">📊 Mulai Produksi (${leaderData.start.length})</h4>
                    ${leaderData.start.map(item => renderStartItem(item)).join('')}
                </div>
            `;
        }
        
        // Changeovers
        if (leaderData.changeover && leaderData.changeover.length > 0) {
            activitiesHtml += `
                <div class="activity-group">
                    <h4 class="activity-group-title">🔄 Changeover (${leaderData.changeover.length})</h4>
                    ${leaderData.changeover.map(item => renderChangeoverItem(item)).join('')}
                </div>
            `;
        }
        
        // End Productions
        if (leaderData.end && leaderData.end.length > 0) {
            activitiesHtml += `
                <div class="activity-group">
                    <h4 class="activity-group-title">✅ Akhir Produksi (${leaderData.end.length})</h4>
                    ${leaderData.end.map(item => renderEndItem(item)).join('')}
                </div>
            `;
        }
        
        if (!activitiesHtml) {
            activitiesHtml = '<p class="no-activities">Tidak ada aktivitas</p>';
        }
        
        return `
            <div class="detail-section leader-section">
                <div class="leader-header">
                    <h2>👤 ${leader}</h2>
                    <div class="leader-summary">
                        <span class="summary-badge">${summary.total_activities || totalActivities} Aktivitas</span>
                        <span class="summary-badge">${summary.total_start || startCount} Start</span>
                        <span class="summary-badge">${summary.total_changeover || changeoverCount} Changeover</span>
                        <span class="summary-badge">${summary.total_end || endCount} End</span>
                    </div>
                </div>
                <div class="activity-list">
                    ${activitiesHtml}
                </div>
            </div>
        `;
    }).join('');
}

function renderStartItem(item) {
    // Try multiple timestamp fields
    const timestamp = item.timestamp || item.created_at || item.timestamp_created;
    const time = formatLocalTime(timestamp);
    return `
        <div class="detail-activity-item activity-start">
            <div class="activity-header-detail">
                <span class="activity-time-detail">${time}</span>
                <span class="activity-badge badge-start">START</span>
            </div>
            <div class="activity-details-grid">
                <div class="detail-item">
                    <span class="detail-item-label">MO Number</span>
                    <span class="detail-item-value">${item.mo_number}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">SKU</span>
                    <span class="detail-item-value">${item.sku_name}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">Authenticity First</span>
                    <span class="detail-item-value">${item.authenticity_first}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">Roll Number</span>
                    <span class="detail-item-value">${item.roll_number}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">Timestamp</span>
                    <span class="detail-item-value">${formatLocalDateTime(timestamp)}</span>
                </div>
            </div>
        </div>
    `;
}

function renderChangeoverItem(item) {
    // Try multiple timestamp fields
    const timestamp = item.timestamp || item.created_at || item.timestamp_created;
    const time = formatLocalTime(timestamp);
    return `
        <div class="detail-activity-item activity-changeover">
            <div class="activity-header-detail">
                <span class="activity-time-detail">${time}</span>
                <span class="activity-badge badge-changeover">CHANGEOVER</span>
            </div>
            <div class="activity-details-grid">
                <div class="detail-item">
                    <span class="detail-item-label">MO Sebelumnya</span>
                    <span class="detail-item-value">${item.previous_mo_number || '-'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">MO Baru</span>
                    <span class="detail-item-value">${item.new_mo_number || '-'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">SKU Sebelumnya</span>
                    <span class="detail-item-value">${item.previous_sku_name || '-'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">SKU Baru</span>
                    <span class="detail-item-value">${item.new_sku_name || '-'}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">Authenticity Initial</span>
                    <span class="detail-item-value">${item.authenticity_initial}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">Roll Number</span>
                    <span class="detail-item-value">${item.roll_number}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">Timestamp</span>
                    <span class="detail-item-value">${formatLocalDateTime(timestamp)}</span>
                </div>
            </div>
        </div>
    `;
}

function renderEndItem(item) {
    // Try multiple timestamp fields
    const timestamp = item.timestamp || item.created_at || item.timestamp_created;
    const time = formatLocalTime(timestamp);
    return `
        <div class="detail-activity-item activity-end">
            <div class="activity-header-detail">
                <span class="activity-time-detail">${time}</span>
                <span class="activity-badge badge-end">END</span>
            </div>
            <div class="activity-details-grid">
                <div class="detail-item">
                    <span class="detail-item-label">MO Number</span>
                    <span class="detail-item-value">${item.mo_number}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">SKU</span>
                    <span class="detail-item-value">${item.sku_name}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">Authenticity Last</span>
                    <span class="detail-item-value">${item.authenticity_last}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">Roll Number (Unused)</span>
                    <span class="detail-item-value">${item.roll_number}</span>
                </div>
                <div class="detail-item">
                    <span class="detail-item-label">Timestamp</span>
                    <span class="detail-item-value">${formatLocalDateTime(item.timestamp)}</span>
                </div>
            </div>
        </div>
    `;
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

// Format datetime to local time
function formatLocalDateTime(timestamp) {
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
    return date.toLocaleString('id-ID', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        timeZone: 'Asia/Jakarta'
    });
}

function showError(message) {
    const errorContainer = document.getElementById('errorContainer');
    errorContainer.style.display = 'block';
    errorContainer.innerHTML = `
        <div class="error-message">
            <strong>Error:</strong> ${message}
        </div>
    `;
    document.getElementById('loadingIndicator').style.display = 'none';
}

