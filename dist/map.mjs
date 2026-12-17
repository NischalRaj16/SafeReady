const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
// North-up equirectangular locator. Dots are source coordinates, never a recommended route.
export function shelterMap(islands,sites,position,lang='en'){
  const zh=lang==='zh',lead=sites.slice(0,8),w=760,h=380;
  const coordinates=sites.map(x=>[x.row[4],x.row[3]]);
  if(position)coordinates.push([position.longitude,position.latitude]);
  if(!coordinates.length)coordinates.push([118,21.8],[122,26.5]);
  const xs=coordinates.map(p=>p[0]),ys=coordinates.map(p=>p[1]);
  const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys);
  const midX=(left+right)/2,midY=(top+bottom)/2,cos=Math.cos(midY*Math.PI/180);
  const scale=Math.min(680/(Math.max(.025,right-left)*cos),310/Math.max(.025,top-bottom));
  const x=lon=>(w/2+(lon-midX)*scale*cos).toFixed(1),y=lat=>(h/2-(lat-midY)*scale).toFixed(1);
  const title=zh?'地震避難處所位置圖':'Earthquake shelter locator';
  const paths=islands.map(r=>'<path d="M'+r.map(p=>x(p[0])+','+y(p[1])).join('L')+'Z"/>').join('');
  const pins=lead.map(({row},i)=>`<g><circle cx="${x(row[4])}" cy="${y(row[3])}" r="9" fill="#155b51"/><text x="${x(row[4])}" y="${Number(y(row[3]))+4}" text-anchor="middle" fill="white" font-size="11">${i+1}</text></g>`).join('');
  const key=lead.map(({row},i)=>`<text x="18" y="${h+64+i*22}">${i+1}. ${escape(row[0]+' · '+row[1]+' '+row[2])}</text>`).join('');
  const here=position?`<circle cx="${x(position.longitude)}" cy="${y(position.latitude)}" r="6" fill="#bf4928" stroke="white" stroke-width="2"/>`:'';
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" viewBox="0 0 ${w} ${h+100+lead.length*22}" font-family="sans-serif" font-size="15"><title>${title}</title><rect width="100%" height="100%" fill="#fff"/><svg width="${w}" height="${h}" overflow="hidden"><rect width="100%" height="100%" fill="#dcebec"/><g fill="#eff2df" stroke="#819a89" stroke-width="1">${paths}</g><g fill="#64867b">${sites.map(({row})=>`<circle cx="${x(row[4])}" cy="${y(row[3])}" r="1.5"/>`).join('')}</g>${pins}${here}<text x="18" y="27">↑ N</text></svg><text x="18" y="${h+24}" font-size="19" font-weight="bold">${title}</text><text x="18" y="${h+45}">${zh?'消防署名錄 · 開設未確認 · 非導航地圖':'Fire Agency listings · opening status unverified · no road routing'}</text>${key}<text x="18" y="${h+85+lead.length*22}" font-size="12">Natural Earth · Taiwan NFA · 2026-12-03</text></svg>`;
}
