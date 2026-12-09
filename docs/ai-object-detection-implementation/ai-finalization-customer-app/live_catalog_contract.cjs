/** Real read-only Prisma transaction + actual running AI HTTP response; no orders/uploads/DDL. */
const path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'../../..');
require(path.join(root,'server/node_modules/dotenv')).config({path:path.join(root,'server/.env'),quiet:true});
require(path.join(root,'server/node_modules/@babel/register'))({configFile:path.join(root,'server/.babelrc'),ignore:[/node_modules/]});
const {PrismaClient}=require(path.join(root,'server/node_modules/@prisma/client'));
const {resolveDiagnosis}=require(path.join(root,'server/src/modules/orders/diagnosis/diagnosis-resolver.js'));
async function main(){
 const db=new PrismaClient();
 try{
  const result=await db.$transaction(async tx=>{
   await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
   const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'evidence/live-inference.json')));
   const ai={diagnoseIncident:async()=>raw.cases.calibration_photo.response};
   const imageUrl='https://res.cloudinary.com/demo/calibration-contract-placeholder.jpg';
   const first=await resolveDiagnosis(tx,ai,{imageUrl});
   if(first.target!==null||first.suggestedServiceId!==null||first.services.length)throw Error('PRE_CONFIRMATION_SERVICE_LEAK');
   const id=first.targetCandidates[0]?.targetId||first.availableTargets[0].id;
   const confirmed=await resolveDiagnosis(tx,ai,{imageUrl,answers:{targetId:id}});
   const service=confirmed.services[0];if(!service)throw Error('NO_ACTIVE_SERVICE_FOR_CONTRACT_TARGET');
   const selected=await resolveDiagnosis(tx,ai,{imageUrl,answers:{targetId:id,serviceId:service.id}});
   if(selected.suggestedServiceId!==service.id||selected.estimatedPriceMin!==service.basePrice||selected.requiresConfirmation!==false)throw Error('DATABASE_SELECTION_CONTRACT');
   const readOnly=await tx.$queryRawUnsafe('SHOW transaction_read_only');
   if(readOnly[0].transaction_read_only!=='on')throw Error('READ_ONLY_REQUIRED');
   return {status:'PASS',kind:'REAL_READONLY_DB_AND_REPLAY_OF_ACTUAL_HTTP_AI_OUTPUT',backendHTTP:false,
    imageURLIsContractPlaceholder:true,aiInferenceReplay:true,readOnly,
    catalogCounts:{categories:first.availableCategories.length,targets:first.availableTargets.length},
    targetId:id,serviceId:service.id,priceFromDB:service.basePrice,serviceCount:confirmed.services.length,
    customerConfirmationSimulated:true,realDeviceVerified:false};
  },{timeout:15000});
  fs.writeFileSync(path.join(__dirname,'evidence/live-catalog-contract.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
 }finally{await db.$disconnect();}
}
main().catch(()=>{console.error('LIVE_READONLY_CATALOG_CONTRACT_FAILED');process.exitCode=1;});
