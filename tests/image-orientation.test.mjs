import test from 'node:test';
import assert from 'node:assert/strict';
import {jpegExifOrientation} from '../Eklenti/document-input.mjs';

function fixture(orientation, little) {
  const b=new Uint8Array(40);
  b.set([255,216,255,225,0,34,69,120,105,102,0,0]);
  const v=new DataView(b.buffer);
  v.setUint16(12,little?0x4949:0x4d4d);
  v.setUint16(14,42,little);v.setUint32(16,8,little);
  v.setUint16(20,1,little);v.setUint16(22,0x0112,little);
  v.setUint16(24,3,little);v.setUint32(26,1,little);v.setUint16(30,orientation,little);
  b.set([255,217],38);
  return b;
}
test('EXIF orientations 1–8 in both byte orders',()=>{
  for(const little of [true,false])for(let i=1;i<=8;i++)assert.equal(jpegExifOrientation(fixture(i,little)),i);
});
test('Missing, truncated and invalid EXIF safely preserve orientation',()=>{
  assert.equal(jpegExifOrientation(new Uint8Array([255,216,255,217])),1);
  assert.equal(jpegExifOrientation(fixture(6,true).slice(0,25)),1);
  assert.equal(jpegExifOrientation(fixture(9,true)),1);
});
