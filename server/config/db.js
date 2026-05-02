const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`✅ MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`);
    console.log('⏳ Server will continue running. API routes require a database connection.');
    // Retry connection after 10 seconds
    setTimeout(connectDB, 10000);
  }
};

module.exports = connectDB;
