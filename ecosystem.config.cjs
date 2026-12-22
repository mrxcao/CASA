// PM2 na VPS: pm2 start ecosystem.config.cjs
module.exports = {
  apps: [
    {
      name: 'casa-api',
      script: 'src/server.js',
      node_args: '--env-file=.env',
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
    },
  ],
};
