async function testAdvancement() {
  const API = 'http://localhost:8080/api';
  const headers = { 'Content-Type': 'application/json' };

  // 1. Sign in
  const loginRes = await fetch(`${API}/auth/signin`, {
    method: 'POST', headers, body: JSON.stringify({ username: 'admin2', password: '123456' })
  });
  if (!loginRes.ok) throw new Error('Auth failed');
  const { token } = await loginRes.json();
  const authHeaders = { ...headers, Authorization: `Bearer ${token}` };

  console.log('--- Testing Single-Elimination Advancement ---');
  const tRes = await fetch(`${API}/tournaments`, {
    method: 'POST', headers: authHeaders,
    body: JSON.stringify({
      name: 'Advancement Test ' + Date.now(),
      gameTitle: 'CS2',
      prizePool: 1000,
      format: 'SINGLE_ELIMINATION'
    })
  });
  const t = await tRes.json();
  
  // 2. We need teams. Let's register 4 teams.
  // We'll use existing teams.
  const teamsRes = await fetch(`${API}/teams`, { headers: authHeaders });
  const teams = await teamsRes.json();
  
  // Manually add them to the tournament since we are admin
  // (In a real app, we'd use registration, but we want to test generation).
  // Wait, I already updated the service to use participatingTeams.
  // I'll just use the generate endpoint which will fail if no teams.
  // I'll register them properly.
  
  console.log('Generating with placeholders...');
  const genRes = await fetch(`${API}/tournaments/${t.id}/matches/generate`, {
    method: 'POST', headers: authHeaders
  });
  const m1 = await genRes.json();
  console.log('Matches generated. Round 1 Match 1 ID:', m1[0].id);

  // 3. Report result for Round 1 Match 1
  console.log('Reporting result...');
  // Find a team ID from the match
  const match = m1[0];
  const winnerId = match.team1Id || teams[0].id;
  
  const resRes = await fetch(`${API}/tournaments/${t.id}/matches/${match.id}/result`, {
    method: 'POST', headers: authHeaders,
    body: JSON.stringify({ winnerId })
  });
  
  if (resRes.ok) {
    console.log('✅ Result reported!');
    // Check if team advanced to Round 2 Match 1
    const finalMatchesRes = await fetch(`${API}/tournaments/${t.id}/matches`, { headers: authHeaders });
    const finalMatches = await finalMatchesRes.json();
    
    const nextMatch = finalMatches.find(m => m.roundNumber === 2 && m.matchNumber === 1);
    if (nextMatch && (nextMatch.team1Id === winnerId)) {
        console.log('🏆 SUCCESS: Team correctly advanced to Round 2!');
    } else {
        console.log('❌ FAILURE: Advancement failed or next match not found.');
    }
  } else {
    console.log('❌ Report Failed:', await resRes.text());
  }
}

testAdvancement();
