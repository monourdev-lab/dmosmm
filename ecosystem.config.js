module.exports = {
  apps: [{
    name: 'dmosmm-app',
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
      HOST: '0.0.0.0'
    },
    error_file: './logs/app-err.log',
    out_file: './logs/app-out.log',
    log_file: './logs/app-combined.log',
    time: true
  }, {
    name: 'dmosmm-tunnel',
    script: '/opt/homebrew/bin/lt',
    args: '--port 3000 --subdomain dmosmm',
    cwd: '/Users/mac/desktop/dmosmm',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '500M',
    error_file: './logs/tunnel-err.log',
    out_file: './logs/tunnel-out.log',
    log_file: './logs/tunnel-combined.log',
    time: true
  }]
};
