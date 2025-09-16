// routes/api.js
const express = require('express');
const { getClient } = require('../db/mongo');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// ROUTE 0: List all databases
router.get('/databases', async (req, res) => {
    try {
        const client = getClient();
        const adminDb = client.db().admin();
        const dbs = await adminDb.listDatabases();
        res.json(dbs.databases);
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
});

// ROUTE 1: List all collections in a database
router.get('/databases/:dbName/collections', async (req, res) => {
    try {
        const client = getClient();
        const dbName = req.params.dbName;
        const db = client.db(dbName);
        const collections = await db.listCollections().toArray();
        res.json(collections);
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
});

// ROUTE 2: Get all documents from a collection
router.get('/databases/:dbName/collections/:collectionName', async (req, res) => {
    try {
        const client = getClient();
        const { dbName, collectionName } = req.params;
        const collection = client.db(dbName).collection(collectionName);
        const data = await collection.find({}).toArray();
        res.json(data);
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
});

// ROUTE 3: Backup all collections in a database
// Changed to POST because this action has side-effects (creates files)
router.post('/databases/:dbName/backup', async (req, res) => {
    try {
        const client = getClient();
        const dbName = req.params.dbName;
        const db = client.db(dbName);
        const backupDir = path.join(__dirname, '..', 'backups', dbName);

        if (!fs.existsSync(backupDir)) {
            fs.mkdirSync(backupDir, { recursive: true });
        }

        const collections = await db.listCollections().toArray();
        const backedUpFiles = [];

        for (const c of collections) {
            const collection = db.collection(c.name);
            const data = await collection.find({}).toArray();
            const filePath = path.join(backupDir, `${c.name}.json`);
            fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
            backedUpFiles.push(`${c.name}.json`);
        }

        res.json({
            message: `✅ Backup for '${dbName}' complete!`,
            files: backedUpFiles,
        });
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
});

module.exports = router;