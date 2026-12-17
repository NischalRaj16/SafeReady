// Tile planning for user-requested, bounded offline areas. Never prefetch on page load.
export const MAP_CACHE='safeready-map-tiles-v1';
export const MAX_TILES=3000;
export const MAX_BYTES=50_000_000;
export const TAIWAN_BOUNDS={west:117.8,south:21.5,east:123.3,north:26.6};

function tileX(lon,z){return Math.floor((lon+180)/360*2**z);}
function tileY(lat,z){const rad=Math.max(-85.05,Math.min(85.05,lat))*Math.PI/180;return Math.floor((1-Math.asinh(Math.tan(rad))/Math.PI)/2*2**z);}

export function tilesForArea(lon,lat,radiusKm){
  if(!Number.isFinite(lon)||!Number.isFinite(lat)||!Number.isFinite(radiusKm)||radiusKm<1||radiusKm>20||
    lon<TAIWAN_BOUNDS.west||lon>TAIWAN_BOUNDS.east||lat<TAIWAN_BOUNDS.south||lat>TAIWAN_BOUNDS.north)throw Error('Choose a Taiwan map area');
  const dLat=radiusKm/111.32,dLon=radiusKm/(111.32*Math.cos(lat*Math.PI/180));
  const west=Math.max(TAIWAN_BOUNDS.west,lon-dLon),east=Math.min(TAIWAN_BOUNDS.east,lon+dLon);
  const south=Math.max(TAIWAN_BOUNDS.south,lat-dLat),north=Math.min(TAIWAN_BOUNDS.north,lat+dLat);
  const tiles=tilesForBounds(west,south,east,north,6,14);
  if(tiles.length>MAX_TILES)throw Error('Area is too large');
  return tiles;
}

function tilesForBounds(west,south,east,north,minZoom,maxZoom){
  const tiles=[];
  for(let z=minZoom;z<=maxZoom;z++){
    for(let x=tileX(west,z);x<=tileX(east,z);x++)for(let y=tileY(north,z);y<=tileY(south,z);y++){
      if(tileIntersectsTaiwan(z,x,y))tiles.push([z,x,y]);
    }
  }
  return tiles;
}

export function tilesForTaiwanOverview(){
  const {west,south,east,north}=TAIWAN_BOUNDS;
  return tilesForBounds(west,south,east,north,6,10);
}

export function tileIntersectsTaiwan(z,x,y){
  if(!Number.isInteger(z)||!Number.isInteger(x)||!Number.isInteger(y)||z<0||z>14||x<0||y<0||x>=2**z||y>=2**z)return false;
  const n=2**z;
  const west=x/n*360-180,east=(x+1)/n*360-180;
  const north=Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI;
  const south=Math.atan(Math.sinh(Math.PI*(1-2*(y+1)/n)))*180/Math.PI;
  return east>=TAIWAN_BOUNDS.west&&west<=TAIWAN_BOUNDS.east&&north>=TAIWAN_BOUNDS.south&&south<=TAIWAN_BOUNDS.north;
}
