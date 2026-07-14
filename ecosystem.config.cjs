// PM2 process definition for the Lensmyth demo server.
//
//   pm2 start ecosystem.config.cjs   # start (fork mode)
//   pm2 logs lensmyth-demo               # tail logs
//   pm2 reload lensmyth-demo             # graceful restart
//   pm2 delete lensmyth-demo             # stop & remove
//
// server.js serves the repo (demo at /examples/hud/) on 127.0.0.1:4201 —
// put an HTTPS reverse proxy / tunnel in front to reach the glasses.
// NOTE: .cjs because the package is ESM ("type": "module") and PM2 loads
// this config with require().

module.exports = {
  apps: [
    {
      name: 'lensmyth-demo',
      script: './server.js',
      cwd: __dirname,

      // Single forked Node process — not cluster mode.
      exec_mode: 'fork',
      instances: 1,
      interpreter: 'node',

      env: {
        NODE_ENV: 'production',
        HOST: '127.0.0.1',
        PORT: 4201,
      },

      autorestart: true,
      max_restarts: 10,
      min_uptime: '5s',
      watch: false,
      kill_timeout: 5000, // matches server.js graceful-shutdown failsafe
      time: true,         // timestamp PM2 log lines
    },
  ],
};
