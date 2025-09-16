// index.js
require('dotenv').config();
const express = require('express');
const path = require('path');
const { connectToMongo } = require('./db/mongo');
const apiRoutes = require('./routes/api');

const app = express();
const port = 3000;

async function main() {
    await connectToMongo();

    // Serve static files from the 'public' directory
    app.use(express.static(path.join(__dirname, 'public')));

    // Use the API routes, prefixing them with /api
    app.use('/api', apiRoutes);

    app.listen(port, () => {
        console.log(`🚀 Server running at http://localhost:${port}`);
    });
}

main();