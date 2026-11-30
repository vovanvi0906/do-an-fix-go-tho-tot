// Browser UI test with isolated fixtures ONLY. All API/WS traffic is intercepted.
// Usage: node scripts/qa-bank-worker-web.cjs /absolute/path/to/expo-web-export
const { chromium } = require('../client/node_modules/@playwright/test');
const fs = require('node:fs'); const path = require('node:path'); const http = require('node:http'); const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || '/tmp/fixgo-bank-final-export');
const artifacts = path.resolve(process.env.BANK_QA_ARTIFACTS || '/tmp/fixgo-bank-web-qa'); fs.mkdirSync(artifacts, { recursive: true });
const mime = { '.html':'text/html', '.js':'application/javascript', '.css':'text/css', '.png':'image/png', '.svg':'image/svg+xml', '.ttf':'font/ttf', '.wasm':'application/wasm' };
const server = http.createServer((req,res) => {
 const route = decodeURIComponent(new URL(req.url,'http://localhost').pathname); let file = path.resolve(root, '.' + route);
 if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
 if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root,'index.html');
 res.setHeader('Cache-Control','no-store'); res.setHeader('Content-Type',mime[path.extname(file)] || 'application/octet-stream'); fs.createReadStream(file).pipe(res);
});
const fixtureBank = { id:'10000000-0000-4000-8000-000000000001',code:'TEST',name:'Ngân hàng kiểm thử',accountLengths:[12] };
const bankChoices = process.env.BANK_QA_CATALOG_PATH ? JSON.parse(fs.readFileSync(process.env.BANK_QA_CATALOG_PATH,'utf8')) : [fixtureBank];
const bank = bankChoices.find(item=>item.code==='VCB') || bankChoices[0];
const summary = { profileFullName:'Đặng Văn An',maskedPhone:'•••• 1234',maxAccounts:3,payoutSupported:false,accounts:[] };
const user = { id:'bank-e2e-fixture',role:'WORKER',name:'Đặng Văn An',phone:'0900001234' };
let browser; const errors=[]; let mutationCount=0;
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 browser = await chromium.launch({headless:true,args:['--no-sandbox']}); const context=await browser.newContext({viewport:{width:390,height:844}});
 await context.addInitScript((theme)=>{localStorage.setItem('AUTH_ACCESS_TOKEN','bank-e2e-fixture-only');localStorage.setItem('fixgo_worker_device_settings_v1',JSON.stringify({theme,notificationSound:false,newOrderVibration:false}));}, process.env.BANK_QA_THEME || 'light');
 await context.routeWebSocket('**/*',socket=>socket.close());
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url()); const p=url.pathname;
  if(p.includes('socket.io')) return route.abort();
  if(!p.startsWith('/api/')) return route.continue();
  if(p.includes('/payout')) throw new Error('Unexpected payout request');
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'};
  let data={};
  if(p==='/api/users/profile') return route.fulfill({headers,json:user});
  if(p==='/api/workers/me/face/status') data={enrollmentStatus:'ENROLLED',blockers:[],consentRequired:false};
  else if(p==='/api/workers/me') data={fullName:user.name,approvalStatus:'APPROVED',user:{role:'WORKER',status:'ACTIVE'},workerServices:[]};
  else if(p==='/api/banks') data=bankChoices;
  else if(p.endsWith('/evidence') && route.request().method()==='POST') data={id:'20000000-0000-4000-8000-000000000002'};
  else if(p.endsWith('/otp')||p.endsWith('/action-otp')) data={challengeId:'30000000-0000-4000-8000-000000000003',expiresIn:180,cooldown:60,maskedPhone:summary.maskedPhone};
  else if(p==='/api/workers/me/bank-accounts' && route.request().method()==='POST') {
   const body=route.request().postDataJSON();assert.equal(body.accountNumber,'001234567890');assert.equal(body.evidenceId,undefined);assert.equal(body.code,undefined);assert.equal(body.challengeId,undefined); mutationCount++;
   summary.accounts=[{id:'40000000-0000-4000-8000-000000000004',revision:1,isActive:true,isDefault:false,current:null,latest:{id:'50000000-0000-4000-8000-000000000005',version:1,bankId:bank.id,bankName:bank.name,maskedAccountNumber:'•••• 7890',holderName:'Đặng Văn An',status:'PENDING',updatedAt:'2026-11-30T00:00:00Z'}}];data=summary;
  } else if(p.endsWith('/actions')) {
   const body=route.request().postDataJSON();assert.equal(body.code,'314159');mutationCount++;
   if(body.action==='DEFAULT') summary.accounts[0].isDefault=true;
   if(body.action==='DEACTIVATE'){summary.accounts[0].isActive=false;summary.accounts[0].isDefault=false;}
   summary.accounts[0].revision++;data=summary;
  } else if(p==='/api/workers/me/bank-accounts') data=summary;
  return route.fulfill({headers,json:{success:true,data}});
 });
 const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));
 await page.goto(`http://127.0.0.1:${server.address().port}/bank-account`);
 await page.getByText('Thêm tài khoản ngân hàng',{exact:true}).click();
 await page.getByRole('button',{name:'Chọn ngân hàng',exact:true}).click();
 await page.screenshot({path:path.join(artifacts,'bank-picker.png'),animations:'disabled'});
 await page.getByLabel('Tìm ngân hàng').fill('ngan hang');await page.getByRole('radio',{name:bank.name,exact:true}).click();
 await page.getByLabel('Số tài khoản ngân hàng').fill('001234567890');
 await page.getByText('Kiểm tra thông tin',{exact:true}).click();await page.getByRole('switch',{name:'Xác nhận thông tin tài khoản chính xác'}).click();await page.getByText('Xác nhận lưu',{exact:true}).click();await page.getByText('Đã lưu',{exact:true}).waitFor();
 await page.screenshot({path:path.join(artifacts,'pending.png'),fullPage:true});
 // Simulate the separately integration-tested admin review, using browser fixtures only.
 const row=summary.accounts[0];row.current={...row.latest,status:'VERIFIED',verificationMethod:'MANUAL_EVIDENCE_REVIEW'};row.latest=row.current;row.revision++;
 await page.reload();await page.getByText('Đặt làm mặc định',{exact:true}).click();
 await page.getByText('Xác thực bằng OTP FixGo',{exact:true}).click();await page.getByLabel('Mã OTP FixGo').fill('314159');await page.getByText('Xác nhận thao tác',{exact:true}).click();
 await page.getByText('Tài khoản mặc định',{exact:true}).waitFor();await page.getByText('Xác thực bằng OTP FixGo',{exact:true}).waitFor({state:'hidden'});await page.screenshot({path:path.join(artifacts,'default.png'),fullPage:true});
 await page.getByRole('button',{name:'Ngừng sử dụng',exact:true}).click();await page.getByText('Xác thực bằng OTP FixGo',{exact:true}).click();
 await page.getByLabel('Mã OTP FixGo').fill('314159');await page.getByText('Xác nhận thao tác',{exact:true}).click();await page.getByText('Đã ngừng sử dụng',{exact:true}).waitFor();
 assert.equal(mutationCount,3);assert.deepEqual(errors,[]);console.log('PASS browser fixtures: input + confirm/save without proof or OTP + unverified status; default + step-up; inactive + step-up; no JS errors or payout calls.');
})().catch(error=>{console.error('Bank web UI check failed:',error.message);process.exitCode=1;}).finally(async()=>{if(browser)await browser.close();server.close();});
