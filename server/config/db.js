const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || process.env.MONGO_URL || process.env.MONGO_URI;
    if (!uri) {
      console.error('❌ MongoDB URI is not defined in environment variables. Please set MONGODB_URI.');
      return;
    }
    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    console.log('⏳ Server will continue running. API routes require a database connection.');
    // Retry connection after 10 seconds
    setTimeout(connectDB, 10000);
  }
};

module.exports = connectDB;
