import { BadRequestException } from '@nestjs/common';
import { isIP } from 'node:net';

export function validateDiagnosisInput(input) {
  const {imageUrl,description='',answers={}}=input || {};
  if (typeof imageUrl!=='string' || imageUrl.length>4096 || typeof description!=='string' || description.length>5000 || !answers || typeof answers!=='object' || Array.isArray(answers))
    throw new BadRequestException('Dữ liệu nhận diện không hợp lệ');
  try {
    const url=new URL(imageUrl);
    const allowedHosts=(process.env.AI_IMAGE_ALLOWED_HOSTS || 'res.cloudinary.com').split(',').map(h=>h.trim().toLowerCase()).filter(Boolean);
    if(!allowedHosts.includes(url.hostname.toLowerCase()) || url.protocol!=='https:' || url.username || url.password || (url.port && url.port!=='443') || isIP(url.hostname.replace(/^\[|\]$/g,'')) || !url.hostname.includes('.') || /(^|\.)(localhost|local|internal|test)$/i.test(url.hostname)) throw new Error();
  } catch { throw new BadRequestException('Ảnh phải là URL HTTPS công khai hợp lệ.'); }
  for(const [key,value] of Object.entries(answers)) {
    if(!['categoryId','targetId','serviceId'].includes(key) || typeof value!=='string' || !value || value.length>100)
      throw new BadRequestException('Câu trả lời không hợp lệ');
  }
  if(answers.serviceId && !answers.targetId) throw new BadRequestException('Vui lòng xác nhận đối tượng trước');
}
