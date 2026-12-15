/* Turn Theme Creator scheduler compositions into native editable page objects. */
(function (root) {
  const backgroundRoles = new Set(['graphic-package-background','graphic-library-background',
    'background-decoration','ai-design-background']);
  const roles = {'cover-back':'inside-front','back-cover-front':'inside-back','monthly-back':'month-back',
    'front-insert':'inside-front','rear-insert':'inside-back'};
  function roleFor(page) {
    return roles[page?.role] ?? roles[page?.role?.replace(/-(front|back)$/, '')];
  }

  function create(project, page, layoutId, resolvedPhotos = {}) {
    const role=roleFor(page), layout=root.SchedulerLayouts.get(layoutId,role);
    if(!layout)throw new RangeError('이 페이지에 적용할 수 없는 스케줄러입니다.');
    const year=role==='month-back'?page.calendarYear:project.settings.year;
    const month=page.calendarMonth??1;
    const monthly=layout.scope==='monthly';
    const monday=project.settings.weekStart==='monday';
    const monthGrid=(year,month)=>{
      const offset=(new Date(Date.UTC(year,month-1,1)).getUTCDay()+Number(monday)*6)%7;
      const days=new Date(Date.UTC(year,month,0)).getUTCDate();
      return {offset,days,weekRows:Math.max(5,Math.ceil((offset+days)/7))};
    };
    const slots=root.SchedulerLayouts.elements({year},{number:page.number,month:monthly?month:undefined},layout,monthGrid);
    const objects=[];
    const add=(slot,part,type,x,y,width,height,fields={})=>{
      if(width<=0||height<=0)return;
      objects.push({id:`scheduler.${page.id}.${slot.slotId}.${part}`,type,role:'scheduler-layout',
        x,y,width,height,zIndex:objects.length+1,...fields,
        ...(monthly?{monthlyObjectKey:"scheduler:"+layout.id+":"+slot.slotId.replace(/^p\d+\./,"")+"."+part}: {})});
    };
    const text=(slot,part,value,x,y,w,h,options={})=>add(slot,part,'text',x,y,w,h,{
      content:String(value??''),style:{padding:0,fontSize:16,fontReferenceWidthPx:1000,
        verticalAlign:'middle',color:'#24364b',...options}
    });
    const shape=(slot,part,x,y,w,h,shapeType='rect',fill='#ffffff')=>add(slot,part,'shape',x,y,w,h,{
      shapeType,style:{fill,stroke:'#b9cada',strokeWidth:.5}
    });
    const schedule=(slot,part,x,y,w,h,day)=>add(slot,part,'monthly-schedule',x,y,w,h,{
      title:'',hideTitle:true,emptyStatePresentation:'blank',maxItems:day?2:6,...(day?{schedulerDay:day}:{}),
      style:{background:false,fontSize:10}
    });
    if(layout.id==='sched_annual_01'){
      const heading=slots.find(slot=>slot.slotId.endsWith('.heading'));
      if(heading)text(heading,'label',layout.title,heading.xPct,heading.yPct,heading.wPct,heading.hPct,{fontSize:26,fontWeight:700});
      add({slotId:`p${page.number}.${layout.id}`},'annual-plan','memo',3,14,94,82,{
        role:'annual-scheduler',memoLayout:'yearly-grid',title:layout.title,hideTitle:true,yearlyLayoutType:'yearly-month-cards',yearlyColumns:4,linesPerMonth:5,
        style:{structuredPlanner:true,fontSize:14,lineColor:'#b9cada',cellBackground:'#f6f9fc'},
        themeOrigin:{sourceIds:slots.filter(slot=>slot.type==='memo').map(slot=>slot.slotId),placement:'standard-style'}
      });
      return {id:layout.id,title:layout.title,objects,match:{status:'review',style:'yearly-month-cards',note:'연간 계획표 · 월별 박스형으로 통합 (전체 편집 가능)'}};
    }
    if(layout.id==='sched_annual_08'){
      const heading=slots.find(slot=>slot.slotId.endsWith('.heading'));
      if(heading)text(heading,'label',layout.title,3,3,94,8,{fontSize:26,fontWeight:700});
      const whole={slotId:`p${page.number}.${layout.id}`};
      add(whole,'annual-calendar','year-calendar',3,14,45,82,{
        startMonth:project.settings.startMonth||1,monthCount:12,columns:3,layoutType:'individual-month-boxes',showWeekdayHeader:true,
        style:{columnGap:4,rowGap:4,dateSize:7},themeOrigin:{sourceIds:slots.filter(s=>s.type==='monthly-calendar').map(s=>s.slotId),placement:'standard-style'}
      });
      add(whole,'goals','memo',49,14,48,82,{
        memoLayout:'yearly-grid',title:'월별 핵심 목표',hideTitle:true,yearlyLayoutType:'yearly-month-cards',yearlyColumns:2,linesPerMonth:7,
        style:{structuredPlanner:true,fontSize:12,lineColor:'#b9cada',cellBackground:'#f6f9fc'},
        themeOrigin:{sourceIds:slots.filter(s=>s.type==='goal').map(s=>s.slotId),placement:'standard-style'}
      });
      return {id:layout.id,title:layout.title,objects,match:{status:'review',style:'year-calendar+yearly-grid',note:'기존 연력과 연간 계획표 조합 · 개별 월 카드 색·목표 표시 차이는 검토 대상'}};
    }
    if(layout.id==='sched_monthly_11'||layout.id==='sched_monthly_15'){
      const heading=slots.find(slot=>slot.slotId.endsWith('.heading'));
      if(heading)text(heading,'label',`${year}년 ${month}월 · ${layout.title}`,3,3,94,8,{fontSize:26,fontWeight:700});
      if(layout.id==='sched_monthly_11'){
        const cal=slots.find(s=>s.type==='monthly-calendar'),events=slots.find(s=>s.type==='schedule'),memo=slots.find(s=>s.type==='memo');
        add(cal,'calendar','mini-calendar',cal.xPct,cal.yPct,cal.wPct,cal.hPct,{showAdjacentMonths:false});
        schedule(events,'schedule',events.xPct,events.yPct,events.wPct,events.hPct);
        add(memo,'notes','memo',memo.xPct,memo.yPct,memo.wPct,memo.hPct,{memoLayout:'lines',title:memo.label,lineCount:10,style:{lineColor:'#b9cada'}});
        return {id:layout.id,title:layout.title,objects,match:{status:'review',style:'mini-calendar+monthly-schedule+memo',note:'기존 미니 월력·월 일정·자유 메모 표준 개체 조합'}};
      }
      const tracker=slots.find(s=>s.type==='habit'),memos=slots.filter(s=>s.type==='memo');
      add(tracker,'tracker','memo',tracker.xPct,14,tracker.wPct,69,{memoLayout:'monthly-scheduler',title:tracker.label,hideTitle:true,dateBased:true,style:{schedulerPreset:'habit-cards',schedulerLabels:[tracker.label],fontSize:14,lineColor:'#b9cada'}});
      for(const slot of memos)add(slot,'notes','memo',slot.xPct,14+(slot.yPct-14)*69/82,slot.wPct,slot.hPct*69/82,{memoLayout:'lines',title:slot.label,lineCount:3,style:{lineColor:'#b9cada'}});
      const event={slotId:'month-events'};
      text(event,'label','이달의 일정',3,84,94,3,{fontSize:14,fontWeight:650});schedule(event,'schedule',3,88,94,8);
      return {id:layout.id,title:layout.title,objects,match:{status:'review',style:'habit-cards+memo',note:'일일 기록 트래커와 범용 메모 개체 조합'}};
    }
    const mappedMonthly={sched_monthly_09:'date-grid',sched_monthly_10:'weekly-bands',sched_monthly_12:'habit-cards',sched_monthly_13:'member-lanes',sched_monthly_16:'time-blocks',sched_monthly_17:'daily-notes'};
    if(mappedMonthly[layout.id]){
      const heading=slots.find(slot=>slot.slotId.endsWith('.heading'));
      if(heading)text(heading,'label',`${year}년 ${month}월 · ${layout.title}`,heading.xPct,heading.yPct,heading.wPct,heading.hPct,{fontSize:26,fontWeight:700});
      const preset=mappedMonthly[layout.id],hasDateEvents=preset==='date-grid',side=preset==='time-blocks',highlight=preset==='daily-notes';
      const mainH=hasDateEvents?78:highlight?60:69;
      const width=side?71:94;
      const mainSlot={slotId:`p${page.number}.${layout.id}`};
      add(mainSlot,'monthly','memo',3,hasDateEvents?18:14,width,mainH,{
        role:'monthly-scheduler',memoLayout:'monthly-scheduler',title:layout.title,hideTitle:true,dateBased:true,
        style:{schedulerPreset:preset,plannerLines:3,fontSize:12,lineColor:'#b9cada',...(preset==='habit-cards'?{schedulerLabels:slots.filter(slot=>slot.type==='habit').map(slot=>slot.label)}:{})},
        themeOrigin:{sourceIds:slots.filter(slot=>!slot.slotId.endsWith('.heading')).map(slot=>slot.slotId),placement:'standard-style'}
      });
      if(side)for(const slot of slots.filter(slot=>slot.slotId.includes('.sidebar.'))){
        const y=14+(slot.yPct-14)*69/82,h=slot.hPct*69/82;
        add(slot,'checklist','memo',slot.xPct,y,slot.wPct,h,{memoLayout:'checklist',title:slot.label,itemCount:4});
      }
      if(highlight)add(mainSlot,'highlight','memo',3,75,94,8,{memoLayout:'lines',title:'이달의 기억',lineCount:2});
      if(!hasDateEvents){const slot={slotId:'month-events'};text(slot,'label','이달의 일정',3,84,94,3,{fontSize:14,fontWeight:650});schedule(slot,'schedule',3,88,94,8);}
      return {id:layout.id,title:layout.title,objects,match:{status:'review',style:preset,note:'월간 표준 스케줄러로 매칭 · TC 원본과 표현 차이 검토 필요'}};
    }
    if(layout.id==='sched_annual_02'){
      const heading=slots.find(slot=>slot.slotId.endsWith('.heading'));
      if(heading)text(heading,'label',layout.title,heading.xPct,heading.yPct,heading.wPct,heading.hPct,{fontSize:26,fontWeight:700});
      const entries=slots.filter(slot=>slot.type==='schedule');
      const first=entries[0];
      add({slotId:`p${page.number}.${layout.id}`},'annual','event-list',3,14,94,82,{
        role:'annual-scheduler',binding:'calendar.events',displayMode:'year-by-month',scheduleLayoutType:'schedule-lined-grid',
        startMonth:project.settings.startMonth||1,monthCount:12,columns:4,hideTitle:true,
        style:{scheduleRowsPerMonth:first?.lines??5,monthBackground:'#f6f9fc',monthBorderWidth:.5,lineColor:'#b9cada',titleSize:16,fontSize:10},
        themeOrigin:{sourceIds:entries.map(slot=>slot.slotId),placement:'standard-style'}
      });
      return {id:layout.id,title:layout.title,objects,match:{status:'review',style:'schedule-lined-grid',note:'기존 연간 일정 개체 · 월별 일정·메모 밑줄형으로 통합'}};
    }
    const grid=monthGrid(year,month);
    const hasSchedule=slots.some(slot=>slot.type==='schedule'||slot.type==='day-memo');
    for(const slot of slots){
      let {xPct:x,yPct:y,wPct:w,hPct:h,label,type}=slot;
      if(monthly&&!hasSchedule&&y>=13){y=13+(y-13)*.83;h*=.83;}
      if(type==='text'){
        const heading=slot.slotId.endsWith('.heading');
        const weekday=slot.slotId.match(/\.weekday\.(\d+)$/);
        if(weekday && monday)label='월화수목금토일'[Number(weekday[1])];
        text(slot,'label',heading?(monthly?`${year}년 ${month}월 · ${layout.title}`:layout.title):label,
          x,y,w,h,{fontSize:heading?26:14,fontWeight:heading?700:550});
        continue;
      }
      if(type==='monthly-calendar'){
        if(slot.fill)shape(slot,'card',x+.4,y+.4,w-.8,h-.8,'rounded',slot.fill);
        if(monthly)add(slot,'calendar','mini-calendar',x,y,w,h,{showAdjacentMonths:false});
        else add(slot,'calendar','year-calendar',x,y,w,h,{
          baseYear:year,startMonth:slot.month,monthCount:1,columns:1,showWeekdayHeader:true,layoutType:'open-grid'
        });
        continue;
      }
      if(type==='schedule'&&monthly){schedule(slot,'schedule',x,y,w,h);continue;}
      if(type==='image'){
        const asset=resolvedPhotos[slot.slotId];
        add(slot,'photo','image-frame',x+.45,y+.45,w-.9,h-.9,{
          fit:'cover',image:{fit:'cover',...(asset?.src?{src:asset.src}:{})}
        });
        continue;
      }
      if(type==='lane'){
        shape(slot,'cell',x,y,w,h,'rect','transparent');
        text(slot,'record',label,x+.2,y,w-.4,h,{fontSize:9});
        continue;
      }
      x+=.4;y+=.4;w-=.8;h-=.8;
      shape(slot,'card',x,y,w,h,'rounded',slot.fill??'#f6f9fc');
      const titleHeight=Math.min(4,h*.27);
      if(type==='day-memo'&&!label)continue;
      text(slot,'label',label,x+.65,y+.2,w-1.3,titleHeight,{fontSize:Math.min(17,h*5),fontWeight:650});
      const bodyY=y+titleHeight+.35,bodyH=h-titleHeight-.7;
      if(slot.lines){
        const bodyX=x+(slot.photo?9.4:.65)+(type==='checklist'?2.5:0);
        const lineHeight=type==='progress'?bodyH*.67:bodyH;
        const bodyWidth=x+w-.65-bodyX;
        add(slot,'notes','memo',bodyX,bodyY,bodyWidth,lineHeight,{
          memoLayout:'lines',hideTitle:true,lineCount:slot.lines,style:{lineColor:'#8796a4'}
        });
        if(type==='checklist'){
          for(let index=0;index<slot.lines;index++){
            const rowHeight=lineHeight/slot.lines;
            text(slot,'check.'+index,'□',x+.65,bodyY+index*rowHeight,2,rowHeight,{fontSize:10});
          }
        }
        if(type==='schedule')add(slot,'schedule','event-list',bodyX,bodyY,bodyWidth,lineHeight,{
          hideTitle:true,emptyStatePresentation:'blank',displayMode:'limit',startMonth:slot.month,monthCount:1,maxItems:slot.lines,
          columns:1,style:{fontSize:10}
        });
        if(type==='progress'){
          const width=(w-1.3)/slot.count,height=bodyH-lineHeight;
          for(let index=0;index<slot.count;index++){
            const left=x+.65+index*width,top=bodyY+lineHeight;
            const diameter=Math.min(width*.84,height*.72);
            shape(slot,'mark.'+index,left+(width-diameter)/2,top+(height-diameter)/2,diameter,diameter,'circle','transparent');
            text(slot,'number.'+index,index+1,left,top,width,height,{fontSize:9,textAlign:'center'});
          }
        }
      }else if(slot.editable){
        shape(slot,'challenge-frame',x+1,bodyY,w-2,bodyH*.58,'rect','transparent');
        text(slot,'challenge','',x+1.3,bodyY,w-2.6,bodyH*.58,{fontSize:13});
        const size=Math.min(5,bodyH*.29),left=x+(w-size)/2,top=y+h-size-1;
        shape(slot,'stamp',left,top,size,size,'circle','transparent');
        text(slot,'stamp-label','완료',left,top,size,size,{fontSize:10,textAlign:'center'});
      }else if(type==='day-memo'){
        schedule(slot,'schedule',x+.5,bodyY,w-1,bodyH*.55,Number.parseInt(label,10));
        text(slot,'notes','',x+.65,bodyY+bodyH*.57,w-1.3,bodyH*.43,{fontSize:11});
      }else if(['habit','progress','stamp'].includes(type)){
        const count=type==='stamp'?1:type==='habit'?grid.days:10;
        const cols=type==='habit'?Math.min(8,count):count;
        const rows=Math.ceil(count/cols), width=(w-1.8)/cols,height=bodyH/rows;
        for(let index=0;index<count;index++){
          const markX=x+.9+(index%cols)*width,markY=bodyY+Math.floor(index/cols)*height;
          const diameter=Math.min(width*.56,height*.64);
          shape(slot,'mark.'+index,markX+(width-diameter)/2,markY+(height-diameter)/2,diameter,diameter,'circle','transparent');
          if(type==='habit')text(slot,'day.'+index,index+1,markX,markY,width,height,{fontSize:9,textAlign:'center'});
        }
        if(type==='progress')text(slot,'notes','',x+.8,bodyY+bodyH*.67,w-1.6,bodyH*.3);
      }else if(type==='checklist'||type==='goal'||type==='review'||type==='mood'){
        const rows=type==='mood'?1:3;
        for(let index=0;index<rows;index++){
          const rowY=bodyY+bodyH*index/rows;
          const bullet=type==='checklist'?'□':type==='goal'?`${index+1}.`:type==='review'&&index===0?'☆☆☆☆☆':type==='mood'?'○':'';
          text(slot,'record.'+index,bullet,x+.65,rowY,w-1.3,bodyH/rows,{fontSize:Math.min(14,h*5)});
        }
      }else{
        if(type==='timeline')shape(slot,'bar',x+.8,bodyY+.3,w-1.6,Math.min(1.2,bodyH*.13),'rounded','#d9e8f5');
        text(slot,'notes','',x+.65,bodyY,w-1.3,bodyH,{fontSize:Math.min(14,h*5),verticalAlign:'top'});
      }
    }
    if(monthly&&!hasSchedule){
      const slot={slotId:'month-events'};
      text(slot,'label','이달의 일정',3,84,94,3,{fontSize:14,fontWeight:650});
      schedule(slot,'schedule',3,88,94,8);
    }
    return {id:layout.id,title:layout.title,objects,match:{status:'review',note:'복합 구성 · 기존 개별 편집 개체 유지 (공통 스타일 매칭 미완료)'}};
  }

  const BASIC_PRESETS={
 "photo":{label:"사진 중심형",boxes:[["image",5,7,90,86]]},
 "photo-mini":{label:"사진 + 미니 월력",boxes:[["image",5,7,90,59],["previous-mini-calendar",5,69,28,25],["current-calendar",36,69,28,25],["next-mini-calendar",67,69,28,25]]},
 "photo-memo":{label:"월력 + 이미지 + 메모 + 일정",boxes:[["image",5,7,50,49],["current-calendar",58,7,37,40],["academic-schedule",58,49,37,44],["memo",5,58,50,35]]},
 "collage":{label:"사진 콜라주 + 띠력",boxes:[["image",5,7,56,65],["image-2",64,7,31,31],["image-3",64,41,31,31],["month-date-strip",6,81,88,13]]},
 "strip":{label:"사진 + 월력 띠력",boxes:[["image",5,7,90,70],["month-date-strip",6,81,88,13]]},
 "planner":{label:"플래너형 · 목표 / 주간 계획 / 할 일",boxes:[["planner-monthly-goal",5,7,35,39],["planner-checklist",5,49,35,44],["planner-weekly",43,7,52,86]]}
};
  function createBasic(project,page,id,makeElement) {
    const preset=BASIC_PRESETS[id];
    if(page.role!=="monthly-back"||!preset)throw new RangeError("이 면에 적용할 수 없는 기본 구성입니다.");
    const current=project.book.elementsByPage[page.id]||[],master=project.template.masterElements?.[page.masterId]||[];
    const visible=root.ACDLSharedScreenComposition.visibleElements(page,master,current);
    const photos=visible.filter(item=>item.type==="image-frame"&&item.image&&!backgroundRoles.has(item.role)).sort((a,b)=>Number(b._scope==="page")-Number(a._scope==="page"));
    const layoutId="editor-basic-"+id,monthIndex=project.book.pageInstances.filter(p=>p.role==="monthly-back").findIndex(p=>p.id===page.id);
    let photoIndex=0;
    const objects=preset.boxes.map(([component,x,y,width,height],index)=>{
      const object=makeElement({component,x,y,width,height},index,Math.max(0,monthIndex),"sample-replaceable");
      if(!object?.type)throw new Error("기본 구성 개체를 만들 수 없습니다.");
      object.id=page.id+".basic."+id+"."+component;
      object.monthlyObjectKey="basic:"+layoutId+":"+component;
      if(object.type==="image-frame"){
        const photo=photos[photoIndex++];
        if(photo?.image)object.image={...object.image,...photo.image};
        if(photo?.printSource)object.printSource=photo.printSource;
      }
      return object;
    });
    return {id:layoutId,title:preset.label,objects,basic:true,components:preset.boxes.map(box=>box[0])};
  }

  function commitPlan(project,page,plan) {
    const current=project.book.elementsByPage[page.id]||[];
    project.book.elementsByPage[page.id]=[...current.filter(object=>backgroundRoles.has(object.role)),...plan.objects];
    if(plan.basic){
      delete page.schedulerLayout;delete page.schedulerMatch;
      page.aiMonthBackComposition={schemaVersion:"ai-month-back-composition.v1",mode:"generated-layout",layoutId:plan.id,mediaMode:"sample-replaceable",variationMode:"fixed",representativeMonth:page.calendarMonth,components:plan.components,editable:true,designerFinalizationRequired:true,ignoreReferenceComposition:true,samplePhotoFallback:true,protectedCalendarClearArea:true};
    }else{
      if(page.role==="monthly-back")delete page.aiMonthBackComposition;
      page.schedulerLayout={id:plan.id,replaceMasterContent:true};
      page.schedulerMatch=plan.match;
    }
    return plan;
  }
  function apply(project,page,layoutId,resolvedPhotos) {
    return commitPlan(project,page,create(project,page,layoutId,resolvedPhotos));
  }
  // Construct every page before changing any page. An invalid style never leaves
  // half of the selected months changed.
  function applyBatch(project,pages,{basicId,layoutId,makeElement}) {
    const plans=pages.map(page=>({page,plan:basicId?createBasic(project,page,basicId,makeElement):create(project,page,layoutId)}));
    plans.forEach(({page,plan})=>commitPlan(project,page,plan));
    return plans.map(({page,plan})=>({pageId:page.id,plan}));
  }

  root.ACDLSchedulerTemplateLayouts=Object.freeze({roleFor,create,apply,applyBatch,createBasic,basicPresets:BASIC_PRESETS});
})(globalThis);
