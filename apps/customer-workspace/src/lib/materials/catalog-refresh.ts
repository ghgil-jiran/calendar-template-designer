import type {CatalogResponse,TemplateCard} from '../api/contracts';
export function currentCatalogCard(catalog:CatalogResponse,card:TemplateCard){
 return catalog.templates.find(t=>t.id===card.id);
}
// Check only lightweight publication metadata between full reads. Renew signed URLs
// well before their one-hour expiry, and coalesce simultaneous focus/click requests.
export function createCatalogRefresh(fetcher:typeof fetch=globalThis.fetch,now=Date.now){
 let current:CatalogResponse|null=null,loadedAt=0,inFlight:Promise<CatalogResponse>|null=null;
 async function read(path:string){const response=await fetcher(path,{cache:'no-store',signal:AbortSignal.timeout(30000)});if(!response.ok)throw Error('catalog unavailable');return response.json();}
 function refresh(force=false):Promise<CatalogResponse>{
  if(inFlight)return inFlight;
  inFlight=(async()=>{
   if(!force&&current&&now()-loadedAt<45*60*1000){
    if(current.mode==='review')return current;
    if(current.revision){const status=await read('/api/workspace/catalog?revision=1');if(status.revision===current.revision)return current;}
   }
   const result=await read('/api/workspace/catalog') as CatalogResponse;
   if(!['review','published'].includes(result.mode)||!Array.isArray(result.templates))throw Error('invalid catalog');
   current=result;loadedAt=now();return result;
  })().finally(()=>{inFlight=null;});
  return inFlight;
 }
 return {refresh};
}
