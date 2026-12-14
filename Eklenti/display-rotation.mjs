/** Display-only quarter-turn. Original PDF, canvas and OCR coordinates stay stable. */
export function rotationLayout(width,height,angle=0){
  const rotation=((angle%360)+360)%360;
  switch(rotation){
    case 90:return {width:height,height:width,x:height,y:0,rotation};
    case 180:return {width,height,x:width,y:height,rotation};
    case 270:return {width:height,height:width,x:0,y:width,rotation};
    default:return {width,height,x:0,y:0,rotation:0};
  }
}
export function displayPointToPage(x,y,width,height,angle=0){
  const layout=rotationLayout(width,height,angle);
  let p;
  switch(layout.rotation){
    case 90:p={x:y,y:height-x};break;
    case 180:p={x:width-x,y:height-y};break;
    case 270:p={x:width-y,y:x};break;
    default:p={x,y};
  }
  return {x:Math.max(0,Math.min(width,p.x)),y:Math.max(0,Math.min(height,p.y))};
}
