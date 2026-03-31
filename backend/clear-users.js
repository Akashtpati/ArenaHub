const { execSync } = require('child_process');
const psql = 'C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe';
const env = { ...process.env, PGPASSWORD: 'smartech' };

const run = (sql) => execSync(`"${psql}" -U postgres -d arenahub -c "${sql}"`, { env }).toString();

console.log(run('DELETE FROM users;'));
console.log(run('SELECT COUNT(*) as remaining_users FROM users;'));
