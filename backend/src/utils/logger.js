const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logFile = path.join(logsDir, 'app.log');

const logger = {
  info: (message, data = {}) => {
    const timestamp = new Date().toISOString();
    const log = `[${timestamp}] INFO: ${message} ${JSON.stringify(data)}\n`;
    console.log(log);
    fs.appendFileSync(logFile, log);
  },

  error: (message, error = {}) => {
    const timestamp = new Date().toISOString();
    const log = `[${timestamp}] ERROR: ${message} ${JSON.stringify(error)}\n`;
    console.error(log);
    fs.appendFileSync(logFile, log);
  },

  warn: (message, data = {}) => {
    const timestamp = new Date().toISOString();
    const log = `[${timestamp}] WARN: ${message} ${JSON.stringify(data)}\n`;
    console.warn(log);
    fs.appendFileSync(logFile, log);
  },

  debug: (message, data = {}) => {
    if (process.env.DEBUG === 'true') {
      const timestamp = new Date().toISOString();
      const log = `[${timestamp}] DEBUG: ${message} ${JSON.stringify(data)}\n`;
      console.log(log);
      fs.appendFileSync(logFile, log);
    }
  },
};

module.exports = logger;
