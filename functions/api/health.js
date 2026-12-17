export function onRequestGet() {
  return Response.json({status:"ok",service:"selamer-dokan-tournament",checkedAt:new Date().toISOString()},{headers:{"Cache-Control":"no-store"}});
}
