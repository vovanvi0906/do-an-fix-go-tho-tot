import React,{useState} from 'react';
import {useOrderStore} from '../store/useOrderStore';
import {diagnoseImage,confirmObject} from '../services/orderApi';
import api from '../../../services/api/client';
const data=r=>r.data?.data ?? r.data ?? r;
export default function AiDiagnosticCard({onContinueBooking}){
 const {aiDiagnosisResult:result,setDiagnosisResult}=useOrderStore();
 const [file,setFile]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[note,setNote]=useState('');
 async function run(operation){if(busy)return;setBusy(true);setError('');try{setDiagnosisResult(await operation());}catch(e){setError(e.response?.data?.message||'Không thể tải kết quả. Vui lòng thử lại.');}finally{setBusy(false);}}
 return <section className="rounded-2xl border border-border-subtle p-5 space-y-4">
  <h2 className="font-semibold">Ảnh → Xác nhận đối tượng → Chọn dịch vụ</h2>
  <input aria-label="Ảnh đối tượng" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setDiagnosisResult(null);}}/>
  <button disabled={busy||!file||file.size>10*1024*1024} onClick={()=>run(()=>diagnoseImage(file))}>{busy?'Đang nhận diện đối tượng…':'Nhận diện đối tượng'}</button>
  {!!error&&<p role="alert">{error}</p>}
  {!!result&&<><p>{result.message}</p>
   {(result.targetCandidates||[]).map(t=><button key={t.targetId} disabled={busy} className="block p-3 border rounded-lg" onClick={()=>run(()=>confirmObject(result.imageUrl,t.targetId))}>{t.targetName} · {t.categoryName}</button>)}
   <label>Chọn đối tượng khác<select aria-label="Chọn đối tượng khác" value={result.target?.id||''} disabled={busy} onChange={e=>e.target.value&&run(()=>confirmObject(result.imageUrl,e.target.value))}><option value="">Chọn đối tượng</option>{(result.availableTargets||[]).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
   <label>Ghi chú cho thợ<textarea value={note} onChange={e=>setNote(e.target.value)} /></label>
   {!!result.target&&<h3>Đối tượng: {result.target.name}</h3>}
   {(result.services||[]).map(s=><button key={s.id} className="block p-3 border rounded-lg" disabled={busy} onClick={()=>run(async()=>{
    const selected=data(await api.post('/orders/diagnose',{imageUrl:result.imageUrl,description:note,answers:{targetId:result.target.id,serviceId:s.id}}));onContinueBooking?.(selected);return selected;
   })}>{s.name} · {s.basePrice==null?'Thợ báo giá':Number(s.basePrice).toLocaleString('vi-VN')+' đ'}</button>)}
   {result.target&&!result.services?.length&&<p>Đối tượng này chưa có dịch vụ đang hoạt động.</p>}
  </>}
 </section>;
}
