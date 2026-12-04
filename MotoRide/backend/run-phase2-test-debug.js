#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const BACKEND_DIR = __dirname;
const SERVER_FILE = path.join(BACKEND_DIR, 'src', 'server.js');
const TEST_FILE = path.join(BACKEND_DIR, 'test-phase2-integration.js');

console.log('🚀 Starting server...\n');

// Start server with stdio='inherit' to see console.log
const server = spawn('node', [SERVER_FILE], {
  cwd: BACKEND_DIR,
  stdio: ['ignore', 'pipe', 'pipe'],  // capture stdout and stderr
  shell: false
});

let serverOutput = '';
let serverErrors = '';

server.stdout.on('data', (data) => {
  const msg = data.toString();
  serverOutput += msg;
  console.log('[SERVER]', msg.trim());
});

server.stderr.on('data', (data) => {
  const msg = data.toString();
  serverErrors += msg;
  console.log('[SERVER ERR]', msg.trim());
});

server.on('error', (err) => {
  console.error('✗ Failed to start server:', err);
  process.exit(1);
});

// Run test after 2 seconds
setTimeout(() => {
  console.log('\n📋 Running tests...\n');
  
  const test = spawn('node', [TEST_FILE], {
    cwd: BACKEND_DIR,
    stdio: 'inherit'
  });

  test.on('exit', (code) => {
    console.log('\n🛑 Stopping server...');
    server.kill();
    process.exit(code);
  });

  test.on('error', (err) => {
    console.error('✗ Test failed:', err);
    server.kill();
    process.exit(1);
  });
}, 2000);
