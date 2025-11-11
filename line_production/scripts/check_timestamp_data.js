/**
 * Script untuk check timestamp data
 */

const postgresql = require('../postgresql');

async function checkTimestampData() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        // Check production_start
        const startResult = await postgresql.query(`
            SELECT production_leader, mo_number, created_at 
            FROM production_start 
            ORDER BY created_at DESC 
            LIMIT 5
        `);
        
        console.log('📋 Sample Production Start (with timestamps):');
        startResult.rows.forEach(r => {
            console.log(`  Leader: ${r.production_leader}, MO: ${r.mo_number}`);
            console.log(`    Created: ${r.created_at} (type: ${typeof r.created_at})`);
        });

        // Check detail API response
        const today = new Date();
        today.setDate(today.getDate() - 1);
        const dateStr = today.toISOString().split('T')[0];
        
        console.log(`\n🔍 Testing getHistoryDetailByDate for date: ${dateStr}`);
        const detail = await postgresql.getHistoryDetailByDate(dateStr);
        
        if (detail && detail.length > 0) {
            console.log(`  Found ${detail.length} leaders`);
            detail.forEach(leader => {
                console.log(`\n  Leader: ${leader.production_leader}`);
                if (leader.start && leader.start.length > 0) {
                    const firstStart = leader.start[0];
                    console.log(`    First Start - MO: ${firstStart.mo_number}`);
                    console.log(`      created_at: ${firstStart.created_at} (type: ${typeof firstStart.created_at})`);
                    console.log(`      timestamp: ${firstStart.timestamp} (type: ${typeof firstStart.timestamp})`);
                }
            });
        } else {
            console.log('  No data found for this date');
        }

        await postgresql.close();
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

checkTimestampData();



