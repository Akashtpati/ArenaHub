async function test() {
  const headers = { 'Content-Type': 'application/json' };
  try {
    const r = await fetch('http://localhost:8080/api/auth/signin', {
      method: 'POST', headers, body: JSON.stringify({ username: 'Akash_Admin', password: 'smartech' })
    });
    if (!r.ok) {
        console.error('Login failed for Akash_Admin');
        const err = await r.text();
        console.error(err);
        return;
    }
    const auth = await r.json();
    const token = auth.token;
    console.log('Login successful, token received.');
    console.log('Roles:', auth.roles);

    const authHeaders = { Authorization: `Bearer ${token}` };

    const allRes = await fetch('http://localhost:8080/api/tournaments', { headers: authHeaders });
    const all = await allRes.json();
    console.log('\n=== ALL TOURNAMENTS ===');
    all.forEach(t => console.log(`  [${t.id}] ${t.name}`));

  } catch (err) {
    console.error('Error during verification:', err);
  }
}
test();
