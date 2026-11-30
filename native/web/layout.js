"use strict";
/* Editing layers and coordinates come from the same renderer as PNG/PDF exports. */
(function(){
 const canvas=$('canvas'),figure=$('figure');
 const tools=document.createElement('div');tools.id='layout-tools';tools.className='layout-tools';tools.hidden=true;
 tools.innerHTML='<span id="layout-hint"></span><div class="layout-toggles"><label><input id="layout-summary-visible" type="checkbox"><span></span></label><label><input id="layout-legend-visible" type="checkbox"><span></span></label><label><input id="layout-logo-visible" type="checkbox"><span>Logo</span></label></div><span id="layout-zoom"></span><button id="layout-reset" class="text-button"></button><button id="layout-save" class="button compact"></button>';
 canvas.before(tools);const stage=document.createElement('div');stage.id='layout-stage';stage.className='layout-stage';stage.tabIndex=0;stage.hidden=true;canvas.append(stage);
 const drafts=new Map();
 let model=null,signature='',generation=0,drag=null,dirty=false,saving=false,pending=false,lastError='',legacyMode=false;
 const copyStyle=values=>Object.fromEntries(appearanceFields.map(([key])=>[key,values[key]??capabilities.default_settings[key]]));
 const label=key=>key==='annotation'?t('摘要','Summary'):key==='legend'?t('图例','Legend'):key==='logo'?'Logo':t('主图','Main chart');
 function texts(){
  $('layout-hint').textContent=legacyMode?t('旧报告：启用拖动会创建新排版结果，不重新分析','Older report: enable dragging without recomputing analysis'):saving?t('正在保存排版…','Saving layout…'):dirty?t('排版待保存 · 不重新分析','Layout unsaved · no re-analysis'):t('拖动摘要 / 图例；滚轮缩放主图','Drag summary / legend; wheel to zoom chart');
  $('layout-summary-visible').nextElementSibling.textContent=t('摘要','Summary');$('layout-legend-visible').nextElementSibling.textContent=t('图例','Legend');
  $('layout-reset').textContent=t('复位排版','Reset layout');$('layout-save').textContent=legacyMode?t('启用拖动排版','Enable layout editing'):t('保存排版','Save layout');$('layout-save').disabled=saving||(!dirty&&!legacyMode)||jobs.some(job=>job.status==='running');$('layout-reset').disabled=saving;
  stage.setAttribute('aria-label',t('可拖动排版画布；滚轮缩放，方向键平移主图','Editable chart; wheel to zoom, arrow keys to pan'));
 }
 function enabled(key){return key==='annotation'?model.style.show_annotations:key==='legend'?model.style.show_legend:$('download-logo').checked;}
 function size(){if(!model||stage.hidden)return;const width=canvas.clientWidth-24,height=canvas.clientHeight-24;const scale=Math.max(.01,Math.min(width/model.layout.width,height/model.layout.height));stage.style.width=model.layout.width*scale+'px';stage.style.height=model.layout.height*scale+'px';stage.style.left=(canvas.clientWidth-model.layout.width*scale)/2+'px';stage.style.top=(canvas.clientHeight-model.layout.height*scale)/2+'px';model.ratio=scale;paint();}
 function paint(){
  if(!model)return;const r=model.ratio||1,s=model.style;
  model.body.style.transformOrigin=(model.layout.width*r/2)+'px '+(model.layout.body_height*r/2)+'px';model.body.style.transform='translate('+s.graph_offset_x*r+'px,'+s.graph_offset_y*r+'px) scale('+s.graph_scale+')';
  for(const item of model.layers){const descriptor=item.descriptor,key=descriptor.key,factor=key==='logo'?model.layout.width/1320:1,dx=Number(s[key+'_offset_x']||0)*factor,dy=Number(s[key+'_offset_y']||0)*factor;item.image.style.left=(descriptor.x+dx)*r+'px';item.image.style.top=(descriptor.y+dy)*r+'px';item.image.style.width=descriptor.width*r+'px';item.image.style.height=descriptor.height*r+'px';item.image.hidden=!enabled(key);item.handle.hidden=!enabled(key);item.handle.style.left=(descriptor.x+dx)*r-5+'px';item.handle.style.top=(descriptor.y+dy)*r-5+'px';item.handle.style.width=Math.max(32,descriptor.width*r+10)+'px';item.handle.style.height=Math.max(30,descriptor.height*r+10)+'px';item.handle.dataset.label=label(key)+t(' · 拖动',' · drag');item.handle.setAttribute('aria-label',t('拖动','Move ')+label(key));}
  $('layout-summary-visible').checked=!!s.show_annotations;$('layout-legend-visible').checked=!!s.show_legend;$('layout-logo-visible').checked=$('download-logo').checked;
  $('layout-zoom').textContent=Math.round(s.graph_scale*100)+'%';zoom=s.graph_scale;$('zoom-fit').textContent=t('适应画布','Fit to view');figure.hidden=true;canvas.classList.remove('zoomed');stage.classList.toggle('saving',saving||jobs.some(job=>job.status==='running'));if(dirty)drafts.set(signature,{...model.style});texts();
  if(dirty&&!saving)$('view-readiness').textContent=t('排版待保存','Layout unsaved');
 }
 function update(job,chart){
  if(!job||job.status!=='complete'||!chart||dataMode){stage.hidden=true;tools.hidden=true;return;}
  const next=job.id+'|'+chart.key+'|'+chart.layout_file;
  function legacy(){legacyMode=true;tools.hidden=false;stage.hidden=true;for(const id of ['layout-summary-visible','layout-legend-visible','layout-logo-visible'])$(id).disabled=true;$('layout-reset').disabled=true;$('layout-zoom').textContent='';texts();}
  if(next===signature){if(model){stage.hidden=false;tools.hidden=false;size();}else if(legacyMode)legacy();return;}
  signature=next;const current=++generation;model=null;dirty=false;legacyMode=false;stage.hidden=true;tools.hidden=true;
  if(!chart.layout_file){legacy();return;}
  fetch(reportBase(job)+chart.layout_file).then(response=>response.ok?response.json():null).then(layout=>{
   if(current!==generation)return;if(!layout||layout.schema_version!==1){legacy();return;}
   legacyMode=false;stage.replaceChildren();const base=reportBase(job)+chart.layout_file.replace(/[^/]+$/,'');const body=document.createElement('img');body.className='layout-body';body.src=base+layout.body_file;body.alt='';body.draggable=false;stage.append(body);
   model={job,chart,layout,base,body,layers:[],style:copyStyle({...capabilities.default_settings,...job.manifest.parameters}),ratio:1};
   if(drafts.has(signature)){Object.assign(model.style,drafts.get(signature));dirty=true;}
   for(const descriptor of layout.layers.filter(item=>!item.empty)){
    const image=document.createElement('img');image.src=base+descriptor.file;image.className='layout-image';image.alt='';image.draggable=false;stage.append(image);
    const handle=document.createElement('button');handle.type='button';handle.className='layout-handle';handle.dataset.part=descriptor.key;handle.addEventListener('pointerdown',event=>begin(event,descriptor.key));handle.addEventListener('keydown',event=>keys(event,descriptor.key));stage.append(handle);model.layers.push({descriptor,image,handle});
   }
   $('layout-logo-visible').disabled=false;$('layout-summary-visible').disabled=!model.layers.some(item=>item.descriptor.key==='annotation');$('layout-legend-visible').disabled=!model.layers.some(item=>item.descriptor.key==='legend');
   stage.hidden=false;tools.hidden=false;size();
  }).catch(error=>{lastError=error.message;});
 }
 function change(patch){if(!model||saving)return;for(const[key,value]of Object.entries(patch))model.style[key]=key.includes('_offset_')?Math.max(-4000,Math.min(4000,Number(value))):value;dirty=true;paint();}
 function remember(){if(!model)return Promise.resolve();const patch={...model.style};return rememberSettings(()=>({...settings,...patch})).catch(error=>notice(error.message));}
 function begin(event,key='graph'){
  if(!model||saving||jobs.some(job=>job.status==='running')||event.button!==0)return;event.preventDefault();event.stopPropagation();stage.focus({preventScroll:true});stage.setPointerCapture(event.pointerId);const x=Number(model.style[key+'_offset_x']||0),y=Number(model.style[key+'_offset_y']||0);drag={id:event.pointerId,key,x,y,clientX:event.clientX,clientY:event.clientY};stage.classList.add('dragging');
 }
 function move(event){if(!drag||event.pointerId!==drag.id)return;const factor=drag.key==='logo'?model.layout.width/1320:1,dx=(event.clientX-drag.clientX)/model.ratio/factor,dy=(event.clientY-drag.clientY)/model.ratio/factor;let x=drag.x+dx,y=drag.y+dy;
  if(drag.key!=='graph'){const item=model.layers.find(item=>item.descriptor.key===drag.key).descriptor;x=Math.max(-item.x/factor,Math.min((model.layout.width-item.x-item.width)/factor,x));y=Math.max(-item.y/factor,Math.min((model.layout.height-item.y-item.height)/factor,y));}
  change({[drag.key+'_offset_x']:Math.max(-4000,Math.min(4000,Math.round(x*10)/10)),[drag.key+'_offset_y']:Math.max(-4000,Math.min(4000,Math.round(y*10)/10))});
 }
 function finish(event){if(!drag||event.pointerId!==drag.id)return;drag=null;stage.classList.remove('dragging');if(stage.hasPointerCapture(event.pointerId))stage.releasePointerCapture(event.pointerId);remember();}
 function keys(event,key='graph'){if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)||!model)return;event.preventDefault();event.stopPropagation();const step=event.shiftKey?20:2;change({[key+'_offset_x']:Number(model.style[key+'_offset_x']||0)+(event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0),[key+'_offset_y']:Number(model.style[key+'_offset_y']||0)+(event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0)});remember();}
 stage.addEventListener('pointerdown',event=>begin(event));stage.addEventListener('pointermove',move);stage.addEventListener('pointerup',finish);stage.addEventListener('pointercancel',finish);stage.addEventListener('keydown',event=>keys(event));
 stage.addEventListener('wheel',event=>{if(!model||saving)return;event.preventDefault();const old=model.style.graph_scale,next=Math.max(.2,Math.min(5,Math.round(old*Math.exp(-event.deltaY*.0015)*100)/100));const box=stage.getBoundingClientRect(),x=(event.clientX-box.left)/model.ratio-model.layout.width/2,y=(event.clientY-box.top)/model.ratio-model.layout.body_height/2,factor=next/old;change({graph_scale:next,graph_offset_x:x-(x-model.style.graph_offset_x)*factor,graph_offset_y:y-(y-model.style.graph_offset_y)*factor});clearTimeout(pending);pending=setTimeout(remember,250);},{passive:false});
 new ResizeObserver(size).observe(canvas);
 $('layout-summary-visible').onchange=()=>{change({show_annotations:$('layout-summary-visible').checked});remember();};$('layout-legend-visible').onchange=()=>{change({show_legend:$('layout-legend-visible').checked});remember();};$('layout-logo-visible').onchange=()=>{$('download-logo').checked=$('layout-logo-visible').checked;dirty=true;paint();rememberMetadata({download_logo:$('download-logo').checked}).catch(()=>{});};
 $('layout-reset').onclick=()=>{change({annotation_offset_x:0,annotation_offset_y:0,legend_offset_x:0,legend_offset_y:0,logo_offset_x:0,logo_offset_y:0,graph_offset_x:0,graph_offset_y:0,graph_scale:1});remember();};
 async function saveSettings(fromSettings=false){
  const source=model?.job||viewJob(),chart=model?.chart||currentFigure(source);if(!source||!chart)return;
  const style=copyStyle(fromSettings?settings:model&&dirty?model.style:settings);if(model)Object.assign(model.style,style);saving=true;paint();
  try{const value=await api('layout',{id:source.id,chart:chart.key,style:{...style,logo:$('download-logo').checked}});drafts.delete(signature);selectedJob=value.id;if(!inputs.length)loadedReportId=value.id;dirty=false;signature='';await refresh();await rememberMetadata({inputs:[...inputs],view:selectedKey,download_logo:$('download-logo').checked});notice(t('排版已保存，未重新计算分析。','Layout saved without recomputing the analysis.'));}
  finally{saving=false;paint();}
 }
 $('layout-save').onclick=safely(()=>saveSettings());stage.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();if(dirty&&!saving)saveSettings().catch(error=>notice(error.message));}});
 $('download').addEventListener('click',async event=>{if(!model||!dirty)return;event.preventDefault();try{await saveSettings();const link=document.createElement('a');link.href=$('download').href;link.download=$('download').download;link.click();}catch(error){notice(error.message);}});
 window.YcsciteLayout={update,active:()=>!!model&&!stage.hidden,setZoom:value=>{change({graph_scale:Math.max(.2,Math.min(5,value))});remember();},fit:()=>{change({graph_scale:1,graph_offset_x:0,graph_offset_y:0});remember();},saveSettings,diagnostics:()=>({active:!!model,dirty,saving,error:lastError,style:model?.style,layout:model?.layout})};
 if(capabilities)render();
})();
