const express = require('express');
const cors = require('cors');
const { WebSocketServer } = require('ws');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/passenger_monitoring';

app.use(cors());
app.use(express.json());

// MongoDB Schema
const statusSchema = new mongoose.Schema({
  jeepneyId: String,
  timestamp: { type: Date, default: Date.now },
  passengerCount: Number,
  maxCapacity: Number,
  isOverloaded: Boolean,
  location: {
    lat: Number,
    lng: Number
  },
  nextStop: String,
  event: String
});
const JeepneyStatus = mongoose.model('JeepneyStatus', statusSchema);

// Connect to MongoDB
mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

// REST API: Get latest dashboard data
app.get('/api/dashboard', async (req, res) => {
  const latest = await JeepneyStatus.findOne().sort({ timestamp: -1 });
  if (latest) {
    res.json(latest);
  } else {
    // fallback mock data
    res.json({
      jeepneyId: '001',
      passengerCount: 18,
      maxCapacity: 20,
      isOverloaded: true,
      location: { lat: 14.5995, lng: 120.9842 },
      nextStop: 'Quiapo Church',
      logs: [
        { timestamp: '2025-08-16 08:00', event: 'Start Route', location: 'Garage' },
        { timestamp: '2025-08-16 08:15', event: 'Stop Pin', location: 'Quiapo Church' },
        { timestamp: '2025-08-16 08:20', event: 'Passenger Boarded', location: 'Quiapo Church' },
        { timestamp: '2025-08-16 08:30', event: 'Overload Alert', location: 'On Route' },
        { timestamp: '2025-08-16 08:45', event: 'Stop Pin', location: 'Recto Ave' },
      ]
    });
  }
});

// REST API: Post new status (from hardware)
app.post('/api/status', async (req, res) => {
  try {
    const status = new JeepneyStatus(req.body);
    await status.save();
    res.status(201).json({ message: 'Status saved', status });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// WebSocket for real-time updates
const server = app.listen(PORT, () => {
  console.log(`Backend API running on port ${PORT}`);
});

const wss = new WebSocketServer({ server });
wss.on('connection', async ws => {
  // Send latest status on connect
  const latest = await JeepneyStatus.findOne().sort({ timestamp: -1 });
  ws.send(JSON.stringify(latest));
  // Watch for new inserts and send updates
  const changeStream = JeepneyStatus.watch();
  changeStream.on('change', async () => {
    const updated = await JeepneyStatus.findOne().sort({ timestamp: -1 });
    ws.send(JSON.stringify(updated));
  });
  ws.on('close', () => changeStream.close());
});
