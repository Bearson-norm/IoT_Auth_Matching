/**
 * Script to check if there's data for Sunday, 9 November 2025
 */

const postgresql = require('../postgresql');

async function checkSundayData() {
    try {
        console.log('Connecting to PostgreSQL...');
        await postgresql.connect();
        console.log('✅ Connected\n');

        const checkDate = '2025-11-09';
        console.log(`Checking data for ${checkDate} (Sunday)...\n`);

        // Check start productions
        const startResult = await postgresql.query(`
            SELECT 
                DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as date,
                COUNT(*) as count,
                json_agg(mo_number) as mo_numbers
            FROM production_start
            WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = $1::date
            GROUP BY DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta')
        `, [checkDate]);
        console.log('Start productions:', startResult.rows);

        // Check end productions
        const endResult = await postgresql.query(`
            SELECT 
                DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as date,
                COUNT(*) as count,
                json_agg(mo_number) as mo_numbers
            FROM production_end
            WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = $1::date
            GROUP BY DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta')
        `, [checkDate]);
        console.log('End productions:', endResult.rows);

        // Check changeovers
        const changeoverResult = await postgresql.query(`
            SELECT 
                DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') as date,
                COUNT(*) as count,
                json_agg(new_mo_number) as mo_numbers
            FROM production_changeover
            WHERE DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta') = $1::date
            GROUP BY DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta')
        `, [checkDate]);
        console.log('Changeovers:', changeoverResult.rows);

        // Check what getHistoryByDate returns
        console.log('\n--- Checking getHistoryByDate ---');
        const historyResult = await postgresql.getHistoryByDate(30);
        const sundayData = historyResult.find(day => {
            const dayDate = day.date instanceof Date 
                ? day.date.toISOString().split('T')[0] 
                : (typeof day.date === 'string' ? day.date.split('T')[0] : day.date);
            return dayDate === checkDate;
        });
        console.log('Sunday data from getHistoryByDate:', sundayData ? {
            date: sundayData.date,
            start: sundayData.start?.length || 0,
            end: sundayData.end?.length || 0,
            changeover: sundayData.changeover?.length || 0
        } : 'NOT FOUND');

        console.log('\n✅ Check completed');
        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

checkSundayData();



