/** Run manually after informed internal tester consent; never imported into either app. */
const fs=require('node:fs');
const path=require('node:path');
const {validateFeedback}=require('./ai-feedback/validate.cjs');
function main() {
  if (process.argv.length !== 4 || process.argv[2] !== '--input') throw Error('Usage: node scripts/record-ai-feedback.cjs --input /path/to/record.json');
  const input=path.resolve(process.argv[3]);
  if (fs.statSync(input).size>32768) throw Error('FEEDBACK_INPUT_TOO_LARGE');
  const result=validateFeedback(JSON.parse(fs.readFileSync(input,'utf8')));
  const folder=path.resolve(__dirname,'../docs/ai-object-detection-implementation/ai-finalization-customer-app/feedback');
  fs.mkdirSync(folder,{recursive:true,mode:0o700});
  fs.appendFileSync(path.join(folder,'internal-results.jsonl'),JSON.stringify(result)+'\n',{mode:0o600});
  console.log('Recorded consented internal metadata. No image or personal information accepted.');
}
if(require.main===module){try{main();}catch(error){console.error(error.message.startsWith('FEEDBACK_')||error.message.startsWith('Usage:')?error.message:'FEEDBACK_READ_OR_WRITE_FAILED');process.exitCode=1;}}
