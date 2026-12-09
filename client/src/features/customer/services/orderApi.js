import apiClient from '../../../services/api/client';
const data=r=>r.data?.data ?? r.data ?? r;
export async function diagnoseImage(file) {
 let response;
 if(file instanceof File || file instanceof Blob){
  const form=new FormData();form.append('image',file);form.append('answers','{}');
  response=await apiClient.post('/orders/diagnose-upload',form,{headers:{'Content-Type':'multipart/form-data'},timeout:45000});
 } else {
  response=await apiClient.post('/orders/diagnose',{imageUrl:file,answers:{}},{timeout:30000});
 }
 const result=data(response);
 return {...result,categoryName:result.suggestedCategoryName || null,confidence:null};
}
export async function confirmObject(imageUrl,targetId){return data(await apiClient.post('/orders/diagnose',{imageUrl,answers:{targetId}}));}
export default {diagnoseImage,confirmObject};
