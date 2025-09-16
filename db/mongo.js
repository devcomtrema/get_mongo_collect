// db/mongo.js
const { MongoClient } = require('mongodb');

const uri = process.env.MONGO_URI;
if (!uri) {
    throw new Error('MONGO_URI environment variable not set!');
}

const client = new MongoClient(uri);
let dbConnection;

const connectToMongo = async () => {
    try {
        dbConnection = await client.connect();
        console.log('✅ Successfully connected to MongoDB!');
        return dbConnection;
    } catch (e) {
        console.error('🔥 Failed to connect to MongoDB', e);
        process.exit(1);
    }
};

const getClient = () => client;

module.exports = { connectToMongo, getClient };