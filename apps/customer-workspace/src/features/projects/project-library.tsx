'use client';
import {useEffect,useRef,useState} from 'react';
import {Button} from '@/components/ui/button';
import {OrderOptionsForm} from './order-options';
import {orderSpec,previewCart,putPreviewCart,updatePreviewCart,type OrderSpec} from '@/lib/projects/order-draft';
import {downloadReviewPdf} from './review-pdf';
import {NativePreview} from '@/features/materials/native-preview';
import {Panel} from '@/components/ui/panel';
import {deleteLocalProject,listLocalProjects,readSnapshot,hydrateSnapshot,type ProjectSummary} from '@/lib/projects/store';
export function downloadBackup(blob:Blob,name:string){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=(name.replace(/[\\/:*?"<>|]/g,'_').slice(0,80)||'학교 달력')+'.calendar-backup';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);}
export function ProjectLibrary({onOpen,onDeleted,refresh=0}:{onOpen:(id:string)=>Promise<void>;onDeleted?:(id:string)=>void;refresh?:number}){
 const [editingOrder,setEditingOrder]=useState<string|null>(null);
 const [order,setOrder]=useState<(ProjectSummary&{spec:OrderSpec|null})|null>(null);const orderDialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(order)orderDialog.current?.showModal();},[order]);
 const [projects,setProjects]=useState<ProjectSummary[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(''),[failure,setFailure]=useState(''),[retry,setRetry]=useState(0),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;};},[]);
 useEffect(()=>{let active=true;setLoading(true);setFailure('');listLocalProjects().then(rows=>{if(active)setProjects(rows);}).catch(error=>{if(active)setFailure(error.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[retry,refresh]);
 const grid=useRef<HTMLDivElement>(null);
 const [visibleHeight,setVisibleHeight]=useState<number>();
 useEffect(()=>{
  const list=grid.current;
  if(!list||projects.length<=9){setVisibleHeight(undefined);return;}
  const cards=Array.from(list.children).slice(0,9);
  const resize=new ResizeObserver(()=>{
   const ninth=cards[8].getBoundingClientRect();
   const first=cards[0].getBoundingClientRect();
   setVisibleHeight(Math.ceil(ninth.bottom-first.top));
  });
  cards.forEach(card=>resize.observe(card));
  return()=>resize.disconnect();
 },[projects,loading]);
 async function action(id:string,job:()=>Promise<void>){setBusy(id);setFailure('');try{await job();if(alive.current)setRetry(v=>v+1);}catch(error){if(alive.current)setFailure(error instanceof Error?error.message:'작업을 마치지 못했어요.');}finally{if(alive.current)setBusy('');}}
 const scrollStyle={maxHeight:visibleHeight};
 const queued=new Map(previewCart().map(item=>[item.projectId,item]));
 return <>
  <dialog ref={orderDialog} className="template-change-dialog" aria-labelledby="project-order-title" onClose={()=>setOrder(null)}>
    <h2 id="project-order-title">{order?.name} 주문하기</h2>
    {order&&<OrderOptionsForm key={order.id} spec={order.spec} onClose={()=>orderDialog.current?.close()} onSubmit={async options=>{
      const current=await readSnapshot(order.id);
      if(current.record.revision!==order.revision)throw Error('편집본이 변경됐어요. 주문 옵션을 다시 열어 주세요.');
      const project=current.record.appliedProject;
      const spec=project&&orderSpec(project);
      if(!spec)throw Error('검토용 견적을 확인할 수 없습니다.');
      putPreviewCart(order.id,order.revision,spec,options);
      orderDialog.current?.close();
      setRetry(value=>value+1);
    }}/>}

  </dialog>
  {failure&&<Panel><p role="alert" className="field-error">{failure}</p><Button disabled={Boolean(busy)} onClick={()=>setRetry(v=>v+1)}>다시 확인하기</Button></Panel>}
  {loading?<p role="status">저장한 프로젝트를 확인하고 있어요.</p>:projects.length?<div className="project-scroll" style={scrollStyle} tabIndex={projects.length>9?0:undefined} aria-label="저장한 달력 목록"><div ref={grid} className="project-grid">
    {projects.map(project=><Panel className="project-card" key={project.id}>
      <ProjectCover id={project.id} revision={project.revision}/>
      <div className="project-card-heading">
        <h2 title={project.name}>{project.name}</h2>
        <span className="badge">{queued.has(project.id)?'결제대기중 · 검토용':project.receiptNumber||'저장됨'}</span>
          <Button className="project-card-delete" disabled={Boolean(busy)} onClick={()=>{if(window.confirm(`‘${project.name}’과 함께 보관한 사진을 이 브라우저에서 삭제할까요? 삭제 후에는 복원할 수 없어요.`))void action(project.id,async()=>{await deleteLocalProject(project.id);onDeleted?.(project.id);});}}>삭제</Button>
      </div>
      <p className="muted">마지막 저장 <time dateTime={project.updatedAt}>{new Date(project.updatedAt).toLocaleString('ko-KR')}</time></p>
      <div className="project-card-actions">
        <Button variant="primary" disabled={Boolean(busy)} onClick={()=>void action(project.id,()=>onOpen(project.id))}>편집하기</Button>
        <div className="project-card-order-actions">
          {queued.has(project.id)?<Button disabled={Boolean(busy)} aria-expanded={editingOrder===project.id} onClick={()=>setEditingOrder(current=>current===project.id?null:project.id)}>주문 수정하기</Button>:<Button disabled={Boolean(busy)} onClick={()=>void action(project.id,async()=>{
            const saved=await readSnapshot(project.id),applied=saved.record.appliedProject;
            setOrder({...project,revision:saved.record.revision,spec:applied?orderSpec(applied):null});
          })}>주문하기</Button>}
          <Button disabled={Boolean(busy)} onClick={()=>void action(project.id,async()=>{await downloadReviewPdf(project.id);})}>확인용 PDF 다운로드</Button>
        </div>
      </div>
      {editingOrder===project.id&&queued.get(project.id)&&<OrderOptionsForm spec={queued.get(project.id)!.spec}
       initialOptions={queued.get(project.id)!.options} onClose={()=>setEditingOrder(null)} onSubmit={async options=>{
        updatePreviewCart(project.id,options);
        setEditingOrder(null);
       }}/>}
      {busy===project.id&&<p role="status">처리하고 있어요.</p>}
    </Panel>)}
  </div></div>:!failure&&<Panel className="state-panel"><p>현재 저장된 달력이 없습니다.</p></Panel>}
 </>;
}

function ProjectCover({id,revision}:{id:string;revision:number}){
 const [saved,setSaved]=useState<ReturnType<typeof hydrateSnapshot>|null>(null);
 useEffect(()=>{
  let active=true;
  let urls:string[]=[];
  setSaved(null);
  void readSnapshot(id).then(snapshot=>{
   if(!active)return;
   const restored=hydrateSnapshot(snapshot);
   urls=restored.urls;
   setSaved(restored);
  }).catch(()=>{});
  return ()=>{active=false;urls.forEach(url=>URL.revokeObjectURL(url));};
 },[id,revision]);
 const project=saved?.appliedProject;
 const pages=project?.book.pageInstances;
 const page=pages?.find((entry:{role?:string})=>entry.role==='cover-front')||pages?.[0];
 const cover=saved?.template.coverUrl||saved?.template.pages[0]?.imageUrl;
 const previewWidth=project?Math.min(100,100*Number(project.productType.pageSize.width)/Number(project.productType.pageSize.height)*180/260):100;
 const previewSize={width:`${previewWidth}%`};
 return <div className="project-cover">
   {project&&page?<div className="project-cover-page" style={previewSize}><NativePreview project={project} pageId={page.id} compact showAssetWarning={false}/></div>:cover?<img src={cover} alt="저장한 달력 표지"/>:<p className="muted">표지 미리보기</p>}
 </div>;
}
