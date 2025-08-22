module.exports = {
  apps: [{
    name: 'dmosmm-local',
    script: 'npm',
    args: 'start',
    cwd: '/Users/mac/desktop/dmosmm',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3000,
      HOST: '127.0.0.1' // Localhost only - no external access
    },
    error_file: './logs/app-err.log',
    out_file: './logs/app-out.log',
    log_file: './logs/app-combined.log',
    time: true
  }]
};
