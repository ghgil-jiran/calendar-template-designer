/* Turn Theme Creator scheduler compositions into native editable page objects. */
(function (root) {
  const backgroundRoles = new Set(['graphic-package-background','graphic-library-background',
    'background-decoration','ai-design-background']);
  const roles = {'cover-back':'inside-front','back-cover-front':'inside-back','monthly-back':'month-back',
    'front-insert':'inside-front','rear-insert':'inside-back'};
  function roleFor(page) {
    return roles[page?.role] ?? roles[page?.role?.replace(/-(front|back)$/, '')];
  }

  function create(project, page, layoutId) {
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
        x,y,width,height,zIndex:objects.length+1,...fields});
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
        if(monthly)add(slot,'calendar','mini-calendar',x,y,w,h,{showAdjacentMonths:false});
        else add(slot,'calendar','year-calendar',x,y,w,h,{
          baseYear:year,startMonth:slot.month,monthCount:1,columns:1,showWeekdayHeader:true,layoutType:'open-grid'
        });
        continue;
      }
      if(type==='schedule'&&monthly){schedule(slot,'schedule',x,y,w,h);continue;}
      if(type==='image'){add(slot,'photo','image-frame',x+.45,y+.45,w-.9,h-.9,{fit:'cover',image:{fit:'cover'}});continue;}
      if(type==='lane'){
        shape(slot,'cell',x,y,w,h,'rect','transparent');
        text(slot,'record',label,x+.2,y,w-.4,h,{fontSize:9});
        continue;
      }
      x+=.4;y+=.4;w-=.8;h-=.8;
      shape(slot,'card',x,y,w,h,'rounded','#f6f9fc');
      const titleHeight=Math.min(4,h*.27);
      if(type==='day-memo'&&!label)continue;
      text(slot,'label',label,x+.65,y+.2,w-1.3,titleHeight,{fontSize:Math.min(17,h*5),fontWeight:650});
      const bodyY=y+titleHeight+.35,bodyH=h-titleHeight-.7;
      if(type==='day-memo'){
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
    return {id:layout.id,title:layout.title,objects};
  }

  function apply(project,page,layoutId) {
    const plan=create(project,page,layoutId);
    const current=project.book.elementsByPage[page.id]??[];
    project.book.elementsByPage[page.id]=[
      ...current.filter(object=>backgroundRoles.has(object.role)),
      ...plan.objects
    ];
    page.schedulerLayout={id:plan.id};
    return plan;
  }

  root.ACDLSchedulerTemplateLayouts=Object.freeze({roleFor,create,apply});
})(globalThis);
