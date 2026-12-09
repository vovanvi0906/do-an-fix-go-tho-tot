import React from 'react';
import AiDiagnosticCard from '../components/AiDiagnosticCard';
import {useOrderStore} from '../store/useOrderStore';
export default function AiDiagnosisView({setActiveTab}){
 const result=useOrderStore(s=>s.aiDiagnosisResult);
 return <div className="space-y-6 max-w-4xl pb-10"><header><h1 className="text-2xl font-bold">AI nhận diện đối tượng</h1><p>Chụp rõ một đối tượng, xác nhận và chọn dịch vụ từ danh mục.</p></header><AiDiagnosticCard/>
 {result?.status==='suggested'&&result.suggestedServiceId&&<button onClick={()=>setActiveTab?.('services')}>Tiếp tục với dịch vụ đã chọn</button>}
 </div>;
}
