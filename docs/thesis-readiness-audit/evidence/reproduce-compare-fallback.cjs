// Safe regression reproduction: no network, no database, no source modifications.
const path = require('path');
const assert = require('assert/strict');
const repo = path.resolve(__dirname, '../../..');
require(path.join(repo, 'server/node_modules/@babel/register'))({configFile:path.join(repo,'server/.babelrc'),ignore:[/node_modules/]});
const { FastApiAiClient } = require(path.join(repo,'server/src/infrastructure/external/ai/fastapi-ai.client.js'));
const { OrdersService } = require(path.join(repo,'server/src/modules/orders/orders.service.js'));
(async () => {
  const savedFetch = global.fetch;
  const originalWarn = console.warn;
  try {
    let requests = 0;
    global.fetch = async () => { requests++; throw new Error('SYNTHETIC_OFFLINE_NO_NETWORK'); };
    console.warn = (...args) => originalWarn(...args);
    const ai = new FastApiAiClient({get:()=>undefined});
    const result = await ai.compareBeforeAfter('https://fixture.invalid/before.jpg','https://fixture.invalid/after.jpg');
    assert.equal(result.matchScore, .92); assert.equal(result.passed, true); assert.equal(requests, 1);
    console.log(JSON.stringify({case:'AI outage: filename heuristic reports acceptance',actual:result,expectedSafeBehavior:'AI unavailable, no quality assertion',status:'REPRODUCED_DEFECT',networkCalls:0,databaseCalls:0}));
    const service = Object.create(OrdersService.prototype);
    service.orderWorkflowService = {access:async()=>({order:{status:'AWAITING_ACCEPTANCE'}})};
    service.prisma = {orderImage:{findMany:async()=>[{id:'b',type:'BEFORE',url:'https://fixture.invalid/before.jpg'},{id:'a',type:'AFTER',url:'https://fixture.invalid/after.jpg'}], update:async()=>({})}};
    service.fastApiAiClient = {compareBeforeAfter:async()=>({})};
    const emptyResponse = await service.verifyCompletion('fixture-order','fixture-customer');
    assert.equal(emptyResponse.matchScore,.9); assert.equal(emptyResponse.passed,true);
    console.log(JSON.stringify({case:'Empty AI response defaults to passing score',actual:{matchScore:emptyResponse.matchScore,passed:emptyResponse.passed,message:emptyResponse.message},status:'REPRODUCED_DEFECT',networkCalls:0,databaseCalls:0}));
  } finally {global.fetch = savedFetch;console.warn = originalWarn;}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
