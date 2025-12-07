const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const db = require('./db');

const RAW_DATA_DIR = path.join(__dirname, 'raw_data');

// Helper: Convert DD/MM/YYYY or DD-MM-YYYY to MySQL YYYY-MM-DD
const normalizeDate = (dateStr) => {
    if (!dateStr) return null;
    // Split by either / or -
    const parts = dateStr.split(/[-/]/);
    
    // Assuming format is Day-Month-Year based on your prompt
    if (parts.length === 3) {
        const day = parts[0].padStart(2, '0');
        const month = parts[1].padStart(2, '0');
        const year = parts[2];
        return `${year}-${month}-${day}`;
    }
    return null; // Invalid format
};

// Helper: Clean number strings (remove % signs, handle commas)
const parseDecimal = (val) => {
    if (!val) return 0;
    // Remove % and commas, then convert to float
    return parseFloat(val.replace('%', '').replace(/,/g, ''));
};

const processFile = (filePath, fileName) => {
    return new Promise((resolve, reject) => {
        const results = [];
        
        // Extract currency pair from filename (e.g., "AUD_USD 1-1-2022...")
        // We take the first part before the first space
        const currencyPair = fileName.split(' ')[0]; 

        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => {
                // Map CSV columns to DB variables
                // Note: CSV keys must match the header in your file exactly
                const formattedRow = {
                    pair: currencyPair,
                    date: normalizeDate(data['Date']),
                    // PDF Source 13: Price is the Closing rate
                    close: parseDecimal(data['Price']), 
                    open: parseDecimal(data['Open']),
                    high: parseDecimal(data['High']),
                    low: parseDecimal(data['Low']),
                    change: parseDecimal(data['Change %'])
                };
                
                if(formattedRow.date) {
                    results.push(Object.values(formattedRow));
                }
            })
            .on('end', async () => {
                if (results.length > 0) {
                    try {
                        // Batch insert for performance
                        const query = `
                            INSERT IGNORE INTO exchange_rates 
                            (currency_pair, rate_date, close_price, open_price, high_price, low_price, change_percent) 
                            VALUES ?
                        `;
                        await db.query(query, [results]);
                        console.log(`Successfully ingested ${results.length} rows for ${currencyPair}`);
                        resolve();
                    } catch (err) {
                        console.error(`Error inserting data for ${currencyPair}:`, err);
                        reject(err);
                    }
                } else {
                    console.log(`No valid data found in ${fileName}`);
                    resolve();
                }
            });
    });
};

const runIngestion = async () => {
    try {
        const files = fs.readdirSync(RAW_DATA_DIR);
        
        console.log(`Found ${files.length} files. Starting ingestion...`);

        for (const file of files) {
            if (file.endsWith('.csv')) {
                await processFile(path.join(RAW_DATA_DIR, file), file);
            }
        }
        console.log('All files processed.');
        process.exit(0);
    } catch (error) {
        console.error('Ingestion failed:', error);
        process.exit(1);
    }
};

runIngestion();