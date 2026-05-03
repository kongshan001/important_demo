const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const PROJECT_ROOT = path.resolve(__dirname, '..');

app.use(express.static(__dirname));

// --- API: read config.json ---
app.get('/api/config', (req, res) => {
  try {
    const configPath = path.join(PROJECT_ROOT, '.kanban', 'config.json');
    const data = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read config.json', detail: err.message });
  }
});

// --- API: read workflow.json ---
app.get('/api/workflow', (req, res) => {
  try {
    const workflowPath = path.join(PROJECT_ROOT, '.kanban', 'workflow.json');
    const data = JSON.parse(fs.readFileSync(workflowPath, 'utf-8'));
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read workflow.json', detail: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Dashboard running at http://localhost:${PORT}`);
});
