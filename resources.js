// The same resources are read from the Mac or the portable practice page.
export const asset=path=>window.TURBO_ASSET?.(path) || path.split('/').pop();
export async function binary(path){
  const r=await fetch(asset(path));
  if(!r.ok)throw new Error(path+' '+r.status);
  return r.arrayBuffer();
}
