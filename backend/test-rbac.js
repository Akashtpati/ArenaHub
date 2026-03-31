async function runTests() {
  console.log('--- Registering Users ---');
  const headers = { 'Content-Type': 'application/json' };
  
  const p = await fetch('http://localhost:8080/api/auth/signup', { method: 'POST', headers, body: JSON.stringify({ username: 'player2', email: 'p2@test.com', password: '123456', role: 'ROLE_PLAYER' }) });
  console.log('Player Signup:', await p.text());
  
  const m = await fetch('http://localhost:8080/api/auth/signup', { method: 'POST', headers, body: JSON.stringify({ username: 'manager2', email: 'm2@test.com', password: '123456', role: 'ROLE_MANAGER' }) });
  console.log('Manager Signup:', await m.text());

  const a = await fetch('http://localhost:8080/api/auth/signup', { method: 'POST', headers, body: JSON.stringify({ username: 'admin2', email: 'a2@test.com', password: '123456', role: 'ROLE_ADMIN' }) });
  console.log('Admin Signup:', await a.text());

  console.log('\n--- Authenticating ---');
  const getAuth = async (u) => {
    const res = await fetch('http://localhost:8080/api/auth/signin', { method: 'POST', headers, body: JSON.stringify({ username: u, password: '123456' }) });
    const text = await res.text();
    try { return JSON.parse(text); } catch(e) { console.log('Auth Failed:', text); return null; }
  };

  const pAuth = await getAuth('player2');
  const mAuth = await getAuth('manager2');
  const aAuth = await getAuth('admin2');

  console.log('\n--- Testing Routes ---');
  const testRoute = async (auth, path) => {
    const res = await fetch('http://localhost:8080' + path, { headers: { Authorization: `Bearer ${auth.token}` } });
    if(res.ok) {
        console.log(`[${auth.username}] -> ${path}: SUCCESS (${await res.text()})`);
    } else {
        console.log(`[${auth.username}] -> ${path}: FAILED (${res.status})`);
    }
  };

  await testRoute(pAuth, '/api/test/player');
  await testRoute(pAuth, '/api/test/manager');
  await testRoute(pAuth, '/api/test/admin');
  
  await testRoute(mAuth, '/api/test/player');
  await testRoute(mAuth, '/api/test/manager');
  await testRoute(mAuth, '/api/test/admin');
  
  await testRoute(aAuth, '/api/test/player');
  await testRoute(aAuth, '/api/test/manager');
  await testRoute(aAuth, '/api/test/admin');
}

runTests();
