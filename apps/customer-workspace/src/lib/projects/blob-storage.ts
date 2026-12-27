// Exact byte identity; no decoding, resampling or lossy compression.
const digests=new WeakMap<Blob,Promise<string>>();
export function assetDigest(blob:Blob):Promise<string>{
 let pending=digests.get(blob);
 if(!pending){pending=(async()=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(v=>v.toString(16).padStart(2,'0')).join(''))();digests.set(blob,pending);pending.catch(()=>digests.delete(blob));}
 return pending;
}
export async function assetKey(blob:Blob):Promise<string>{return (await assetDigest(blob))+':'+blob.type;}
export function uniqueAsset<T>(map:Map<string,T>,key:string,create:()=>T):T{
 const existing=map.get(key);if(existing!==undefined)return existing;
 const value=create();map.set(key,value);return value;
}
export async function quotaMessage(bytes:number,storage:Pick<StorageManager,'estimate'>|undefined):Promise<string>{
 const mib=(value:number)=> (value/1024/1024).toFixed(1)+'MB';
 let detail='';
 try{const e=await storage?.estimate();if(Number.isFinite(e?.quota)&&Number.isFinite(e?.usage))detail=' · 브라우저 사용량 '+mib(e!.usage!)+' / 할당량 '+mib(e!.quota!);}catch{}
 return '브라우저 저장 공간이 부족해요. 새 자산 최대 '+mib(bytes)+detail+'. 기존 저장본은 유지됩니다. 백업 파일로 보관하거나 다른 브라우저에서 저장해 주세요.';
}
