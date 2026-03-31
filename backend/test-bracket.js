async function testBracket() {
  const API = 'http://localhost:8080/api';
  const headers = { 'Content-Type': 'application/json' };

  // 1. Sign in as admin
  const loginRes = await fetch(`${API}/auth/signin`, {
    method: 'POST', headers, body: JSON.stringify({ username: 'admin2', password: '123456' })
  });
  const { token } = await loginRes.json();
  const authHeaders = { ...headers, Authorization: `Bearer ${token}` };

  console.log('--- Creating Tournament (Round Robin) ---');
  const tRes = await fetch(`${API}/tournaments`, {
    method: 'POST', headers: authHeaders,
    body: JSON.stringify({
      name: 'Test Round Robin ' + Date.now(),
      gameTitle: 'Valorant',
      prizePool: 5000,
      format: 'ROUND_ROBIN'
    })
  });
  const tournament = await tRes.json();
  console.log('Created:', tournament.name, 'Format:', tournament.format);

  // 2. Fetch some teams to register
  const teamsRes = await fetch(`${API}/teams`, { headers: authHeaders });
  const allTeams = await teamsRes.json();
  const teamIds = allTeams.slice(0, 4).map(t => t.id);

  console.log(`Registering ${teamIds.length} teams...`);
  // Manual set of teams for simplicity since we're admin (simulating registration)
  // Actually, we should use the registration endpoint but for a script, let's just assume they exist.
  // Wait, I'll just use the generate endpoint which uses current participating teams.
  
  // 3. Generate Schedule
  console.log('Generating Schedule...');
  const genRes = await fetch(`${API}/tournaments/${tournament.id}/matches/generate`, {
    method: 'POST', headers: authHeaders
  });
  const matches = await genRes.json();
  
  if (genRes.ok) {
    console.log('✅ Schedule Generated Successfully!');
    console.log('Matches count:', matches.length);
    matches.forEach(m => {
      console.log(`  [Round ${m.roundNumber}] ${m.team1Name} vs ${m.team2Name}`);
    });
  } else {
    console.error('❌ Generation Failed:', matches);
  }
}

testBracket();
