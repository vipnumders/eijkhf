

const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const app = express();
const port = 3000;
const dataFilePath = path.join(__dirname, 'test_data.csv');
const memoryFilePath = path.join(__dirname, 'memory.json');

app.use(cors());
app.use(express.json({ limit: '50mb' })); // For parsing application/json
app.use(express.static(__dirname)); // Serve static files from the root directory

// Endpoint to get all data
app.get('/api/data', (req, res) => {
    fs.readFile(dataFilePath, 'utf8', (err, data) => {
        if (err) {
            console.error('Error reading data file:', err);
            return res.status(500).send('Error reading data file.');
        }
        res.type('text/csv');
        res.send(data);
    });
});

// Endpoint to add new data
app.post('/api/data', (req, res) => {
    const newData = req.body; // Expecting an array of arrays

    if (!Array.isArray(newData) || !newData.every(Array.isArray)) {
        return res.status(400).send('Invalid data format. Expected an array of arrays.');
    }

    // Convert array of arrays to CSV string
    const csvString = newData.map(row => row.join(',')).join('\n');

    fs.appendFile(dataFilePath, '\n' + csvString, 'utf8', (err) => {
        if (err) {
            console.error('Error writing to data file:', err);
            return res.status(500).send('Error writing to data file.');
        }
        res.status(200).send('Data added successfully.');
    });
});

// Initialize memory file if missing
function ensureMemoryFile(){
    if (!fs.existsSync(memoryFilePath)) {
        fs.writeFileSync(memoryFilePath, JSON.stringify({ customers: {} }, null, 2), 'utf8');
    }
}

// Get memory
app.get('/api/memory', (req, res) => {
    try {
        ensureMemoryFile();
        const data = fs.readFileSync(memoryFilePath, 'utf8');
        res.type('application/json').send(data);
    } catch (e) {
        console.error('Error reading memory:', e);
        res.status(500).send('Error reading memory');
    }
});

// Upsert customer memory: body { customerId, preferences }
app.post('/api/memory', (req, res) => {
    try {
        const { customerId, preferences } = req.body || {};
        if (!customerId || typeof preferences !== 'object') {
            return res.status(400).send('customerId and preferences are required');
        }
        ensureMemoryFile();
        const current = JSON.parse(fs.readFileSync(memoryFilePath, 'utf8'));
        current.customers = current.customers || {};
        current.customers[customerId] = { ...(current.customers[customerId] || {}), ...preferences, updatedAt: new Date().toISOString() };
        fs.writeFileSync(memoryFilePath, JSON.stringify(current, null, 2), 'utf8');
        res.status(200).json({ ok: true });
    } catch (e) {
        console.error('Error writing memory:', e);
        res.status(500).send('Error writing memory');
    }
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log('Serving files from:', __dirname);
});

