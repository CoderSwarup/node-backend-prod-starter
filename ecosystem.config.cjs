module.exports = {
  apps: [
    {
      name: 'backend-prod',
      script: 'dist/server.js',
      instances: 2,
      exec_mode: 'cluster',
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env_file: '.env.production',
      env_production: {
        NODE_ENV: 'PRODUCTION'
      },
      env: {
        NODE_ENV: 'DEVELOPMENT'
      }
    }
  ]
}
