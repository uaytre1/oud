// Private instrument study IV. The seed makes the grain stable across notes.
export function neck(k){
 const stops=[['#554238','#3c2b23','#291e1b'],['#af7450','#753d24','#472315'],['#805035','#603522','#382218']][k]
 let drawing='<svg aria-hidden=true viewBox="0 0 375 144" preserveAspectRatio="none"><defs><linearGradient id="w'+k+'" x2="0" y2="1">'+stops.map((s,i)=>'<stop offset="'+i/2+'" stop-color="'+s+'"/>').join('')+'</linearGradient><clipPath id="n'+k+'"><path d="M40 12L375 3V141L40 132Z"/></clipPath><pattern id="i'+k+'" width="18" height="5" patternUnits="userSpaceOnUse"><path fill="#e6d8bc" d="M0 2.5L4 0L8 2.5L4 5Z"/><path fill="#69594c" d="M11 .5h3v4h-3z"/></pattern></defs><g clip-path="url(#n'+k+')"><rect width="375" height="144" fill="url(#w'+k+')"/>'
 let r=47;const rand=()=>((r=r*16807%2147483647)/2147483647)
 for(let i=0;i<265;i++){
 let y=rand()*143,x=rand()*384-96
 drawing+='<path fill="none" d="M'+x.toFixed(1)+' '+y.toFixed(1)+'q70 '+(rand()*6-3).toFixed(1)+' 137 '+(rand()*3-2).toFixed(1)+'t155 0" stroke="'+(rand()>.6?'#dfcbb9':'#170c06')+'" stroke-opacity="'+(rand()*.21).toFixed(2)+'" stroke-width="'+(.25+rand()*.8).toFixed(2)+'"/>'
 }
 for(let top of [true,false])drawing+='<g transform="translate(40 '+(top?12:127)+') rotate('+(top?'-1.53':'1.53')+')"><rect width="350" height="5" fill="#271915"/><rect width="350" height="5" fill="url(#i'+k+')" stroke="#cbbb9a" stroke-width=".6"/></g>'
 drawing+='</g><rect x="36" y="12" width="6" height="120" rx="1" fill="#eee6ce"/><rect x="37" y="12" width="1" height="120" fill="#fff8ed"/>'
 for(let f=1;f<=5;f++){const x=40+1250*(1-2**(-f/12));drawing+='<path d="M'+x+' 19V125" stroke="#ecdfbe" stroke-width=".8" stroke-dasharray="1 3" opacity=".24"/>'}
 for(let i=1;i<=6;i++){
  let y=72+(3.5-i)*18.7, y2=72+(3.5-i)*22
  drawing+='<g data-c="'+i+'"><text x="16" y="'+(y+4)+'" font-size="12" font-family="Archivo" text-anchor="middle" fill="currentColor">'+i+'</text>'
  for(let offset of i===6?[0]:[-1.4,1.4]){
   let path='M42 '+(y+offset)+'L375 '+(y2+offset)
   drawing+='<path d="'+path+'" stroke="#1b0b06" opacity=".65" stroke-width="1.3" transform="translate(0 1.2)"/><path d="'+path+'" stroke="#ebe1cf" stroke-width="'+(.7+i*.08)+'" opacity=".85"/><path class="lightWire" d="'+path+'" stroke="#fff8e4" stroke-width="1.35"/>'
  }
  drawing+='</g>'
 }
 return '<div class=neck>'+drawing+'<g class=finger><path fill="#fff3cd" stroke="#422819" stroke-width="1.7" d="M-11 0Q-4-3 0-12Q4-3 11 0Q4 3 0 12Q-4 3-11 0Z"/></g></svg></div>'}
