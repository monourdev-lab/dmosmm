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
      HOST: '127.0.0.1' // Localhost only for security
    },
    error_file: './logs/app-err.log',
    out_file: './logs/app-out.log',
    log_file: './logs/app-combined.log',
    time: true
  }, {
    name: 'dmosmm-cloudflare-tunnel',
    script: 'cloudflared',
    args: 'tunnel --url http://localhost:3000 --no-autoupdate',
    cwd: '/Users/mac/desktop/dmosmm',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '200M',
    env: {
      NODE_ENV: 'production'
      // No passwords needed - Cloudflare handles authentication automatically
    },
    error_file: './logs/tunnel-err.log',
    out_file: './logs/tunnel-out.log',
    log_file: './logs/tunnel-combined.log',
    time: true
  }]
};
