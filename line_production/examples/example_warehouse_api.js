/**
 * Contoh Penggunaan Warehouse API
 * File ini berisi contoh-contoh praktis penggunaan Warehouse API
 */

const WarehouseService = require('../services/warehouseService');

// Inisialisasi service
const warehouseService = new WarehouseService();

// ============================================
// CONTOH 1: Test Koneksi
// ============================================
async function contoh1_TestKoneksi() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 1: Test Koneksi');
    console.log('='.repeat(60));
    
    try {
        const result = await warehouseService.testConnection();
        if (result.success) {
            console.log('✅ Warehouse API connected!');
            console.log('   Base URL:', result.baseURL);
        } else {
            console.error('❌ Connection failed:', result.message);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// ============================================
// CONTOH 2: Get Token
// ============================================
async function contoh2_GetToken() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 2: Get Authentication Token');
    console.log('='.repeat(60));
    
    try {
        const token = await warehouseService.getToken();
        console.log('✅ Token received:');
        console.log('   Token:', token.substring(0, 50) + '...');
        console.log('   Length:', token.length, 'characters');
    } catch (error) {
        console.error('❌ Error getting token:', error.message);
    }
}

// ============================================
// CONTOH 3: Query Vendor by Marketing ID
// ============================================
async function contoh3_GetVendorByMarketingId() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 3: Query Vendor by Marketing ID');
    console.log('='.repeat(60));
    
    try {
        const marketingId = 'FBAS77558981';
        console.log('Searching for marketing ID:', marketingId);
        
        const result = await warehouseService.getVendorByMarketingId(marketingId, 1, 1, 'WMS');
        
        if (result.success && result.data && result.data.length > 0) {
            const vendor = result.data[0];
            console.log('\n✅ Vendor found:');
            console.log('   Marketing ID:', vendor.marketing_id || vendor.marketing_code);
            console.log('   Authenticity:', vendor.authenticity || vendor.authenticity_code);
            console.log('   Vendor Name:', vendor.vendor_name || vendor.nama_vendor);
            console.log('   Serial:', vendor.serial);
            console.log('   Delivery Date:', vendor.delivery_date || vendor.tanggal_kirim);
            
            if (vendor.roll_start_code && vendor.roll_end_code) {
                console.log('   Authenticity Range:', vendor.roll_start_code, '-', vendor.roll_end_code);
            }
        } else {
            console.log('❌ No vendor found for marketing ID:', marketingId);
        }
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// ============================================
// CONTOH 4: Query Vendor by Serial
// ============================================
async function contoh4_GetVendorBySerial() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 4: Query Vendor by Serial Number');
    console.log('='.repeat(60));
    
    try {
        const serial = '1300300624';
        console.log('Searching for serial:', serial);
        
        const result = await warehouseService.getVendorBySerial(serial, 1, 1);
        
        if (result.success && result.data && result.data.length > 0) {
            const vendor = result.data[0];
            console.log('\n✅ Vendor found:');
            console.log('   Serial:', vendor.serial);
            console.log('   Marketing ID:', vendor.marketing_id);
            console.log('   Authenticity:', vendor.authenticity);
            console.log('   Vendor Name:', vendor.vendor_name);
        } else {
            console.log('❌ No vendor found for serial:', serial);
        }
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// ============================================
// CONTOH 5: Query Vendor by Delivery Date
// ============================================
async function contoh5_GetVendorByDeliveryDate() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 5: Query Vendor by Delivery Date');
    console.log('='.repeat(60));
    
    try {
        const deliveryDate = '2023-05-20'; // Format: YYYY-MM-DD
        console.log('Searching for delivery date:', deliveryDate);
        
        const result = await warehouseService.getVendorByDeliveryDate(deliveryDate, 10, 1);
        
        console.log(`\n✅ Found ${result.data?.length || 0} vendor(s) for date ${deliveryDate}`);
        
        if (result.data && result.data.length > 0) {
            result.data.forEach((vendor, index) => {
                console.log(`\n   Vendor ${index + 1}:`);
                console.log('      Marketing ID:', vendor.marketing_id);
                console.log('      Authenticity:', vendor.authenticity);
                console.log('      Vendor Name:', vendor.vendor_name);
                console.log('      Serial:', vendor.serial);
            });
        }
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// ============================================
// CONTOH 6: Validasi Authenticity Code
// ============================================
async function contoh6_ValidasiAuthenticity(marketingId, authenticityCode) {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 6: Validasi Authenticity Code');
    console.log('='.repeat(60));
    
    try {
        console.log(`\n🔍 Validating authenticity:`);
        console.log(`   Marketing ID: ${marketingId}`);
        console.log(`   Authenticity Code: ${authenticityCode}`);
        
        // Get vendor data
        const vendor = await warehouseService.getVendorByMarketingId(marketingId);
        
        if (!vendor.success || !vendor.data || vendor.data.length === 0) {
            console.log('\n❌ Vendor not found');
            return { valid: false, reason: 'Vendor not found' };
        }
        
        const vendorData = vendor.data[0];
        const startCode = vendorData.roll_start_code || vendorData.authenticity;
        const endCode = vendorData.roll_end_code || (startCode + 1000);
        
        // Check if authenticity code is in range
        if (authenticityCode >= startCode && authenticityCode <= endCode) {
            console.log('\n✅ Authenticity code is VALID!');
            console.log(`   Range: ${startCode} - ${endCode}`);
            console.log(`   Code: ${authenticityCode}`);
            console.log(`   Vendor: ${vendorData.vendor_name || vendorData.nama_vendor}`);
            return {
                valid: true,
                vendor: vendorData,
                range: { start: startCode, end: endCode }
            };
        } else {
            console.log('\n❌ Authenticity code is INVALID (out of range)');
            console.log(`   Expected range: ${startCode} - ${endCode}`);
            console.log(`   Provided code: ${authenticityCode}`);
            return {
                valid: false,
                reason: 'Code out of range',
                range: { start: startCode, end: endCode }
            };
        }
    } catch (error) {
        console.error('\n❌ Error validating authenticity:', error.message);
        return { valid: false, reason: error.message };
    }
}

// ============================================
// CONTOH 7: Query Repacking Data
// ============================================
async function contoh7_GetRepacking() {
    console.log('\n' + '='.repeat(60));
    console.log('CONTOH 7: Query Repacking Data');
    console.log('='.repeat(60));
    
    try {
        const authenticityId = '01024585539';
        console.log('Searching repacking for authenticity ID:', authenticityId);
        
        const result = await warehouseService.getRepackingByAuthenticityId(authenticityId, 'CRM');
        
        console.log('\n✅ Repacking data:');
        console.log(JSON.stringify(result, null, 2));
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

// ============================================
// MAIN: Jalankan Semua Contoh
// ============================================
async function runAllExamples() {
    console.log('\n' + '='.repeat(60));
    console.log('  WAREHOUSE API - CONTOH PENGGUNAAN');
    console.log('='.repeat(60));
    
    // Uncomment contoh yang ingin dijalankan
    
    await contoh2_GetToken();
    // await contoh3_GetVendorByMarketingId();
    // await contoh4_GetVendorBySerial();
    // await contoh5_GetVendorByDeliveryDate();
    // await contoh6_ValidasiAuthenticity('FBAS77558981', 1000001);
    // await contoh7_GetRepacking();
    
    console.log('\n' + '='.repeat(60));
    console.log('  SELESAI');
    console.log('='.repeat(60) + '\n');
}

// Export functions untuk digunakan di file lain
module.exports = {
    contoh1_TestKoneksi,
    contoh2_GetToken,
    contoh3_GetVendorByMarketingId,
    contoh4_GetVendorBySerial,
    contoh5_GetVendorByDeliveryDate,
    contoh6_ValidasiAuthenticity,
    contoh7_GetRepacking
};

// Jalankan jika file ini di-run langsung
if (require.main === module) {
    runAllExamples().catch(error => {
        console.error('Unexpected error:', error);
        process.exit(1);
    });
}


