// Vector plan of a fictional public garden. Positions in the input file are in percentages.
module.exports=function park(){
 let s=85038;
 const rand=()=>((s=(1664525*s+1013904223)>>>0)/4294967296);
 const seq=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('');
 const pick=a=>a[Math.floor(rand()*a.length)];
 const p=(d,f,stroke='none',w=1,extra='')=>'<path d="'+d+'" fill="'+f+'" stroke="'+stroke+'" stroke-width="'+w+'" '+extra+'/>';
 const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
 const place=(x,y,el,t='')=>'<g transform="translate('+x+' '+y+') '+t+'">'+el+'</g>';
 const line=(d,c,w,ex='')=>p(d,'none',c,w,ex);
 const use=(kind,x,y,size=1)=>'<use href="#'+kind+'" transform="translate('+x+' '+y+') scale('+size+')"/>';
 const trees=(x,y,n,rx=35,ry=21)=>Array.from({length:n},()=>{const a=rand()*Math.PI*2,r=Math.sqrt(rand());return [Math.round(x+rx*Math.cos(a)*r),Math.round(y+ry*Math.sin(a)*r),pick(['pine','nut','oak','oak','fir','pear','pine','nut','fir','rose']),(.45+rand()*.68).toFixed(2)]}).sort((a,b)=>a[1]-b[1]).map(([x,y,k,a])=>use(k,x,y,a)).join('');
 let defs='<defs><pattern width="32" height="32" id="waves" patternUnits="userSpaceOnUse"><path d="M1 7h9m6 15h8" stroke="#e8f8f2" stroke-linecap="round" opacity=".55" stroke-width="2"/></pattern>';
 const sw=[['pine','#246e5a','#529d70'],['oak','#519855','#8bbe65'],['nut','#7daa43','#c8d467'],['fir','#2f815b','#60b083'],['pear','#579757','#98be5a'],['rose','#cb7356','#f69b7f']];
 for(const [k,a,b]of sw){
  const fir=k==='pine'||k==='fir';
  defs+='<g id="'+k+'"><ellipse rx="11" ry="4.3" cx="5" cy="0" fill="#345534" opacity=".19"/>'+line('M0 0v-20','#77513c',3)+(fir?p('M-11 -6 L-7 -16 L-10 -15 L-5 -25 L-7 -24 L0 -38 L8 -24 L6 -24 L10 -15 L8 -16 L12 -6Q0 -3 -11 -6',a)+p('M0 -38 L0 -8L-10 -6L-7 -16L-10 -15L-5 -25L-7 -24Z',b):p('M-1 -5 C-16 -5 -16 -19 -10 -24Q-8 -32 -1 -31Q7 -32 10 -23C17 -11 10 -5 -1 -5',a)+p('M-4 -10C-17 -10 -14 -26 -7 -28Q-2 -35 5 -28C12 -17 2 -12 -4 -10',b)+line('M0 -4V-16M0 -10l-5 -5M0 -14l4 -4','#546d3b',1.5))+'</g>';
 }
 defs+='<g id="gate"><path d="M-18 3v-23h6V3m24 0v-23h6V3" fill="#ecdbbb" stroke="#a9926e" stroke-width="1.4"/><path d="M-23 -19l6 -6h34l6 6Z" fill="#315c59"/><rect x="-22" y="-20" width="44" height="3" fill="#1b4444"/></g></defs>';
 const coast='M-20 470Q75 420 201 438T454 433Q567 434 569 381T654 319Q775 298 738 233Q717 181 664 174Q595 141 621 88Q657 14 581 -14L-20 -14Z';
 const road='M-21 273Q50 280 94 298Q184 344 330 265Q420 202 516 269Q572 294 687 197L739 174M409 -12Q374 122 329 265Q282 304 274 361L271 471M61 274Q104 223 113 138Q149 34 315 84L374 114M274 360Q363 429 497 365Q540 334 516 269M317 280Q385 304 517 269M186 324Q50 382 52 463M419 232Q461 193 559 179L607 144';
 const path='M248 100C274 148 282 197 235 236Q205 258 125 241M335 252Q276 240 260 211M567 183Q557 117 494 96T380 89M556 260Q511 285 568 331M267 423L251 372L157 371Q120 404 133 435';
 const path2='M80 437Q257 391 360 430Q527 447 543 396Q549 314 648 310Q743 292 726 244Q700 187 632 175Q548 127 627 0';
 const lawn=(x,y,rx,ry,c)=>'<ellipse fill="'+c+'" cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"/>';
 const detail=seq(610,i=>{let x=Math.floor(rand()*800),y=Math.floor(rand()*470);return line('M'+x+' '+y+'l-2 -3m2 3l3 -2','#65a462',1.6,'opacity=".35"')});
 const boat=place(686,394,p('M-29 6h61l-10 10h-40Z','#20586a')+p('M-20 3H0V-28Z','#fff5cc')+p('M3 2h18L3 -15Z','#f46b43')+line('M1 -31V6','#426467',2)+line('M-21 20h44m-49 5h65','#ddf8fb',2));
 let m='<svg class="parkArt" aria-hidden="true" viewBox="0 0 800 488" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">'+defs+'<rect width="800" height="488" fill="#85cdcf"/><rect width="800" height="488" fill="url(#waves)"/>'+p(coast,'#c8df99','#dff4d8',18)+p(coast,'#c5df93','#91bd7e',6);
 m+='<clipPath id="land"><path d="'+coast+'"/></clipPath><g clip-path="url(#land)">'+p('M-20 103Q164 -65 346 53Q411 104 452 53L546 -19H-21Z','#98c47a')+p('M343 180C440 158 506 157 549 107Q561 14 501 -19L687 -16L637 176L358 206Z','#a0ca79')+p('M-10 440V325L105 333L265 379L164 477Z','#aed183')+lawn(192,199,88,69,'#d7e88c')+detail;
 m+=line(road,'#b6c382',27)+line(road,'#f8f1d4',23)+line(road,'#e4d4ac',1.8,'stroke-dasharray="5 7"')+line(path,'#fbefc8',10)+line(path2,'#fff2cb',9);
 m+=p('M390 218Q421 169 478 206T538 249Q450 284 390 218','#abd771')+p('M403 205Q462 171 523 237L500 241Q461 197 390 219Z','#f3c761');
 m+=seq(39,()=>circle(410+Math.floor(rand()*84),196+Math.floor(rand()*27),2,pick(['#ea7162','#fff9e5','#fcb05c'])));
 m+='</g>'+boat;
 m+=trees(85,46,39,120,72)+trees(209,27,27,110,34)+trees(420,33,26,138,62)+trees(522,115,38,78,40)+trees(326,134,24,39,44)+trees(31,172,34,58,76)+trees(291,194,9,18,35)+trees(61,388,21,47,33)+trees(188,398,11,39,16)+trees(440,331,21,59,18)+trees(512,394,10,34,15)+trees(683,217,12,35,16)+trees(588,313,8,42,17);
 m+=place(621,247,lawn(1,7,70,42,'#98b779')+lawn(0,0,67,40,'#f6ce98')+seq(4,i=>line('M'+(-62+i*8)+' -3a'+(62-i*8)+' '+(37-i*4)+' 0 0 0 '+(124-i*16)+' 0','#bb8860',3))+p('M-36 -7L0 -25L36 -7V9H-36Z','#b3614a')+p('M-42 -9L0 -36L42 -9Z','#ec8e60')+p('M-28 8v-13h56v13Z','#64413c'));
 m+=place(374,357,seq(3,i=>place(i*16,0,p('M0 -20l8 -10 8 10v28H0Z','#e6f0cf','#65977d',2)+p('M0 -18h16v16H0Z','#a1cfc0','#75a88e',1)+line('M8 -18v16','#fff7da',2))))+seq(5,i=>place(308+i*27,387,p('M0 0h21v9H0Z','#797e44')+seq(5,j=>circle(2+j*4,2,3,pick(['#f5a92f','#ed7868','#fff9e5'])))));
 m+=place(133,160,p('M-11 0l4 -38H8L11 0Z','#ffebc3','#9d9f6a')+p('M-15 -38l15 -14 15 14Z','#bd5838')+seq(4,i=>place(0,-34,p('M0 0l-7 -26H0L3 0Z','#fff8dd','#855738',1),'rotate('+(i*90+35)+')'))+circle(0,-34,4,'#874134'));
 m+=seq(3,i=>place(173+27*i,243,line('M-6 0H6m-12 4H6','#a0663c',3)))+use('gate',43,291)+use('gate',390,54)+use('gate',269,426);
 m+=p('M693 188l130 -15v30L698 216Z','#bb8556')+seq(13,i=>line('M'+(696+i*10)+' '+(190-i*1.1)+'l4 24','#dbac78',6))+line('M696 188L823 173M696 215L823 201','#875632',2)+use('gate',710,201);
 for(const [x,y,title] of [[43,314,'西门'],[422,57,'北门'],[300,430,'南门'],[744,184,'东门']])m+='<text x="'+x+'" y="'+y+'" font-family="sans-serif" font-size="18" font-weight="700" fill="#205047" stroke="#faf2d7" stroke-width="4" paint-order="stroke" text-anchor="middle">'+title+'</text>';
 m+=place(746,406,line('M-38 17h62m-45 8h20','#d4f8eb',3)+p('M0 0l12 6 -12 2 -11 -7 11 -10Z','#f9fbef')+p('M14 0l13 6 -11 3 -7 -6 8 -6Z','#f9fbef'),'scale(.6)');
 return m+'</svg>'
}
