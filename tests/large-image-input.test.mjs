import test from 'node:test';
import assert from 'node:assert/strict';
import {fitImageDimensions,imageHeaderDimensions,normalizeToPdf} from '../Eklenti/document-input.mjs';

function pngHeader(w,h) {
  const b=new Uint8Array(24);b.set([137,80,78,71,13,10,26,10]);
  const v=new DataView(b.buffer);v.setUint32(8,13);v.setUint32(12,0x49484452);
  v.setUint32(16,w);v.setUint32(20,h);return b;
}
test('large and very long images fit within raster budget without changing aspect ratio materially',()=>{
  for(const [w,h] of [[8000,6000],[12000,9000],[6000,8000],[100000,100],[8192,8192],[6000,5000]]){
    const d=fitImageDimensions(w,h);
    assert.ok(d.width*d.height<=28000000);
    assert.ok(d.width<=8192&&d.height<=8192);
    assert.ok(d.width<=w&&d.height<=h);
    const scale=Math.min(1,Math.sqrt(28000000/(w*h)),8192/w,8192/h);
    assert.ok(Math.abs(d.width-w*scale)<=1&&Math.abs(d.height-h*scale)<=1);
  }
  assert.deepEqual(fitImageDimensions(4000,3000),{width:4000,height:3000});
  assert.throws(()=>fitImageDimensions(0,100));
});
test('PNG and JPEG headers expose source dimensions before decoding',()=>{
  assert.deepEqual(imageHeaderDimensions(pngHeader(8000,6000),'png'),{width:8000,height:6000});
  const jpeg=Uint8Array.from([255,216,255,192,0,8,8,23,112,31,64,1]);
  assert.deepEqual(imageHeaderDimensions(jpeg,'jpeg'),{width:8000,height:6000});
});
test('oversized PNG is accepted, scaled and released; small PNG is embedded unchanged',async()=>{
  const saved=Object.fromEntries(['PDFLib','createImageBitmap','document'].map(k=>[k,globalThis[k]]));
  let bitmapClosed=false,canvas,decodeOptions,embedded;
  const target=fitImageDimensions(8000,6000);
  try{
    globalThis.PDFLib={PDFDocument:{create:async()=>({
      embedPng:async data=>{embedded=data;return canvas?target:{width:4000,height:3000};},
      addPage:()=>({drawImage(){}}),save:async()=>new Uint8Array([37,80,68,70,45])
    })}};
    globalThis.createImageBitmap=async(_blob,options)=>{
      decodeOptions=options;
      return {width:target.width,height:target.height,close(){bitmapClosed=true;}};
    };
    globalThis.document={createElement:()=>canvas={
      width:0,height:0,getContext:()=>({drawImage(_bitmap,x,y,w,h){assert.deepEqual([x,y,w,h],[0,0,target.width,target.height]);}}),
      toBlob(cb){cb(new Blob([new Uint8Array([1])],{type:'image/png'}));}
    }};
    const small=pngHeader(4000,3000);
    await normalizeToPdf(small,'small.png','image/png');
    assert.equal(embedded,small);assert.equal(decodeOptions,undefined);
    const out=await normalizeToPdf(pngHeader(8000,6000),'large.png','image/png');
    assert.equal(out.kind,'png');
    assert.equal(decodeOptions.resizeWidth,target.width);assert.equal(decodeOptions.resizeHeight,target.height);
    assert.equal(bitmapClosed,true);assert.equal(canvas.width,0);assert.equal(canvas.height,0);
  }finally{
    for(const [key,value] of Object.entries(saved)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}
  }
});
