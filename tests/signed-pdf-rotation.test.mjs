import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {extractSignedPdf} from '../Eklenti/signed-pdf.mjs';
import {normalizeToPdf} from '../Eklenti/document-input.mjs';
import {rotationLayout,displayPointToPage} from '../Eklenti/display-rotation.mjs';
const signedOid=[42,134,72,134,247,13,1,7,2], dataOid=[42,134,72,134,247,13,1,7,1];
function der(tag,body){const n=body.length;return [tag,...(n<128?[n]:n<256?[129,n]:[130,n>>8,n&255]),...body];}
function envelope(pdf){return Uint8Array.from(der(48,[...der(6,signedOid),...der(160,der(48,[...der(2,[1]),...der(49,[]),...der(48,[...der(6,dataOid),...(pdf?der(160,der(4,pdf)):[])]),...der(49,[])]))]));}
test('DER SignedData with PDF extension extracts precisely the encapsulated bytes',async()=>{
 const pdf=Array.from(new TextEncoder().encode('%PDF-1.7\n'+ 'A'.repeat(300)+'\n%%EOF'));
 const src=envelope(pdf),copy=src.slice();
 const extracted=await normalizeToPdf(src,'ustyazi.pdf_11-12-2026.pdf','application/pdf');
 assert.equal(extracted.kind,'signed-pdf');assert.deepEqual(extracted.bytes,Uint8Array.from(pdf));assert.deepEqual(src,copy);
 assert.equal((await normalizeToPdf(Uint8Array.from(pdf),'test.pdf')).kind,'pdf');
});
test('detached, truncated or non-PDF signed content does not masquerade as PDF',()=>{
 assert.throws(()=>extractSignedPdf(envelope(null)),/ayrık/);
 assert.throws(()=>extractSignedPdf(envelope([1,2,3])),/PDF/);
 const b=envelope([37,80,68,70,45]);assert.throws(()=>extractSignedPdf(b.slice(0,-1)));
});
test('rotation and pointer inverse at four orientations',()=>{
 assert.deepEqual(rotationLayout(100,200,90),{width:200,height:100,x:200,y:0,rotation:90});
 const cases=[[0,20,30],[90,170,20],[180,80,170],[270,30,80]];
 for(const [angle,x,y] of cases)assert.deepEqual(displayPointToPage(x,y,100,200,angle),{x:20,y:30});
 assert.equal(rotationLayout(100,200,360).rotation,0);
});
test('display rotation does not clear cache, render or block on OCR',()=>{
 const js=fs.readFileSync(new URL('../Eklenti/viewer.js',import.meta.url),'utf8');
 const fn=js.slice(js.indexOf('function rotatePage(view)'),js.indexOf('function rebaseForExplicitOcr'));
 assert.match(fn,/displayRotation/);assert.match(fn,/applyZoom\(\)/);
 assert.doesNotMatch(fn,/state\.busy|view\.processing|releaseCanvas\(|enqueuePage\(|processPageText\(|view\.words\s*=/);
 assert.match(js,/if\(forceOcr && view\.rotation!==/);
});
