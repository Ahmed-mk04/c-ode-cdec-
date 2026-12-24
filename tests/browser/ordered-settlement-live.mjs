import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { importTemplate } from '../../frontend/src/features/admin/challenges/challengeModel.js';
const { chromium } = createRequire(import.meta.url)('playwright-core');

test('two TEAM clients, reversed completion, refresh recovery and ADMIN persistence', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' });
  t.after(() => browser.close());
  const context = await browser.newContext();
  context.setDefaultTimeout(10000);
  const [a,b,admin] = await Promise.all([context.newPage(),context.newPage(),context.newPage()]);
  const url = 'http://localhost:3014';
  await admin.goto(url + '/settings?role=admin');
  await admin.evaluate((sample) => {
    const challenge = { ...sample, status: 'published', waveId: 'wave', templates: {python: sample.reference.solution} };
    localStorage.setItem('code-challenge-public-preview-v1',JSON.stringify([challenge]));
    localStorage.setItem('code-competition-context-v1',JSON.stringify({
      phase:'phase-one', waves:[{id:'wave',name:'Wave 1',unlocked:true}],
      phaseOneClock:{endsAt:Date.now()+600000,durationMs:600000},
    }));
  }, importTemplate.challenges[0]);
  await Promise.all([a.goto(url+'/arena?team=TM-0001'),b.goto(url+'/arena?team=TM-0002'),admin.goto(url+'/settings?role=admin&section=submissions')]);
  const scores = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('code-competition-scores-v1')));
  const read = (page) => page.evaluate(async () => (await import('/src/features/admin/sharedMock.js')).competitionAdapter.snapshot().submissions.map(s=>[s.requestId,s.amount]));
  await Promise.all([a,b].map(page=>page.getByRole('button',{name:'Submit',exact:true}).click()));
  await Promise.all([a,b].map(page=>page.locator('.ae-verdict').waitFor()));
  const initial = await scores(admin);
  const points = state => ['TM-0001','TM-0002'].map(id=>state.teams.find(team=>team.id===id).points);
  t.diagnostic(JSON.stringify(initial.submissions.map(s=>[s.teamId,s.verdict,s.amount,s.acceptanceSequence])));
  assert.equal(initial.submissions.length,2);
  assert.ok(initial.submissions.every(s=>s.verdict==='accepted' && s.amount===100));
  for (let index = 0; index < 20; index += 1) {
    await a.reload();
    await a.locator('.ae').waitFor();
    assert.equal(await a.getByRole('button', { name: 'Submit', exact: true }).isDisabled(), true);
    assert.deepEqual(points(await scores(admin)), points(initial));
  }
  const request = (id,teamId) => ({id,teamId,phase:'phase-one',challengeId:'order',code:'def solve():\n    return 1',language:'python'});
  const early=request('early','TM-0001'),late=request('late','TM-0002');
  const scoring={initialPoints:100,minimumPoints:10,decayAmount:10,decayInterval:10,wrongPenalty:5};
  const accept=(page,req)=>page.evaluate(async r=>(await import('/src/features/admin/sharedMock.js')).competitionAdapter.acceptSubmission(r),req);
  const finish=(page,req)=>page.evaluate(async r=>(await import('/src/features/admin/sharedMock.js')).competitionAdapter.finishSubmission(r.id,r),{...req,scoring,verdict:'accepted'});
  await accept(a,{...early,at:Date.now()-11000});
  await accept(b,late);
  assert.equal((await finish(b,late)).status,'pending');
  assert.equal((await scores(admin)).pendingSubmissions.length,2);
  await finish(a,early);
  await finish(b,late);
  assert.deepEqual((await scores(admin)).submissions.slice(0,2).map(s=>s.amount),[90,100]);
  const interrupted={...request('interrupted','TM-0001'),challengeId:'CASE-001',code:'def solve():\n    pass',context:{problem:{publicTests:[]},scoring}};
  const checkpoint=await a.evaluate(async request=>{
    const {competitionAdapter}=await import('/src/features/admin/sharedMock.js');
    const original=Storage.prototype.setItem;
    let checkpoint;
    Storage.prototype.setItem=function(key,value){
      if(key==='code-competition-scores-v1' && JSON.parse(value).submissions.some(s=>s.requestId===request.id)){
        checkpoint=JSON.parse(this.getItem(key)).pendingSubmissions.find(s=>s.id===request.id);
        throw new Error('Injected settlement interruption');
      }
      return original.call(this,key,value);
    };
    try { await competitionAdapter.submitOfficial(request,r=>r); }
    catch(error){ if(error.message!=='Injected settlement interruption') throw error; }
    finally {Storage.prototype.setItem=original;}
    return checkpoint;
  },interrupted);
  assert.equal(checkpoint.code,interrupted.code);
  await a.reload();
  await admin.waitForFunction(()=>JSON.parse(localStorage.getItem('code-competition-scores-v1')).submissions.length===5);
  await Promise.all([a,b,admin].map(page=>page.evaluate(async ()=>(await import('/src/features/admin/sharedMock.js')).competitionAdapter.recoverSubmissions())));
  const final=await scores(admin);
  assert.equal(final.pendingSubmissions.length,0);
  assert.equal(final.transactions.filter(s=>s.requestId==='interrupted' && s.amount===-5).length,1);
  const recovered=final.submissions.find(s=>s.requestId==='interrupted');
  assert.equal(recovered.acceptanceSequence,checkpoint.acceptanceSequence);
  assert.equal(Date.parse(recovered.time),checkpoint.at);
  assert.equal(recovered.code,checkpoint.code);
  assert.equal(recovered.language,checkpoint.language);
  assert.equal(final.transactions.length,5);
  assert.deepEqual(points(final),points(initial).map((value,i)=>value+[95,90][i]));
  t.diagnostic(JSON.stringify({afterSubmit:points(initial),afterRecovery:points(final)}));
  for(const page of [a,b]) assert.deepEqual(await read(page),await read(admin));
  t.diagnostic(JSON.stringify(final.submissions.map(s=>[s.teamId,s.verdict,s.amount,s.acceptanceSequence])));
});
