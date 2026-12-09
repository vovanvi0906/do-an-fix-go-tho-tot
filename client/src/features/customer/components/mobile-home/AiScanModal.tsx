import React,{useState} from 'react';
import {confirmObject} from '../../services/orderApi';
import type {AiDiagnosisResultDTO} from '../../types/home.types';
interface Props {isOpen:boolean;onClose:()=>void;onDiagnose:(image?:File|string)=>Promise<AiDiagnosisResultDTO>;onProceedBooking?:(category:string,service:string)=>void;}
export default function AiScanModal({isOpen,onClose,onDiagnose,onProceedBooking}:Props){
 const [result,setResult]=useState<AiDiagnosisResultDTO|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 if(!isOpen)return null;
 async function scan(file?:File){if(!file||busy)return;setBusy(true);setError('');setResult(null);try{setResult(await onDiagnose(file));}catch{setError('Không nhận diện được ảnh. Vui lòng thử lại.');}finally{setBusy(false);}}
 async function confirm(id:string){if(!result)return;setBusy(true);try{setResult(await confirmObject(result.imageUrl,id));}catch{setError('Không tải được dịch vụ.');}finally{setBusy(false);}}
 return <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"><div className="bg-white rounded-2xl p-5 space-y-4 max-w-md w-full max-h-[85vh] overflow-auto">
  <button onClick={onClose}>Đóng</button><h2 className="font-semibold text-xl">Nhận diện đối tượng</h2>
  <p>Chọn ảnh rõ một đối tượng. Bạn xác nhận đối tượng trước khi xem dịch vụ.</p>
  <input aria-label="Ảnh đối tượng" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>void scan(e.target.files?.[0])}/>
  {busy&&<p>Đang xử lý hình ảnh…</p>}{error&&<p role="alert">{error}</p>}
  {result&&<><p>{result.message}</p>{(result.targetCandidates||[]).map(t=><button className="block rounded-lg border p-3 w-full" key={t.targetId} disabled={busy} onClick={()=>void confirm(t.targetId)}>{t.targetName} · {t.categoryName}</button>)}
   {result.target&&<h3>Đã xác nhận: {result.target.name}</h3>}
   {(result.services||[]).map(s=><button className="block rounded-lg border p-3 w-full" key={s.id} onClick={()=>onProceedBooking?.(result.target?.name||'',s.name)}>{s.name} · {s.basePrice==null?'Thợ báo giá':`${Number(s.basePrice).toLocaleString('vi-VN')} đ`}</button>)}
  </>}
 </div></div>;
}
