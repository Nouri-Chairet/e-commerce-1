module.exports = {
  apps: [
    {
      name: "sancymode-api",
      script: "src/server.js",
      cwd: "./server",
      instances: "max",
      exec_mode: "cluster",
      env: {
        NODE_ENV: "development",
        PORT: 5000,
      },
      env_production: {
        NODE_ENV: "production",
        PORT: 5000,
      },
      error_file: "./logs/pm2-error.log",
      out_file: "./logs/pm2-out.log",
      merge_logs: true,
      log_date_format: "YYYY-MM-DD HH:mm:ss Z",
      max_memory_restart: "300M",
      watch: false,
      autorestart: true,
    },
  ],
};
