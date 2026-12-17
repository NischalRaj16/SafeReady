// Great-circle distance in kilometres between two points.
export function distanceKm(lat,lon,bLat,bLon) {
  const rad = Math.PI/180;
  const a = Math.sin((bLat-lat)*rad/2)**2 + Math.cos(lat*rad)*Math.cos(bLat*rad)*Math.sin((bLon-lon)*rad/2)**2;
  return 12742*Math.asin(Math.min(1,Math.sqrt(a)));
}
