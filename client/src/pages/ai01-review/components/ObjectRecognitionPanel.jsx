import React, {useState} from 'react';
import api from '../../../services/api/client';
import {ReviewPanel,buttonClass} from './ReviewPanel';

export default function ObjectRecognitionPanel({status,onRefresh}) {
 const [file,setFile]=useState(null),[result,setResult]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[syncMsg,setSyncMsg]=useState('');
 const data=r=>r.data?.data ?? r.data ?? r;
 async function syncCatalog(){if(busy)return;setBusy(true);setError('');setSyncMsg('');
  try{const res=data(await api.post('/admin/services/targets/sync-ai'));
   if(res?.status==='synced'){setSyncMsg(`Đã đồng bộ ${res.targetCount} đối tượng (phiên bản ${res.version}).`);onRefresh?.();}
   else setError('AI Service chưa sẵn sàng để đồng bộ catalog.');
  }catch(e){setError(e.response?.data?.message||'Không đồng bộ được catalog AI.');}finally{setBusy(false);}}
 async function recognize(){if(!file||busy)return;setBusy(true);setError('');setResult(null);
  try{const form=new FormData();form.append('image',file);form.append('answers','{}');setResult(data(await api.post('/orders/diagnose-upload',form,{headers:{'Content-Type':'multipart/form-data'},timeout:45000})));}
  catch(e){setError(e.response?.data?.message||'Không thể nhận diện ảnh.');}finally{setBusy(false);}}
 async function confirm(targetId){setBusy(true);setError('');try{setResult(data(await api.post('/orders/diagnose',{imageUrl:result.imageUrl,answers:{targetId}})));}catch{setError('Không tải được dịch vụ cho đối tượng.');}finally{setBusy(false);}}
 return <div className="space-y-5">
  <ReviewPanel title="Nhận diện đối tượng · CLIP + YOLOv8n-cls">
   <p className="text-sm text-slate-500">AI gợi ý đối tượng; bạn xác nhận để xem các dịch vụ có trong database.</p>
   <div className="grid sm:grid-cols-2 gap-3 text-sm"><p>CLIP ViT-B/32: {status?.models?.clip?'Sẵn sàng':'Chưa sẵn sàng'}</p><p>YOLOv8n-cls FixGo: {status?.models?.yoloClassifier?'Sẵn sàng':'Chưa sẵn sàng'}</p></div>
   <p className="text-sm">Catalog: {status?.catalog?.targetCount ?? '—'} đối tượng · {status?.catalog?.visualTargetCount ?? '—'} phù hợp so khớp ảnh · phiên bản {status?.catalog?.version || '—'}</p>
   <div className="flex flex-wrap gap-2"><button className={buttonClass} onClick={onRefresh} disabled={busy}>Làm mới trạng thái</button><button className={buttonClass} onClick={syncCatalog} disabled={busy}>Đồng bộ catalog AI</button></div>
   {syncMsg&&<p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">{syncMsg}</p>}
  </ReviewPanel>
  <ReviewPanel title="Kiểm thử nhận diện đối tượng">
   <p className="text-sm text-slate-500">Ảnh tải lên được lưu qua luồng ảnh khách hiện tại. Chọn ảnh rõ một đối tượng; điểm tương đồng không phải phần trăm chính xác.</p>
   <input aria-label="Ảnh kiểm thử đối tượng" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const f=e.target.files?.[0];setFile(f || null);setResult(null);setError(f?.size>10*1024*1024?'Ảnh tối đa 10 MB.':'');}} />
   <button className={buttonClass} disabled={busy || !file || file.size>10*1024*1024} onClick={recognize}>{busy?'Đang xử lý ảnh…':'Nhận diện đối tượng'}</button>
   {error&&<p role="alert" className="text-rose-600">{error}</p>}
   {result&&<div className="space-y-3"><p>{result.message}</p><p>Trạng thái: {result.recognitionStatus}</p>
    {(result.targetCandidates||[]).map(t=><button className={buttonClass} disabled={busy} key={t.targetId} onClick={()=>confirm(t.targetId)}>{t.targetName} · {t.categoryName} · cosine {t.similarity.toFixed(3)}</button>)}
    {result.target&&<p>Đã xác nhận: {result.target.name}</p>}
    {(result.services||[]).map(s=><p key={s.id}>{s.name} · {s.basePrice==null?'Thợ báo giá':Number(s.basePrice).toLocaleString('vi-VN')+' đ'}</p>)}
    {!result.targetCandidates?.length&&!result.target&&<p>Chưa đủ bằng chứng nhận diện. Thử ảnh khác hoặc chọn đối tượng từ trang quản lý dịch vụ.</p>}
   </div>}
  </ReviewPanel>
  <ReviewPanel title="Phạm vi chất lượng"><p className="text-sm text-slate-500">Prompt mới được đồng bộ khi sửa đối tượng. Thêm đối tượng không bảo đảm nhận diện chính xác. Benchmark sơ bộ và giới hạn dữ liệu được ghi tại docs/ai-object-recognition; chưa có accuracy production đã xác minh.</p></ReviewPanel>
 </div>;
}
