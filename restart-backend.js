import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Kill any existing backend processes
const killProcess = spawn('taskkill', ['/F', '/IM', 'node.exe'], { stdio: 'inherit' });

killProcess.on('close', () => {
  console.log('Starting backend...');
  
  // Start the backend
  const backend = spawn('npm', ['run', 'dev'], {
    cwd: path.join(__dirname, 'backend'),
    stdio: 'inherit',
    shell: true
  });

  backend.on('error', (err) => {
    console.error('Failed to start backend:', err);
  });
});