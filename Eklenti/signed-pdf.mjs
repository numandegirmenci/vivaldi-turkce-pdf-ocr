/** Read encapsulated PDF bytes from definite-length DER CMS SignedData.
 * This is extraction only, not signature or certificate validation.
 * Detached signatures, encrypted data, BER indefinite lengths and non-PDF content are rejected.
 */
const SIGNED_DATA=[0x2a,0x86,0x48,0x86,0xf7,0x0d,1,7,2];
const DATA=[0x2a,0x86,0x48,0x86,0xf7,0x0d,1,7,1];
function tlv(bytes,offset,limit,tag){
  if(offset+2>limit||bytes[offset]!==tag)throw Error('CMS yapısı geçersiz.');
  let pos=offset+1,len=bytes[pos++];
  if(len&128){
    const n=len&127;
    if(!n||n>4||pos+n>limit)throw Error('CMS uzunluğu desteklenmiyor.');
    len=0;
    for(let i=0;i<n;i++)len=len*256+bytes[pos++];
  }
  const end=pos+len;
  if(end>limit)throw Error('CMS verisi eksik.');
  return {start:pos,end};
}
function oid(bytes,node,expected){
  return node.end-node.start===expected.length&&expected.every((v,i)=>bytes[node.start+i]===v);
}
export function extractSignedPdf(bytes){
  const b=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
  if(b[0]!==0x30)return null;
  let outer,kind;
  try{outer=tlv(b,0,b.length,0x30);kind=tlv(b,outer.start,outer.end,0x06);}
  catch{return null;}
  if(!oid(b,kind,SIGNED_DATA))return null;
  if(outer.end!==b.length)throw Error('CMS dosyasının uzunluğu geçersiz.');
  const wrapped=tlv(b,kind.end,outer.end,0xa0);
  const signed=tlv(b,wrapped.start,wrapped.end,0x30);
  const version=tlv(b,signed.start,signed.end,0x02);
  const algorithms=tlv(b,version.end,signed.end,0x31);
  const content=tlv(b,algorithms.end,signed.end,0x30);
  const type=tlv(b,content.start,content.end,0x06);
  if(!oid(b,type,DATA))throw Error('CMS içeriği PDF veri türünde değil.');
  if(type.end===content.end)throw Error('Bu imza ayrık (detached); asıl PDF dosyası gerekiyor.');
  const explicit=tlv(b,type.end,content.end,0xa0);
  const octets=tlv(b,explicit.start,explicit.end,0x04);
  if(octets.end!==explicit.end||explicit.end!==content.end)throw Error('CMS PDF içeriği geçersiz.');
  const pdf=b.slice(octets.start,octets.end);
  if(pdf.length<5||![37,80,68,70,45].every((v,i)=>pdf[i]===v))throw Error('İmzalı dosyanın içinde PDF bulunamadı.');
  return pdf;
}
