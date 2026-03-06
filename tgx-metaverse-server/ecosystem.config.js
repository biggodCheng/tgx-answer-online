module.exports = {
  /**
   * Application configuration section
   * http://pm2.keymetrics.io/docs/usage/application-declaration/
   */
  apps: [
    // Quiz PK Game Backend
    {
      name: 'quiz-pk-backend',
      script: './dist/index.js',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'development',
        PORT: 3001,
        MYSQL_HOST: 'localhost',
        MYSQL_PORT: 3306,
        MYSQL_USER: 'root',
        MYSQL_PASSWORD: 'password',
        MYSQL_DATABASE: 'quiz_pk_game'
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001,
        MYSQL_HOST: process.env.MYSQL_HOST || 'localhost',
        MYSQL_PORT: 3306,
        MYSQL_USER: process.env.MYSQL_USER || 'root',
        MYSQL_PASSWORD: process.env.MYSQL_PASSWORD,
        MYSQL_DATABASE: 'quiz_pk_game'
      },
      env_staging: {
        NODE_ENV: 'staging',
        PORT: 3001,
        MYSQL_HOST: process.env.MYSQL_HOST || 'localhost',
        MYSQL_PORT: 3306,
        MYSQL_USER: process.env.MYSQL_USER || 'root',
        MYSQL_PASSWORD: process.env.MYSQL_PASSWORD,
        MYSQL_DATABASE: 'quiz_pk_game_staging'
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s'
    }
  ]
};
