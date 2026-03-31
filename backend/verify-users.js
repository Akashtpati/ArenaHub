async function test() {
  const headers = { 'Content-Type': 'application/json' };
  const r = await fetch('http://localhost:8080/api/auth/signin', {
    method: 'POST', headers, body: JSON.stringify({ username: 'admin2', password: '123456' })
  });
  const auth = await r.json();
  const token = auth.token;

  const authHeaders = { Authorization: `Bearer ${token}` };

  const allRes = await fetch('http://localhost:8080/api/users/all', { headers: authHeaders });
  const all = await allRes.json();
  console.log('\n=== ALL USERS ===');
  all.forEach(u => console.log(`  [${u.role}] ${u.username} (${u.email})`));

  const pRes = await fetch('http://localhost:8080/api/users/players', { headers: authHeaders });
  const players = await pRes.json();
  console.log(`\n=== PLAYERS (${players.length}) ===`);
  players.forEach(u => console.log(`  ${u.username} - ${u.email}`));

  const mRes = await fetch('http://localhost:8080/api/users/managers', { headers: authHeaders });
  const managers = await mRes.json();
  console.log(`\n=== MANAGERS (${managers.length}) ===`);
  managers.forEach(u => console.log(`  ${u.username} - ${u.email}`));

  const aRes = await fetch('http://localhost:8080/api/users/admins', { headers: authHeaders });
  const admins = await aRes.json();
  console.log(`\n=== ADMINS (${admins.length}) ===`);
  admins.forEach(u => console.log(`  ${u.username} - ${u.email}`));
}
test();
