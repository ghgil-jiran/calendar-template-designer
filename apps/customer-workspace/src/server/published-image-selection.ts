// A published source is copied for a new customer project. Keep every referenced
// asset (even hidden objects and master data), not the authoring upload history.
// Do not mutate the published version or remove anything from storage.
type Asset = {id?:string;origin?:string;src?:string;assetId?:string;previewSrc?:string;thumbnail?:string;printSource?:{assetId?:string}};
export function omitUnusedMonthlyPhotos<T extends {template?:{resources?:{assets?:Asset[]}}}>(project:T):T {
 const list=project.template?.resources?.assets;
 if(!Array.isArray(list))return project;
 const candidates=new Set(list.filter(a=>a?.origin==='editor-monthly-photo'&&a.id&&a.src));
 if(!candidates.size)return project;
 const used=new Set<string>();
 const visit=(value:unknown)=>{
  if(typeof value==='string'){used.add(value);return;}
  if(!value||typeof value!=='object'||candidates.has(value as Asset))return;
  for(const child of Object.values(value))visit(child);
 };
 visit(project);
 const filtered=list.filter(asset=>!candidates.has(asset)||[asset.id,asset.assetId,asset.src,asset.previewSrc,asset.thumbnail,asset.printSource?.assetId].some(value=>typeof value==='string'&&used.has(value)));
 if(filtered.length===list.length)return project;
 return {...project,template:{...project.template,resources:{...project.template?.resources,assets:filtered}}};
}
