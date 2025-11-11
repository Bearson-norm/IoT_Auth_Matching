/**
 * Warehouse MO Service
 * Service untuk mendapatkan data MO dan Transfer Number dari Warehouse API
 */

const WarehouseService = require('./warehouseService');

class WarehouseMOService {
    constructor() {
        this.warehouseService = new WarehouseService();
    }

    /**
     * Get MO list yang sedang diproduksi berdasarkan delivery date
     * Menggunakan vendor data dari warehouse API
     */
    async getMOListByDate(deliveryDate = null) {
        try {
            // Jika tidak ada date, gunakan hari ini
            if (!deliveryDate) {
                const today = new Date();
                deliveryDate = today.toISOString().split('T')[0]; // YYYY-MM-DD
            }

            // Get vendor data by delivery date
            const result = await this.warehouseService.getVendorByDeliveryDate(deliveryDate, 100, 1);

            if (!result.success || !result.data || result.data.length === 0) {
                return {
                    success: true,
                    data: [],
                    message: 'No MO found for the specified date'
                };
            }

            // Extract unique MO numbers from vendor data
            // Asumsi: MO number bisa dari marketing_code atau field lain
            const moList = [];
            const seenMOs = new Set();

            result.data.forEach(vendor => {
                // Coba extract MO dari berbagai field
                let moNumber = null;
                
                // Option 1: MO dari marketing_code (jika format sesuai)
                if (vendor.marketing_code) {
                    moNumber = vendor.marketing_code;
                }
                
                // Option 2: MO dari serial (jika format sesuai)
                if (!moNumber && vendor.serial) {
                    moNumber = vendor.serial;
                }

                // Option 3: MO dari field khusus (jika ada)
                if (!moNumber && vendor.mo_number) {
                    moNumber = vendor.mo_number;
                }

                if (moNumber && !seenMOs.has(moNumber)) {
                    seenMOs.add(moNumber);
                    moList.push({
                        mo_number: moNumber,
                        marketing_code: vendor.marketing_code,
                        sku_name: vendor.marketing_code, // Default SKU = marketing_code
                        vendor_name: vendor.nama_vendor || vendor.vendor_name,
                        delivery_date: vendor.tanggal_kirim || vendor.delivery_date,
                        authenticity_start: vendor.roll_start_code || vendor.authenticity_code,
                        authenticity_end: vendor.roll_end_code,
                        roll: vendor.roll
                    });
                }
            });

            return {
                success: true,
                data: moList,
                date: deliveryDate,
                total: moList.length
            };
        } catch (error) {
            console.error('[WarehouseMOService] Error getting MO list:', error);
            return {
                success: false,
                error: error.message || 'Failed to get MO list',
                data: []
            };
        }
    }

    /**
     * Get MO details by MO number atau marketing code
     */
    async getMOByNumber(moNumber) {
        try {
            // Try to get by marketing code first
            let result = await this.warehouseService.getVendorByMarketingId(moNumber, 1, 1, 'WMS');

            // If not found, try by serial
            if (!result.success || !result.data || result.data.length === 0) {
                console.log(`[WarehouseMOService] Marketing ID search failed, trying serial for: ${moNumber}`);
                result = await this.warehouseService.getVendorBySerial(moNumber, 1, 1);
            }

            if (!result.success || !result.data || result.data.length === 0) {
                console.log(`[WarehouseMOService] MO not found: ${moNumber}`);
                return {
                    success: false,
                    error: 'MO not found',
                    message: `No vendor data found for MO number: ${moNumber}. Please check if the MO number exists in warehouse system.`,
                    data: null
                };
            }

            const vendor = result.data[0];
            console.log(`[WarehouseMOService] MO found: ${moNumber}`, {
                marketing_code: vendor.marketing_code,
                vendor_name: vendor.nama_vendor || vendor.vendor_name
            });

            return {
                success: true,
                data: {
                    mo_number: moNumber,
                    marketing_code: vendor.marketing_code || moNumber,
                    sku_name: vendor.marketing_code || moNumber, // SKU = marketing_code
                    vendor_name: vendor.nama_vendor || vendor.vendor_name,
                    delivery_date: vendor.tanggal_kirim || vendor.delivery_date,
                    authenticity_start: vendor.roll_start_code || vendor.authenticity_code,
                    authenticity_end: vendor.roll_end_code,
                    roll: vendor.roll,
                    serial: vendor.serial
                }
            };
        } catch (error) {
            console.error('[WarehouseMOService] Error getting MO:', error);
            return {
                success: false,
                error: error.message || 'Failed to get MO',
                message: `Error retrieving MO data: ${error.message || error.error || 'Unknown error'}`,
                data: null
            };
        }
    }

    /**
     * Get Transfer Number (Internal Transfer) dari warehouse
     * Transfer number biasanya dari field transfer_id atau picking name
     */
    async getTransferNumbersByDate(deliveryDate = null) {
        try {
            if (!deliveryDate) {
                const today = new Date();
                deliveryDate = today.toISOString().split('T')[0];
            }

            // Get vendor data
            const result = await this.warehouseService.getVendorByDeliveryDate(deliveryDate, 100, 1);

            if (!result.success || !result.data || result.data.length === 0) {
                return {
                    success: true,
                    data: [],
                    message: 'No transfer found for the specified date'
                };
            }

            // Extract transfer numbers
            // Asumsi: transfer number bisa dari roll, serial, atau field khusus
            const transfers = [];
            const seenTransfers = new Set();

            result.data.forEach(vendor => {
                let transferNumber = null;

                // Option 1: Transfer dari roll
                if (vendor.roll) {
                    transferNumber = `TRF-${vendor.roll}`;
                }

                // Option 2: Transfer dari field khusus (jika ada)
                if (vendor.transfer_id) {
                    transferNumber = vendor.transfer_id;
                }

                // Option 3: Transfer dari serial (jika format sesuai)
                if (!transferNumber && vendor.serial) {
                    transferNumber = `TRF-${vendor.serial}`;
                }

                if (transferNumber && !seenTransfers.has(transferNumber)) {
                    seenTransfers.add(transferNumber);
                    transfers.push({
                        transfer_number: transferNumber,
                        mo_number: vendor.marketing_code || vendor.serial,
                        sku_name: vendor.marketing_code,
                        delivery_date: vendor.tanggal_kirim || vendor.delivery_date,
                        vendor_name: vendor.nama_vendor || vendor.vendor_name
                    });
                }
            });

            return {
                success: true,
                data: transfers,
                date: deliveryDate,
                total: transfers.length
            };
        } catch (error) {
            console.error('[WarehouseMOService] Error getting transfer numbers:', error);
            return {
                success: false,
                error: error.message || 'Failed to get transfer numbers',
                data: []
            };
        }
    }

    /**
     * Get SKU name by MO number
     */
    async getSKUByMO(moNumber) {
        try {
            const moData = await this.getMOByNumber(moNumber);
            
            if (!moData.success || !moData.data) {
                return {
                    success: false,
                    error: 'MO not found',
                    sku_name: null
                };
            }

            return {
                success: true,
                sku_name: moData.data.sku_name,
                mo_data: moData.data
            };
        } catch (error) {
            console.error('[WarehouseMOService] Error getting SKU:', error);
            return {
                success: false,
                error: error.message,
                sku_name: null
            };
        }
    }

    /**
     * Search MO by keyword (marketing code, serial, atau MO number)
     */
    async searchMO(keyword, limit = 10) {
        try {
            const results = [];
            const errors = [];

            // Search by marketing code
            try {
                const byMarketing = await this.warehouseService.getVendorByMarketingId(keyword, limit, 1, 'WMS');
                if (byMarketing.success && byMarketing.data && byMarketing.data.length > 0) {
                    byMarketing.data.forEach(vendor => {
                        results.push({
                            mo_number: vendor.marketing_code || keyword,
                            sku_name: vendor.marketing_code,
                            vendor_name: vendor.nama_vendor || vendor.vendor_name,
                            delivery_date: vendor.tanggal_kirim || vendor.delivery_date,
                            source: 'marketing_code'
                        });
                    });
                } else if (byMarketing.error) {
                    errors.push(`Marketing ID search: ${byMarketing.error}`);
                }
            } catch (e) {
                console.warn('[WarehouseMOService] Error searching by marketing ID:', e.message);
                errors.push(`Marketing ID search failed: ${e.message}`);
            }

            // Search by serial (only if marketing code search didn't find anything)
            if (results.length === 0) {
                try {
                    const bySerial = await this.warehouseService.getVendorBySerial(keyword, limit, 1);
                    if (bySerial.success && bySerial.data && bySerial.data.length > 0) {
                        bySerial.data.forEach(vendor => {
                            results.push({
                                mo_number: vendor.serial || keyword,
                                sku_name: vendor.marketing_code || vendor.serial,
                                vendor_name: vendor.nama_vendor || vendor.vendor_name,
                                delivery_date: vendor.tanggal_kirim || vendor.delivery_date,
                                source: 'serial'
                            });
                        });
                    } else if (bySerial.error) {
                        errors.push(`Serial search: ${bySerial.error}`);
                    }
                } catch (e) {
                    console.warn('[WarehouseMOService] Error searching by serial:', e.message);
                    errors.push(`Serial search failed: ${e.message}`);
                }
            }

            // Remove duplicates
            const uniqueResults = [];
            const seen = new Set();
            results.forEach(item => {
                const key = item.mo_number;
                if (!seen.has(key)) {
                    seen.add(key);
                    uniqueResults.push(item);
                }
            });

            // If no results but we have errors, return error info
            if (uniqueResults.length === 0 && errors.length > 0) {
                return {
                    success: false,
                    error: 'MO not found',
                    message: errors.join('; '),
                    data: []
                };
            }

            return {
                success: true,
                data: uniqueResults.slice(0, limit),
                total: uniqueResults.length,
                warnings: errors.length > 0 ? errors : undefined
            };
        } catch (error) {
            console.error('[WarehouseMOService] Error searching MO:', error);
            return {
                success: false,
                error: error.message || 'Failed to search MO',
                data: []
            };
        }
    }
}

module.exports = WarehouseMOService;

