// Vercel serverless entry. Note: WebSockets do not run on Vercel; the client automatically
// falls back to polling every few seconds, so live updates still appear.
module.exports = require('../src/app');
