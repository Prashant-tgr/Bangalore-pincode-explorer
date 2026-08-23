const path = require('path');
const express = require('express');
const pincodeRoutes = require('./routes/pincodes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use('/api', pincodeRoutes);

// Serve the frontend (static files)
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Bangalore Pincode Explorer running at http://localhost:${PORT}`);
});
