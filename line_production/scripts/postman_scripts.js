/**
 * Postman Scripts untuk Collection
 * Script-script yang bisa digunakan di Postman Collection
 */

// ============================================
// 1. Auto-Save Token (untuk Get Token request)
// ============================================
// Copy script ini ke tab "Tests" di request "Get Token"

const autoSaveTokenScript = `
// Auto-save token to collection variable
if (pm.response.code === 200) {
    const responseJson = pm.response.json();
    
    // Handle different response formats
    let token = null;
    if (responseJson.token) {
        token = responseJson.token;
    } else if (responseJson.success && responseJson.data && responseJson.data.token) {
        token = responseJson.data.token;
    } else if (responseJson.data && responseJson.data.token) {
        token = responseJson.data.token;
    }
    
    if (token) {
        // Save to collection variable
        pm.collectionVariables.set("token", token);
        console.log("✅ Token saved to collection variable");
        
        // Also save to environment if using environment
        if (pm.environment.get("token") !== undefined) {
            pm.environment.set("token", token);
            console.log("✅ Token saved to environment variable");
        }
        
        // Show token preview
        const tokenPreview = token.substring(0, 50) + "...";
        console.log("Token preview: " + tokenPreview);
    } else {
        console.log("⚠️ Token not found in response");
    }
} else {
    console.log("❌ Failed to get token. Status: " + pm.response.code);
}
`;

// ============================================
// 2. Auto-Get Token (untuk Repacking request)
// ============================================
// Copy script ini ke tab "Pre-request Script" di request "Repacking by Authenticity Id"

const autoGetTokenScript = `
// Auto-get token if not set or expired
const token = pm.collectionVariables.get("token");

if (!token) {
    console.log("🔑 Token not found, getting new token...");
    
    const warehouseUrl = pm.collectionVariables.get("warehouse");
    if (!warehouseUrl) {
        console.log("❌ Warehouse URL not set in collection variables");
        return;
    }
    
    pm.sendRequest({
        url: warehouseUrl + "/get-token",
        method: 'POST',
        header: {
            'Content-Type': 'application/json'
        },
        body: {
            mode: 'raw',
            raw: JSON.stringify({
                username: "foom",
                password: "foom"
            })
        }
    }, function (err, res) {
        if (err) {
            console.log("❌ Error getting token: " + err);
            return;
        }
        
        if (res.code === 200) {
            const responseJson = res.json();
            let newToken = null;
            
            if (responseJson.token) {
                newToken = responseJson.token;
            } else if (responseJson.success && responseJson.data && responseJson.data.token) {
                newToken = responseJson.data.token;
            }
            
            if (newToken) {
                pm.collectionVariables.set("token", newToken);
                console.log("✅ Token auto-retrieved and saved");
            } else {
                console.log("⚠️ Token not found in response");
            }
        } else {
            console.log("❌ Failed to get token. Status: " + res.code);
        }
    });
} else {
    console.log("✅ Token already available");
}
`;

// ============================================
// 3. Test Scripts untuk Vendor Requests
// ============================================
// Copy script ini ke tab "Tests" di request vendor

const vendorTestScript = `
// Test status code
pm.test("Status code is 200", function () {
    pm.response.to.have.status(200);
});

// Test response format
pm.test("Response has success field", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('success');
    pm.expect(jsonData.success).to.be.true;
});

// Test data structure
pm.test("Response has data array", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('data');
    pm.expect(jsonData.data).to.be.an('array');
});

// Test pagination (if exists)
if (pm.response.json().pagination) {
    pm.test("Response has pagination", function () {
        const jsonData = pm.response.json();
        pm.expect(jsonData.pagination).to.be.an('object');
        pm.expect(jsonData.pagination).to.have.property('page');
        pm.expect(jsonData.pagination).to.have.property('limit');
    });
}

// Test data structure (if data exists)
if (pm.response.json().data && pm.response.json().data.length > 0) {
    pm.test("Vendor data has required fields", function () {
        const vendor = pm.response.json().data[0];
        pm.expect(vendor).to.have.property('id');
        pm.expect(vendor).to.have.property('roll');
        pm.expect(vendor).to.have.property('authenticity_code');
    });
}
`;

// ============================================
// 4. Test Script untuk Repacking Request
// ============================================

const repackingTestScript = `
// Test status code
pm.test("Status code is 200 or 404", function () {
    pm.expect(pm.response.code).to.be.oneOf([200, 404]);
});

// Test response format
pm.test("Response has success field", function () {
    const jsonData = pm.response.json();
    pm.expect(jsonData).to.have.property('success');
});

// Test data structure (if success)
if (pm.response.json().success && pm.response.json().data) {
    pm.test("Repacking data has required fields", function () {
        const repacking = pm.response.json().data;
        pm.expect(repacking).to.have.property('authenticity_id');
        pm.expect(repacking).to.have.property('repacking_id');
    });
}
`;

// ============================================
// 5. Collection Pre-request Script
// ============================================
// Copy script ini ke Collection → Edit → Pre-request Script

const collectionPreRequestScript = `
// Set default warehouse URL if not set
if (!pm.collectionVariables.get("warehouse")) {
    console.log("⚠️ Warehouse URL not set. Please set it in collection variables.");
}

// Log request info
console.log("📡 Request: " + pm.request.name);
console.log("🔗 URL: " + pm.request.url.toString());
`;

// ============================================
// Export semua scripts
// ============================================

module.exports = {
    autoSaveToken: autoSaveTokenScript,
    autoGetToken: autoGetTokenScript,
    vendorTest: vendorTestScript,
    repackingTest: repackingTestScript,
    collectionPreRequest: collectionPreRequestScript
};

// Print semua scripts jika dijalankan langsung
if (require.main === module) {
    console.log('='.repeat(60));
    console.log('Postman Scripts for API Authenticity Collection');
    console.log('='.repeat(60));
    console.log('\n1. AUTO-SAVE TOKEN (Get Token → Tests tab):');
    console.log('-'.repeat(60));
    console.log(autoSaveTokenScript);
    
    console.log('\n2. AUTO-GET TOKEN (Repacking → Pre-request Script tab):');
    console.log('-'.repeat(60));
    console.log(autoGetTokenScript);
    
    console.log('\n3. VENDOR TEST (Vendor requests → Tests tab):');
    console.log('-'.repeat(60));
    console.log(vendorTestScript);
    
    console.log('\n4. REPACKING TEST (Repacking → Tests tab):');
    console.log('-'.repeat(60));
    console.log(repackingTestScript);
    
    console.log('\n5. COLLECTION PRE-REQUEST (Collection → Pre-request Script):');
    console.log('-'.repeat(60));
    console.log(collectionPreRequestScript);
    
    console.log('\n' + '='.repeat(60));
    console.log('Copy the scripts above to your Postman collection');
    console.log('='.repeat(60));
}


