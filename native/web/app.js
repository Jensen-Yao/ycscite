"use strict";
const $=id=>document.getElementById(id);
const token=document.querySelector('meta[name="ycscite-session"]').content;
function localRead(key){try{return localStorage.getItem(key);}catch{return null;}}
function localWrite(key,value){try{localStorage.setItem(key,value);}catch{}}
let language=localRead('ycscite-language')||'zh';
let settings={},settingsDraft=null,appearanceDraft=null,capabilities=null,chartRegistry=[],inputs=[],jobs=[],selectedJob=null;
let selectedKey='keywords',dataMode=false,zoom=1,showLogs=false,exportKey='png',imageKey='',dataKey='',tableRows=[],tableFileOverride=null;
let submitting=false,loadedReportId=null,lastRequest=null,inspectedNode=null;
let lastRememberedReportId=null;
let workspaceReady=false,workspacePending=0,workspaceSaveStatus='idle',workspaceChain=Promise.resolve(),metadataTimer=null,metadataPatch={},reloadScheduled=false;
let inspectStatus='idle';
let noticeTimer,inspectTimer,nodeKey='',nodeRows=[],analysisDirty=false,batchMode=false,previewInfo=null;
const DEFAULT_NINE_CHARTS=Object.freeze(['publications','keywords','clusters','timezone','timeline','landscape','bursts','authors','institutions']);
const names={publications:['发文趋势','Publications'],keywords:['关键词共现','Co-occurrence'],clusters:['聚类视图','Clusters'],timezone:['时区视图','Time zone'],timeline:['时间线','Timeline'],landscape:['聚类演化','Landscape'],bursts:['突现词','Bursts'],authors:['作者合作','Authors'],institutions:['机构合作','Institutions']};
const viewDescriptions={
 publications:['按年度统计纳入文献数量。','Annual counts of included publications.'],
 keywords:['查看关键词频次、共现关系和中心性。','Keyword frequency, co-occurrence links and betweenness.'],
 clusters:['根据网络结构识别主题簇，按规模编号。','Structural communities, ranked by size.'],
 timezone:['横向位置表示关键词的首次出现年份。','Horizontal positions encode the first appearance year.'],
 timeline:['将同一组聚类沿年份排列，展示主题的时间联系。','The same clusters arranged along the year axis.'],
 landscape:['各行按自身峰值归一化；绝对频次见数据表。','Each row is normalized to its own peak; raw counts are in the data table.'],
 bursts:['检测阶段性频次上升，显示强度与起止年。','Detected increases in occurrence rate, with strength and intervals.'],
 authors:['根据文献共同署名构建作者合作网络。','Co-authorship links derived from shared publications.'],
 institutions:['根据文献机构字段构建合作网络。','Collaboration links derived from institutional addresses.'],
 heatmap:['聚类 × 年份，颜色表示年度词项频次。','Clusters × years; color encodes annual term occurrences.'],
 circular:['按聚类分组排列节点，便于观察组内与组间连接。','Nodes grouped by cluster to inspect internal and cross-cluster links.'],
 network:['当前网络类型的节点与连接总览。','Overview of the selected network type.'],
 thematic:['横轴为簇外连接强度，纵轴为簇内密度；气泡表示规模。','External link strength versus internal density; bubble size encodes cluster size.'],
 tsne:['实验性结构嵌入，距离不代表语义相似度。','Experimental graph embedding; distance does not imply semantic similarity.'],
 umap:['实验性简化结构嵌入，不是完整文本 UMAP。','Experimental simplified graph embedding, not full text UMAP.'],
 circle_pack:['按簇展示节点规模的探索视图。','Exploratory display of cluster and node sizes.'],
 contour:['按年度和聚类平滑活动量，仅用于探索。','Smoothed annual cluster activity for exploration.'],
 dual_map:['施引期刊与被引期刊之间的实际引文流。','Observed citation flows between citing and cited journals.']
};
const readingHints={keywords:['节点表示关键词，大小反映出现频次；连线表示在同一篇文献中出现。紫环表示较高中介中心性，年轮颜色对应年份。','Nodes are keywords, sized by occurrence frequency. Links indicate shared publications. Purple rings indicate high betweenness; ring colors encode years.'],authors:['节点代表作者，大小反映署名文献数；连线表示共同署名。作者同名、缩写差异会影响网络，需要先核对数据。','Nodes are authors sized by publication count; links indicate co-authorship. Homonyms and name variants affect the result.'],institutions:['节点来自原始机构字段，连线表示同一篇文献中的机构合作。不同写法会形成不同节点。','Nodes come from affiliation fields; links indicate affiliations on shared papers. Name variants can form separate nodes.'],bursts:['红色条段表示检测到的突现区间。强度反映频次上升程度，不能当作总发文量或影响力排名。','Red intervals show detected bursts. Strength measures an increase in occurrence rate, not total output or research impact.'],publications:['每年纳入的文献数；无年份记录与所选范围外的记录不计入。末年可能尚未完整，不应直接据此判断下降。','Annual included records; undated and out-of-range records are excluded. An incomplete final year can appear as a decline.'],heatmap:['横轴为年份，每行是一组聚类。全图共用线性色标，深色表示原始频次较高；可在数据表核查每个数值。','Columns are years and rows are clusters. One linear color scale applies to all cells; darker cells have more occurrences. Audit exact counts in the data table.'],dual_map:['左侧为施引期刊，右侧为参考文献中的被引期刊。只使用可解析的期刊引文，缺少字段时不补造关系。这不是基于 JCR 学科底图的原版双图叠加。','Left: citing journals. Right: journals parsed from cited references. Missing fields produce no invented links. This view does not use a JCR disciplinary basemap.']};
function t(zh,en){return language==='en'?en:zh;}
function notice(message){$('notice').textContent=message;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,6500);}
async function api(path,data){const r=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',headers:{'X-Ycscite-Token':token,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});const value=await r.json();if(r.status===403&&path==='state'&&!reloadScheduled){reloadScheduled=true;location.reload();}if(!r.ok||value.ok===false)throw new Error(value.error?.message||value.error||'Request failed');return value;}
function safely(fn){return async(...args)=>{try{await fn(...args);}catch(e){notice(e.message);}};}
function renderWorkspaceStatus(){const el=$('workspace-save-state');if(!el)return;el.textContent=workspacePending?t('正在保存工作区…','Saving workspace…'):workspaceSaveStatus==='error'?t('更改未保存','Changes not saved'):workspaceSaveStatus==='saved'?t('工作区已保存到本机','Workspace saved on this device'):t('自动保存到本机','Autosave on this device');el.classList.toggle('save-error',workspaceSaveStatus==='error'&&!workspacePending);}
function persistAction(action){workspacePending++;renderWorkspaceStatus();const next=workspaceChain.catch(()=>{}).then(action);const observed=next.then(value=>{workspacePending--;workspaceSaveStatus='saved';renderWorkspaceStatus();return value;},error=>{workspacePending--;workspaceSaveStatus='error';renderWorkspaceStatus();notice(t('更改未保存：','Changes were not saved: ')+error.message);throw error;});workspaceChain=observed.catch(()=>{});return observed;}
function rememberSettings(candidate){return persistAction(async()=>{const proposed=typeof candidate==='function'?candidate():candidate;const value=await api('validate-settings',{settings:{...proposed,language},remember:true});settings={...value.result,language};return settings;});}
function flushMetadata(){clearTimeout(metadataTimer);metadataTimer=null;if(!workspaceReady||!Object.keys(metadataPatch).length)return Promise.resolve();const patch=metadataPatch;metadataPatch={};return persistAction(()=>api('workspace',patch));}
function rememberMetadata(patch,delay=false){if(!workspaceReady)return Promise.resolve();Object.assign(metadataPatch,structuredClone(patch));clearTimeout(metadataTimer);if(delay){metadataTimer=setTimeout(()=>flushMetadata().catch(()=>{}),180);return Promise.resolve();}return flushMetadata();}
function rememberView(){rememberMetadata({view:selectedKey,export_format:exportKey,data_mode:dataMode}).catch(()=>{});}
function current(){return jobs.find(job=>job.id===selectedJob);}
function sameDataset(job){if(!job||JSON.stringify(job.inputs||[])!==JSON.stringify(inputs))return false;if(inputs.length>0||loadedReportId===job.id)return true;const loaded=jobs.find(item=>item.id===loadedReportId);return !!job.manifest?.source_fingerprint&&job.manifest.source_fingerprint===loaded?.manifest?.source_fingerprint;}
function parametersForView(key=selectedKey,base=settings){return {...base,network:key==='authors'?'author':key==='institutions'?'institution':names[key]?'keyword':base.network};}
function parameterSignature(base,key=selectedKey){const value=parametersForView(key,base);return JSON.stringify(Object.keys(value).sort().filter(k=>!['charts','exports','analysis_modules','logo',...appearanceFields.map(field=>field[0])].includes(k)).map(k=>[k,value[k]]));}
function sourceState(job){if(!sameDataset(job)||!inputs.length)return 'detached';if(inspectStatus==='pending')return 'checking';if(inspectStatus==='error')return 'unavailable';if(!previewInfo?.source_fingerprint||!job?.manifest?.source_fingerprint)return 'unknown';return previewInfo.source_fingerprint===job.manifest.source_fingerprint?'current':'changed';}
function sourceChanged(job){return sourceState(job)==='changed';}
function sourceVerified(job){return ['current','detached'].includes(sourceState(job));}
function sourceNotice(job){const messages={checking:['正在核对源数据 · 暂显历史结果','Checking source data · historical result'],unavailable:['原数据无法读取 · 显示历史结果','Source unavailable · historical result'],unknown:['历史结果 · 未记录源数据版本','Historical result · source version not recorded'],changed:['待更新 · 源数据已修改','Update needed · source data changed']};const value=messages[sourceState(job)];return value?t(...value):'';}

function matchingParameters(job,key=selectedKey){return !!job?.manifest&&parameterSignature({...capabilities.default_settings,...job.manifest.parameters},key)===parameterSignature(settings,key);}
function viewJob(key=selectedKey){const anchor=current();const candidates=jobs.filter(j=>j.status==='complete'&&sameDataset(j)&&j.manifest?.figures.some(f=>f.key===key));return candidates.find(j=>matchingParameters(j,key)&&sourceVerified(j))||(candidates.includes(anchor)?anchor:candidates[0])||anchor;}
function reportBase(job){return '/report/'+encodeURIComponent(job.id)+'/';}
function editableProject(job=viewJob()){const kind=selectedKey==='authors'?'authors':selectedKey==='institutions'?'institutions':names[selectedKey]?'keywords':job?.manifest?.project_files?.some(p=>p.kind==='focus')?'focus':'keywords';return job?.manifest?.project_files?.find(p=>p.kind===kind);}
function currentFigure(job=current()){if(!job||!sameDataset(job))return null;const meta=chartRegistry.find(c=>c.key===selectedKey);return job.manifest?.figures.find(f=>f.key===selectedKey||f.file===meta?.file)||null;}
function figureTitle(key=selectedKey){const meta=chartRegistry.find(c=>c.key===key);return language==='en'?(meta?.title_en||key):(meta?.title_zh||key);}
function setInputs(paths,syncText=true){inputs=paths;inspectedNode=null;loadedReportId=null;if(syncText)$('paths').value=paths.join('\n');$('import-preview').hidden=true;$('node-detail').hidden=true;$('input-list').replaceChildren(...paths.map(path=>{const row=document.createElement('div');row.className='input-item';row.textContent=path.split(/[\\/]/).filter(Boolean).pop();row.title=path;return row;}));analysisDirty=true;previewInfo=null;inspectStatus=paths.length?'pending':'idle';clearTimeout(inspectTimer);if(paths.length)inspectTimer=setTimeout(()=>inspectInputs().catch(e=>notice(e.message)),350);render();rememberMetadata({inputs:[...inputs]},!syncText).catch(()=>{});}
function updateButtons(){const running=submitting||jobs.some(job=>job.status==='running');$('generate').disabled=!inputs.length||running;$('cancel').hidden=!running;$('canvas-run').disabled=$('generate').disabled;$('generate-nine').disabled=$('generate').disabled;const viewed=viewJob(),usable=viewed?.status==='complete'&&sameDataset(viewed)&&!!currentFigure(viewed);$('open-folder').disabled=!usable;$('report-overview').disabled=!usable;$('batch-export').disabled=running||!inputs.length;$('open-appearance').disabled=running;}
async function refresh(){const state=await api('state');jobs=state.jobs;$('version').textContent=state.version;if(selectedJob&&!jobs.some(j=>j.id===selectedJob))selectedJob=null;const signature=language+jobs.map(j=>j.id+j.status).join('|');if($('history').dataset.signature!==signature){$('history').dataset.signature=signature;$('history').replaceChildren(new Option(t('选择历史结果…','Choose a previous result…'),''),...jobs.map(job=>new Option((job.manifest?.project||job.inputs?.[0]?.split(/[\\/]/).pop()||t('分析结果','Analysis'))+' · '+(job.status==='complete'?job.manifest.records+' '+t('篇','records'):job.error?t('分析失败','Failed'):job.status==='cancelled'?t('已停止','Stopped'):t('处理中','Processing')),job.id)));}render();}
function selectView(key){selectedKey=key;inspectedNode=null;$('node-detail').hidden=true;renderQuickSettings();tableFileOverride=null;exportKey='png';imageKey='';dataKey='';nodeKey='';dataMode=false;render();rememberView();}
function rebuildNavigation(){const nav=$('figure-list'),signature=language+'|'+chartRegistry.length;if(nav.dataset.signature!==signature){nav.dataset.signature=signature;nav.replaceChildren();for(const chart of chartRegistry.filter(c=>names[c.key])){const button=document.createElement('button');button.className='figure-item';button.dataset.key=chart.key;button.textContent=names[chart.key][language==='en'?1:0];button.onclick=()=>selectView(chart.key);nav.append(button);}const more=document.createElement('select');more.className='extra-view';more.id='extra-view';more.setAttribute('aria-label',t('扩展视图','Additional views'));more.add(new Option(t('更多视图…','More views…'),''));for(const chart of chartRegistry.filter(c=>!names[c.key]))more.add(new Option((language==='en'?chart.title_en:chart.title_zh)+(['tsne','umap','circle_pack','contour'].includes(chart.key)?t(' · 实验',' · experimental'):''),chart.key));more.onchange=()=>{if(more.value)selectView(more.value);};nav.append(more);}for(const button of nav.querySelectorAll('.figure-item')){button.classList.toggle('active',button.dataset.key===selectedKey);button.setAttribute('aria-current',button.dataset.key===selectedKey?'page':'false');const cached=viewJob(button.dataset.key);button.classList.toggle('ready',sameDataset(cached)&&cached?.status==='complete'&&sourceVerified(cached)&&!!cached.manifest?.figures.some(f=>f.key===button.dataset.key));}const extra=$('extra-view');if(extra)extra.value=names[selectedKey]?'':selectedKey;}
function render(){if(!capabilities)return;const anchor=current(),activeRun=jobs.find(j=>j.status==='running'),pending=!!activeRun&&lastRequest?.id===activeRun.id&&lastRequest.charts.includes(selectedKey),failed=sameDataset(anchor)&&!!anchor?.error&&lastRequest?.id===anchor.id&&lastRequest.charts.includes(selectedKey),job=viewJob(),figure=currentFigure(job),ready=job?.status==='complete'&&!!figure,stale=ready&&(!matchingParameters(job)||!sourceVerified(job)),manifest=job?.manifest,description=viewDescriptions[selectedKey]||['',''];const activeReport=ready?job.id:null;$('history').value=activeReport||(sameDataset(anchor)?selectedJob||'':'');if(workspaceReady&&lastRememberedReportId!==activeReport){lastRememberedReportId=activeReport;rememberMetadata({report_id:activeReport}).catch(()=>{});}rebuildNavigation();$('figure-title').textContent=figureTitle();$('figure-description').textContent=description[language==='en'?1:0];$('view-help').textContent=(readingHints[selectedKey]||description)[language==='en'?1:0];$('figure-number').textContent=String(chartRegistry.findIndex(c=>c.key===selectedKey)+1).padStart(2,'0');$('generate-label').textContent=ready?t('更新当前视图','Update current view'):t('运行分析','Run analysis');$('view-readiness').textContent=failed?t('本次分析失败 · 查看日志','Run failed · see log'):pending?t(ready?'正在更新 · 暂显上次结果':'正在分析',ready?'Updating · previous result shown':'Analyzing'):ready?(sourceNotice(job)|| (stale?t('待更新 · 参数已修改','Update needed · settings changed'):t('已完成','Ready'))):t('待分析','Not analyzed');$('view-readiness').classList.toggle('dirty',stale);$('settings-state').textContent=ready&&sourceNotice(job)?sourceNotice(job):stale?t('参数更改后运行，以更新结果','Run analysis to apply changed settings'):inputs.length&&!ready?t('选择视图并运行分析','Choose a view and run analysis'):t('本地分析 · 数据不上传','Local analysis · data stays on device');
 const running=jobs.find(j=>j.status==='running'),progress=running||(sameDataset(anchor)?anchor:null)||(sameDataset(job)?job:null);$('progress-card').hidden=!running&&!showLogs;$('show-log').disabled=!progress;if(progress){const total=progress.total||progress.manifest?.figures.length||1;$('progress-title').textContent=running?t('正在分析','Analyzing'):t('运行记录','Run log');$('progress-count').textContent=progress.completed+' / '+total;$('progress-bar').style.width=(100*progress.completed/Math.max(1,total))+'%';$('progress-detail').textContent=progress.error||progress.logs?.at(-1)||'';$('logs').textContent=(progress.logs||[]).join('\n');}
 const applicable=ready&&manifest&&sameDataset(job);$('records').textContent=(applicable?manifest.records:previewInfo?.records)?.toLocaleString()||'—';$('years').textContent=applicable?manifest.from_year+'–'+manifest.to_year:previewInfo?.from_year?previewInfo.from_year+'–'+previewInfo.to_year:'—';const kind=selectedKey==='authors'?'authors':selectedKey==='institutions'?'institutions':!names[selectedKey]?'focus':'keywords';const network=applicable?(manifest.networks.find(n=>n.kind===kind)||(kind==='focus'&&manifest.parameters.network==='keyword'?manifest.networks.find(n=>n.kind==='keywords'):null)):null;$('keywords').textContent=network?network.nodes+' / '+network.edges:'—';const target=parametersForView(selectedKey,applicable?{...capabilities.default_settings,...manifest.parameters}:settings).network;const targetNames={keyword:['关键词','Keywords'],term:['术语','Terms'],author:['作者','Authors'],institution:['机构','Institutions'],cocitation:['文献共被引','Co-citation'],coupling:['文献耦合','Coupling'],aca:['作者共被引','Author co-citation'],jca:['期刊共被引','Journal co-citation'],country:['国家 / 地区','Countries'],category:['学科','Categories']};$('chart-count').textContent=targetNames[target]?.[language==='en'?1:0]||target;$('project-description').textContent=applicable?(manifest.project||'')+' · '+manifest.records+' '+t('篇文献','records'):t('尚未生成此数据的分析结果','No analysis for the selected data');$('status').textContent=running?t('分析进行中','Analysis running'):(sameDataset(anchor)&&anchor?.error)||t('就绪','Ready');$('quality-values').replaceChildren();for(const [label,value]of [[t('模块度 Q','Modularity Q'),network?.modularity?.toFixed(4)],[t('加权轮廓系数 S','Weighted silhouette S'),network?.silhouette?.toFixed(4)],[t('网络密度','Density'),network&&network.nodes>1?(2*network.edges/(network.nodes*(network.nodes-1))).toFixed(4):network?'0.0000':null],[t('无年份文献','Undated records'),applicable?manifest.undated_records:previewInfo?.undated_records]]){const row=document.createElement('div');row.className='metric-row';const name=document.createElement('span');name.textContent=label;const val=document.createElement('strong');val.textContent=value??'—';row.append(name,val);$('quality-values').append(row);}
 $('empty-state').hidden=ready;$('figure').hidden=!ready;$('empty-message').textContent=inputs.length?t('此视图尚未分析。确认左侧参数后运行。','This view has not been analyzed. Review settings and run.'):t('导入文献，然后选择要制作的图谱。','Import literature, then choose the view you need.');
 const project=ready?editableProject(job):null;const downloads=[{format:'png',...figure},...(manifest?.artifacts||[]),...(project?[{format:'project',file:project.file}]:[])];const signature=language+'|'+(job?.id||'')+'|'+downloads.map(a=>a.format).join(',');if($('export-format').dataset.signature!==signature){$('export-format').replaceChildren(...downloads.map(a=>new Option(a.format==='png'?'PNG':a.format==='pdf'?t('PDF · 本次结果','PDF · result set'):a.format==='svg'?t('SVG · 网络总览','SVG · network overview'):a.format==='project'?t('可编辑项目','Editable project'):a.format.toUpperCase(),a.format)));$('export-format').dataset.signature=signature;}if(!downloads.some(a=>a.format===exportKey))exportKey='png';$('export-format').value=exportKey;$('export-format').style.width=exportKey==='png'?'65px':language==='en'?'174px':'146px';$('export-format').title=$('export-format').selectedOptions[0]?.textContent||exportKey;const artifact=downloads.find(a=>a.format===exportKey);$('download-logo').disabled=!artifact?.no_logo_file;const chartFile=figure?($('download-logo').checked?figure.with_logo_file:figure.no_logo_file)||figure.file:'';const key=ready?job.id+'/'+chartFile:'';if(imageKey!==key){imageKey=key;zoom=1;applyZoom(true);if(ready)$('figure').src=reportBase(job)+chartFile;else $('figure').removeAttribute('src');}$('figure').alt=figureTitle();$('download').classList.toggle('disabled',!ready);$('download').textContent=exportKey==='project'?t('下载项目','Save project'):t('导出 ','Export ')+exportKey.toUpperCase();if(ready){const target=($('download-logo').checked?artifact.with_logo_file:artifact.no_logo_file)||artifact.file;$('download').href=reportBase(job)+target;$('download').download=artifact.file.split('/').at(-1);}else{$('download').removeAttribute('href');$('download').removeAttribute('download');}
 $('canvas').hidden=dataMode;$('data-panel').hidden=!dataMode;$('view-image').classList.toggle('active',!dataMode);$('view-data').classList.toggle('active',dataMode);
 const files=applicable?(manifest.data_files||[]):[];const defaultTable=selectedKey==='publications'?'publications.tsv':selectedKey==='bursts'?'bursts.tsv':selectedKey==='landscape'?'landscape.tsv':selectedKey==='clusters'?'display-clusters.tsv':selectedKey==='heatmap'?'cluster-activity.tsv':selectedKey==='thematic'?'thematic-metrics.tsv':selectedKey==='dual_map'?'journal-flows.tsv':selectedKey==='contour'?'cluster-activity.tsv':kind==='authors'?'authors-nodes.tsv':kind==='institutions'?'institutions-nodes.tsv':kind==='focus'&&files.includes('focus-nodes.tsv')?'focus-nodes.tsv':'keywords-nodes.tsv';const table=files.includes(tableFileOverride)?tableFileOverride:files.includes(defaultTable)?defaultTable:files[0];if($('table-file').dataset.signature!==language+'|'+(job?.id||'')+'|'+files.join('|')){$('table-file').replaceChildren(...files.map(file=>new Option(tableTitle(file),file)));$('table-file').dataset.signature=language+'|'+(job?.id||'')+'|'+files.join('|');}$('table-file').value=table||'';const nextKey=applicable&&table?job.id+'/'+table:'';if(dataMode&&dataKey!==nextKey){dataKey=nextKey;if(nextKey)loadTable(job,table,nextKey).catch(e=>notice(e.message));else{tableRows=[];renderTable();}}
 const nodeFile=files.includes(kind+'-nodes.tsv')?kind+'-nodes.tsv':kind==='focus'&&files.includes('focus-nodes.tsv')?'focus-nodes.tsv':'keywords-nodes.tsv';const nextNodes=applicable&&files.includes(nodeFile)?job.id+'/'+nodeFile:'';if(nodeKey!==nextNodes){nodeKey=nextNodes;if(nextNodes)loadNodes(job,nodeFile,nextNodes).catch(()=>{nodeRows=[];renderNodes();});else{nodeRows=[];renderNodes();}}
 $('quality-panel').hidden=!ready||['publications','bursts','dual_map'].includes(selectedKey);$('node-list').closest('.detail-section').hidden=!ready||['publications','bursts','dual_map'].includes(selectedKey);updateButtons();renderWorkspaceStatus();translateUI();window.YcsciteLayout?.update(job,figure);}
function applyZoom(previewOnly=false){if(!previewOnly&&window.YcsciteLayout?.active()){window.YcsciteLayout.setZoom(zoom);return;}$('canvas').classList.toggle('zoomed',zoom!==1);$('figure').style.width=zoom===1?'':zoom*100+'%';$('zoom-fit').textContent=zoom===1?t('适应画布','Fit to view'):Math.round(zoom*100)+'%';}
async function loadTable(job,file,key){const r=await fetch(reportBase(job)+'data/'+file);if(!r.ok)throw new Error(t('无法读取数据表','Cannot read data table'));const text=await r.text();if(dataKey!==key)return;tableRows=text.trimEnd().split(/\r?\n/).map(line=>line.split('\t'));$('download-table').href=reportBase(job)+'data/'+file;$('download-table').download=file;$('table-search').value='';renderTable();}
const columnNames={id:['节点标识','Node ID'],label:['名称','Label'],kind:['类型','Type'],freq:['频次','Frequency'],centrality:['中介中心性','Betweenness'],burstness:['突现强度','Burst strength'],sigma:['Sigma','Sigma'],cluster:['原始聚类编号','Raw cluster ID'],first_year:['首次出现年份','First year'],bursts:['突现区间','Burst intervals'],source:['起点','Source'],target:['终点','Target'],weight:['连接强度','Link weight'],year:['年份','Year'],count:['数量','Count'],size:['节点数','Nodes'],display_cluster:['图中聚类编号','Display cluster'],raw_cluster:['原始聚类编号','Raw cluster ID'],cluster_id:['原始聚类编号','Raw cluster ID'],display_id:['图中聚类编号','Display cluster'],occurrences:['词项频次','Term occurrences'],external_strength:['簇外连接总强度','External strength'],internal_density:['簇内密度','Internal density'],citing_journal:['施引期刊','Citing journal'],cited_journal:['被引期刊','Cited journal'],citations:['引文数','Citations'],silhouette:['轮廓系数','Silhouette'],mean_year:['平均年份','Mean year'],strength:['强度','Strength'],begin:['开始年份','Start year'],end:['结束年份','End year']};
const tableNames={'publications.tsv':['年度发文量','Annual publications'],'keywords-nodes.tsv':['关键词节点','Keyword nodes'],'keywords-edges.tsv':['关键词连接','Keyword links'],'keywords-years.tsv':['关键词逐年频次','Annual keyword counts'],'authors-nodes.tsv':['作者节点','Author nodes'],'authors-edges.tsv':['作者合作关系','Co-authorship links'],'institutions-nodes.tsv':['机构节点','Institution nodes'],'institutions-edges.tsv':['机构合作关系','Institution links'],'display-clusters.tsv':['图中聚类及名称','Displayed clusters'],'clusters.tsv':['聚类统计','Cluster statistics'],'bursts.tsv':['关键词突现','Keyword bursts'],'landscape.tsv':['聚类演化原始频次','Cluster evolution counts'],'cluster-activity.tsv':['聚类年度活动频次','Annual cluster activity'],'thematic-metrics.tsv':['主题战略图指标','Thematic metrics'],'journal-flows.tsv':['期刊引文流','Journal citation flows'],'focus-nodes.tsv':['当前网络节点','Focus network nodes'],'focus-edges.tsv':['当前网络连接','Focus network links'],'focus-years.tsv':['当前网络年度频次','Annual focus network counts'],'citation-report.tsv':['节点与引文指标','Node and citation metrics']};
function tableTitle(file){return (tableNames[file]?.[language==='en'?1:0]||file)+' · '+file;}
function renderTable(){const query=$('table-search').value.toLowerCase();const rows=tableRows.slice(1).filter(row=>!query||row.some(v=>v.toLowerCase().includes(query)));const table=document.createElement('table');if(tableRows.length){const tr=document.createElement('tr'),head=document.createElement('thead');for(const value of tableRows[0]){const th=document.createElement('th');th.textContent=columnNames[value]?.[language==='en'?1:0]||value;th.title=value;tr.append(th);}head.append(tr);table.append(head);const body=document.createElement('tbody');for(const row of rows.slice(0,300)){const tr=document.createElement('tr');for(const value of row){const td=document.createElement('td');td.textContent=value;td.title=value;tr.append(td);}body.append(tr);}table.append(body);}$('table-container').replaceChildren(table);$('table-note').textContent=t(`${rows.length} 行；最多预览 300 行，下载获得完整数据。`,`${rows.length} rows; up to 300 previewed. Download the full data.`);}
async function loadNodes(job,file,key){const r=await fetch(reportBase(job)+'data/'+file);if(!r.ok)return;const lines=(await r.text()).trimEnd().split(/\r?\n/).map(l=>l.split('\t'));if(nodeKey!==key)return;const headers=lines.shift();nodeRows=lines.map(values=>Object.fromEntries(headers.map((name,i)=>[name,values[i]||'']))).sort((a,b)=>Number(b.freq)-Number(a.freq));renderNodes();}
function renderNodes(){const query=$('node-search').value.toLowerCase();$('node-list').replaceChildren();for(const node of nodeRows.filter(n=>(n.label||n.id).toLowerCase().includes(query)).slice(0,40)){const button=document.createElement('button');button.className='node-row';button.classList.toggle('active',inspectedNode?.id===node.id);const name=document.createElement('span');name.textContent=node.label||node.id;name.title=name.textContent;const count=document.createElement('strong');count.textContent=node.freq;button.append(name,count);button.onclick=()=>inspectNode(node);$('node-list').append(button);}if(!nodeRows.length){const empty=document.createElement('p');empty.className='muted small';empty.textContent=t('分析后显示节点。','Nodes appear after analysis.');$('node-list').append(empty);}}
function inspectNode(node){inspectedNode=node;$('node-detail').hidden=false;$('node-detail').replaceChildren();const heading=document.createElement('h3');heading.textContent=node.label||node.id;$('node-detail').append(heading);for(const[label,value]of [[t('频次','Frequency'),node.freq],[t('中介中心性','Betweenness'),node.centrality],[t('图中聚类编号','Display cluster'),Number(node.cluster)>0?'#'+(Number(node.cluster)-1):t('未归类','Unassigned')],[t('首次出现','First appearance'),node.first_year]]){const row=document.createElement('div');row.className='metric-row';const name=document.createElement('span');name.textContent=label;const val=document.createElement('strong');val.textContent=value;row.append(name,val);$('node-detail').append(row);}}
async function startJob(charts=[selectedKey]){if(submitting||jobs.some(j=>j.status==='running'))return;if(!inputs.length){notice(t('请先导入文献。','Import literature first.'));return;}submitting=true;updateButtons();try{const validated=await api('validate-settings',{settings:{...(charts.length===1?parametersForView(charts[0]):settings),charts,language}});const value=await api('run',{inputs,output:$('output').value.trim(),settings:validated.result});selectedJob=value.id;rememberMetadata({inputs:[...inputs],view:selectedKey,output:$('output').value}).catch(()=>{});lastRequest={id:value.id,charts:[...charts]};analysisDirty=false;nodeKey='';$('node-detail').hidden=true;await refresh();}finally{submitting=false;updateButtons();}}
async function upload(files){if(!files.length)return;if([...files].reduce((n,f)=>n+f.size,0)>23*1024*1024)throw new Error(t('文件超过 23 MB，请选择本地目录。','Files exceed 23 MB; use a local folder.'));const payload=[];for(const file of files){const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));payload.push({name:file.name,data:btoa(binary)});}const value=await api('upload',{files:payload});setInputs(value.inputs);}
function renderQuickSettings(){const host=$('quick-settings');host.replaceChildren();const fields=[['network','网络类型','Network type','select',['keyword','term','author','institution','cocitation','coupling','aca','jca','country','category']],['from_year','开始年份','Start year','number'],['to_year','结束年份','End year','number'],['slice_years','时间切片（年）','Years per slice','number'],['selection','节点选择','Node selection','select',['gindex','topn','topnpct']],['g_index_k','g-index 倍率 k','g-index factor k','number'],['per_slice','每片选取数（0 为全局）','Nodes per slice (0 = global)','number'],['top_n','全局最多节点（0 不限）','Global node limit (0 = all)','number'],['top_percent','每片保留百分比','Selected per slice (%)','number'],['pruning','剪枝','Pruning','select',['none','mst','pathfinder']],['clustering','聚类方法','Clustering','select',['modularity','spectral','em']],['label_scale','标签大小','Label size','number'],['node_scale','节点大小','Node size','number'],['link_opacity','连线不透明度','Link opacity','number']];const labels={keyword:['关键词','Keywords'],term:['题名 / 摘要术语','Title / abstract terms'],author:['作者','Authors'],institution:['机构','Institutions'],cocitation:['文献共被引','Document co-citation'],coupling:['文献耦合','Bibliographic coupling'],aca:['作者共被引','Author co-citation'],jca:['期刊共被引','Journal co-citation'],country:['国家 / 地区','Countries'],category:['学科','Categories'],none:['不剪枝','None'],mst:['最小生成树','MST'],pathfinder:['Pathfinder','Pathfinder'],gindex:['g-index','g-index'],topn:['Top N','Top N'],topnpct:['Top N%','Top N%'],modularity:['模块度优化','Modularity'],spectral:['谱聚类','Spectral'],em:['EM 聚类','EM']};
 for(const[key,zh,en,type,options]of fields){if(key==='g_index_k'&&settings.selection!=='gindex'||key==='per_slice'&&settings.selection!=='topn'||key==='top_percent'&&settings.selection!=='topnpct'||key==='top_n'&&settings.selection==='gindex')continue;const field=document.createElement('label');field.className='quick-field';field.textContent=t(zh,en);const input=document.createElement(type==='select'?'select':'input');input.dataset.key=key;input.id='quick-'+key;const help={g_index_k:['k 越大，通常保留越多节点；按当前切片计算。','Larger k usually retains more nodes, within the selected slices.'],pruning:['MST 保留骨架；Pathfinder 减少冗余连接。','MST retains a backbone; Pathfinder removes redundant links.'],slice_years:['每个时间片覆盖的年份数。','Number of years covered by each time slice.'],selection:['选点决定进入网络的节点；不只是显示过滤。','Selection determines which nodes enter the network.'],link_opacity:['0 完全透明，1 完全不透明。','0 is transparent; 1 is opaque.']};if(help[key])input.title=t(...help[key]);if(type==='select')for(const value of options)input.add(new Option(labels[value]?labels[value][language==='en'?1:0]:value,value));else{input.type='number';input.step=['node_scale','label_scale','link_opacity'].includes(key)?'.1':'1';}input.value=settings[key];if(['from_year','to_year'].includes(key)){input.placeholder=t('自动','Auto');if(!settings[key])input.value='';input.min='0';}if(key==='link_opacity'){input.min='0';input.max='1';}if(key==='network'&&names[selectedKey]){input.disabled=true;input.title=t('该视图使用固定的分析对象；更多视图可选择网络类型。','This view has a dedicated network type; additional views use the network selector.');input.value=selectedKey==='authors'?'author':selectedKey==='institutions'?'institution':'keyword';}input.onchange=safely(async()=>{const value=type==='number'?Number(input.value):input.value;try{settings=await rememberSettings(()=>({...settings,[key]:value}));analysisDirty=true;updateSettingsSummary();}catch(e){input.value=settings[key];throw e;}});field.append(input);host.append(field);}}

const uiEnglish={
 "试用合成演示数据":"Try synthetic demo data","交互式高级工作台":"Interactive advanced workbench","文献分析工作台":"Bibliometric workbench","本地运行":"Local only","环境检查":"Diagnostics","界面语言":"Interface language",
 "项目数据":"Project data","导入文献，自动生成完整九图。":"Import literature and build your analysis.","选择文献数据":"Choose bibliographic data",
 "选择数据目录":"Choose folder","或选择 / 拖入文件":"Choose or drop files","输入路径与输出位置":"Input paths and output",
 "文献路径（每行一个）":"Input paths (one per line)","输出目录（可选）":"Output folder (optional)","自动创建报告目录":"Create a report folder automatically",
 "分析模式":"Analysis mode","九图报告":"Nine-chart report","自定义图型与网络":"Custom charts and networks","分析参数与图型":"Analysis settings and charts",
 "取消当前分析":"Cancel analysis","最近报告":"Recent reports","暂无报告":"No reports yet","打开已有报告目录":"Open a report folder",
 "分析与文件均保存在本机。":"Your data and results stay on this computer.","打开输出目录":"Open output folder",
 "纳入文献":"Included records","时间跨度":"Time span","关键词 / 连线":"Keywords / links","分析视图":"Charts","张":"charts",
 "节点 / 连线":"Nodes / links","参数分类":"Settings categories","网络":"Network","聚类与突现":"Clustering and bursts","图型与导出":"Charts and exports","附加分析":"Additional analysis","报告概况":"Report summary","分析图选择":"Select a chart","Ycscite 主页":"Ycscite home","Ycscite 标志":"Ycscite logo",
 "逐年文献数量与发展趋势":"Annual publication counts and trends","年度年轮、关键词共现关系与中心性":"Year rings, co-occurrence links and node centrality","按规模编号的主题簇与成员关系":"Themes ranked by size and their member relationships","按关键词首现年份展示知识演化":"Keyword evolution arranged by first appearance","同一组主题簇在时间轴上的分布":"The same cluster groups along a timeline","年度关键词频次，各行按自身峰值归一化":"Annual keyword occurrences normalized within each cluster","突现词、检测强度与起止年份":"Detected burst terms, strength and year intervals","作者、合作关系与年度频次":"Authors, collaborations and annual counts","机构、合作关系与年度频次":"Institutions, collaborations and annual counts",
 "下载格式":"Download format","年份":"Years","运行仅生成当前选中的视图。":"Run generates only the selected view.","数据表":"Data","图谱":"Chart","数据":"Data","缩小图谱":"Zoom out","放大图谱":"Zoom in","适应画布":"Fit to view","保存 PNG":"Save PNG","显示 Logo":"Show logo",
 "搜索当前数据表":"Search this table","搜索数据表":"Search data","保存完整 TSV":"Save full TSV","查看完整报告 ↗":"Full report ↗","运行日志":"Run log",
 "让文献之间的联系清晰可见":"Discover the connections in your literature","选择一个数据目录，或拖入文献文件。":"Choose a folder or drop bibliographic files.",
 "九张图与可核查的数据表将同时生成。":"Generate charts with auditable underlying data.","选择数据与分析方案，生成所需图谱。":"Choose data and an analysis plan to build your charts.",
 "从文献数据到知识图谱，只需一步。":"From bibliographic data to knowledge maps.","关闭":"Close","输出图型":"Charts to generate","导出格式":"Export formats",
 "附加分析与数据表":"Additional analyses and tables","选择数据表":"Choose a data table","标注为简化或实验性的功能不等同于原版完整方法。":"Simplified and experimental tools are not full reproductions of the original methods.",
 "恢复默认":"Reset defaults","导入参数":"Import settings","保存参数 JSON":"Save settings JSON","应用设置":"Apply settings",
 "参数作用于同一分析引擎，可在 CLI / headless 中复用。":"The same settings work in the app, CLI and headless service.",
 "就绪 · 等待导入文献":"Ready · import literature to begin","正在本机分析，请稍候。":"Analysis is running locally.",
 "生成或打开报告后可查看数据。":"Generate or open a report to view its data.","每年一片 · g-index k=25 · 无剪枝":"One-year slices · g-index k=25 · no pruning"
};
let settingsTab="data";
const textMemory=new WeakMap(),attributeMemory=new WeakMap();
function translated(value){
 const source=value.trim();if(language!=="en")return value;
 const exact=uiEnglish[source];if(exact)return value.replace(source,exact);
 return value.replace(/已完成 · /g,"Completed · ").replace(/ 条无年份文献未计入/g," undated records excluded")
   .replace(/已选择 (\d+) 个输入 · 每年一片 · g-index k=25/g,"$1 inputs selected · one-year slices · g-index k=25")
   .replace(/(\d+) 行，预览前 300 行；下载可获得完整数据/g,"$1 rows; previewing the first 300. Download the full data.")
   .replace(/(\d+) 行/g,"$1 rows");
}
function translateUI(){
 document.documentElement.lang=language==="en"?"en":"zh-CN";document.title=t("Ycscite · 文献计量工作台","Ycscite · Bibliometric workbench");$("report-frame").title=t("分析结果总览","Analysis result overview");$("generate-nine").title=t("使用当前数据和分析参数，生成全部九种常用图谱。","Generate all nine standard charts using the current data and analysis settings.");
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 for(const node of nodes){
  if(["SCRIPT","STYLE","TEXTAREA","PRE"].includes(node.parentElement?.tagName)||node.parentElement?.closest("tbody"))continue;
  const remembered=textMemory.get(node);const source=remembered&&node.nodeValue===remembered.output?remembered.source:node.nodeValue;
  const output=translated(source);if(node.nodeValue!==output)node.nodeValue=output;textMemory.set(node,{source,output});
 }
 for(const el of document.querySelectorAll("[placeholder],[aria-label],[alt]")){
  const memory=attributeMemory.get(el)||{};
  for(const key of ["placeholder","aria-label","alt"]){if(!el.hasAttribute(key))continue;const current=el.getAttribute(key),previous=memory[key];
   const source=previous&&previous.output===current?previous.source:current;const output=translated(source);el.setAttribute(key,output);memory[key]={source,output};}
  attributeMemory.set(el,memory);
 }
}
const appearanceFields=[
 ["annotation_offset_x","摘要水平位置","Summary horizontal offset","number",-4000,4000],
 ["annotation_offset_y","摘要垂直位置","Summary vertical offset","number",-4000,4000],
 ["legend_offset_x","图例水平位置","Legend horizontal offset","number",-4000,4000],
 ["legend_offset_y","图例垂直位置","Legend vertical offset","number",-4000,4000],
 ["logo_offset_x","Logo 水平位置","Logo horizontal offset","number",-4000,4000],
 ["logo_offset_y","Logo 垂直位置","Logo vertical offset","number",-4000,4000],
 ["graph_scale","主图缩放倍率","Main chart scale","number",.2,5],
 ["graph_offset_x","主图水平位置","Chart horizontal offset","number",-4000,4000],
 ["graph_offset_y","主图垂直位置","Chart vertical offset","number",-4000,4000],
 ["annotation_font_size","左上摘要字号","Summary font size","number",6,28],
 ["annotation_font_family","左上摘要字体","Summary font family","select"],
 ["show_annotations","显示左上摘要","Show summary","checkbox"],
 ["legend_font_size","图例字号","Legend font size","number",6,24],
 ["legend_font_family","图例字体","Legend font family","select"],
 ["legend_scale","图例大小倍率","Legend scale","number",.5,2],
 ["show_legend","显示图例","Show legend","checkbox"],
 ["logo_scale","Logo 大小倍率","Logo scale","number",.5,3],
 ["logo_font_size","Logo 文字字号（0 自动）","Logo font size (0 auto)","number",0,28],
 ["logo_font_family","Logo 文字字体","Logo font family","select"]
];
const fontNames={auto:["原图字体","Original font"],sans:["无衬线","Sans serif"],serif:["衬线","Serif"],mono:["等宽","Monospace"]};
const settingFields=[
 ["format","输入格式","Input format","select",[]],["network","分析网络","Network","select",["keyword","term","author","institution","cocitation","coupling","aca","jca","country","category"]],
 ["from_year","开始年份（0 为自动）","Start year (0 = auto)","number"],["to_year","结束年份（0 为自动）","End year (0 = auto)","number"],
 ["slice_years","每片年数","Years per slice","number"],["deduplicate","文献去重","Deduplicate records","checkbox"],
 ["selection","选点标准","Node selection","select",["gindex","topn","topnpct"]],["g_index_k","g-index 倍率 k","g-index factor k","number"],
 ["per_slice","逐片选点（0 为全局）","Per-slice selection (0 = global)","number"],["top_n","全局 Top N（0 为全部）","Global Top N (0 = all)","number"],
 ["top_percent","Top 百分比","Top percentage","number"],["keep_isolated","保留孤立点","Keep isolated nodes","checkbox"],
 ["pruning","网络剪枝","Network pruning","select",["none","mst","pathfinder"]],["similarity","连接强度","Link similarity","select",["raw","cosine","dice","jaccard","inclusion","equivalence"]],
 ["min_link","最小连接强度","Minimum link weight","number"],["max_links","每节点最多连接（0 不限）","Max links per node (0 = all)","number"],
 ["clustering","聚类算法","Clustering","select",["modularity","spectral","em"]],["labeling","聚类标注","Cluster labeling","select",["llr","lsi","isikw","tfidf","mi","kcore"]],
 ["label_source","标注词源","Label source","select",["k","t","a","wc","r","tka"]],["min_cluster","最小聚类规模","Minimum cluster size","number"],
 ["largest_components","保留最大分量（0 全部）","Largest components (0 = all)","number"],["singular_keywords","英文关键词单数化","Normalize English plurals","checkbox"],
 ["noun_phrase_min","候选词最小长度（0 不限）","Minimum phrase length (0 = all)","number"],["noun_phrase_max","候选词最大长度（0 不限）","Maximum phrase length (0 = all)","number"],
 ["burst_transition","突现转移系数","Burst transition penalty","number"],["burst_min_years","突现最短年数","Minimum burst duration","number"],["burst_top","突现结果条数","Burst result limit","number"],
 ["image_scale","导出分辨率倍率（1–5）","Image scale (1–5)","number"],["node_scale","节点大小倍率","Node size multiplier","number"],
 ["label_scale","标签大小倍率","Label size multiplier","number"],["label_budget","主要标签数量","Main label limit","number"],["link_opacity","连线不透明度（0–1）","Link opacity (0–1)","number"],
 ["tsne_perplexity","t-SNE 困惑度","t-SNE perplexity","number"],["tsne_iterations","t-SNE 迭代次数","t-SNE iterations","number"],["umap_iterations","UMAP 近似布局迭代次数","Approximate UMAP iterations","number"],["embedding_seed","嵌入随机种子","Embedding random seed","number"],
 ["exclude_words","排除词（逗号/分号/换行分隔）","Exclude terms (comma/semicolon/newline separated)","list"],
 ["logo","默认导出含 Logo","Include logo by default","checkbox"]
];
settingFields.push(...appearanceFields.map(([key,zh,en,type])=>[key,zh,en,type,type==="select"?Object.keys(fontNames):undefined]));
function settingsForm(){
 const formValues=settingsDraft||settings;
 const fields=$("settings-fields");fields.replaceChildren();
 for(const[key,zh,en,type,values]of settingFields){
  uiEnglish[zh]=en;const row=document.createElement("div");row.className="setting-field";
  const label=document.createElement("label");label.htmlFor=`setting-${key}`;label.textContent=zh;
  row.dataset.settingsGroup=["format","from_year","to_year","slice_years","deduplicate"].includes(key)?"data":["clustering","labeling","label_source","min_cluster","largest_components","singular_keywords","noun_phrase_min","noun_phrase_max","burst_transition","burst_min_years","burst_top","exclude_words"].includes(key)?"clusters":["image_scale","node_scale","label_scale","label_budget","link_opacity","logo",...appearanceFields.map(field=>field[0])].includes(key)?"output":"network";
  const input=document.createElement(type==="select"?"select":type==="list"?"textarea":"input");input.id=`setting-${key}`;input.dataset.key=key;
  if(type==="select")for(const value of (key==="format"?["auto",...Object.keys(capabilities.formats)]:(values||[])))input.add(new Option(fontNames[value]?t(...fontNames[value]):value,value));
  else if(type==="list"){input.dataset.list="true";input.rows=3;}
  else {input.type=type;if(type==="number")input.step=["top_percent","burst_transition","node_scale","label_scale","link_opacity"].includes(key)?"any":"1";}
  const appearance=appearanceFields.find(field=>field[0]===key);if(appearance&&type==="number"){input.min=appearance[4];input.max=appearance[5];input.step=key.includes("_offset_")?"any":key==="graph_scale"?".01":key.endsWith("scale")?".1":"1";}
  if(type==="checkbox")input.checked=!!formValues[key];else input.value=type==="list"?formValues[key].join("\n"):formValues[key];
  row.append(label,input);
  if(key==="label_source"){const hint=document.createElement("small");hint.textContent=t("K 使用所选标注算法；其他文档词源目前采用文档级 LLR。","K uses the selected labeler; other document sources currently use document-level LLR.");row.append(hint);}
  if(key==="per_slice"){const hint=document.createElement("small");hint.textContent=language==="en"?"For g-index this enables per-slice selection; k controls node count.":"g-index 模式下大于 0 表示逐片选取，节点量由 k 决定；Top N 模式下表示每片节点数。";row.append(hint);}
  if(key==="network"){const hint=document.createElement("small");hint.textContent=language==="en"?"Additional views use this network. Keyword, author and institution views use their own dedicated networks.":"扩展视图使用此网络；关键词、作者和机构视图使用各自的分析对象。";row.append(hint);}
  fields.append(row);
 }
 const charts=$("chart-options");charts.replaceChildren();
 for(const chart of chartRegistry){
  uiEnglish[chart.title_zh]=chart.title_en;
  const label=document.createElement("label"),box=document.createElement("input");box.type="checkbox";box.dataset.chart=chart.key;box.checked=formValues.charts.includes(chart.key);
  label.append(box,document.createTextNode(chart.title_zh));charts.append(label);
 }
 const modules=$("module-options");modules.replaceChildren();
 for(const module of capabilities.analysis_modules||[]){
  uiEnglish[module.title_zh]=module.title_en;
  const label=document.createElement("label"),box=document.createElement("input");box.type="checkbox";box.dataset.module=module.key;box.checked=(formValues.analysis_modules||[]).includes(module.key);
  label.append(box,document.createTextNode(module.title_zh));modules.append(label);
 }
 const exports=$("export-options");exports.replaceChildren();
 for(const key of ["png","tsv","html","svg","pdf","docx","sql","pajek","gexf","ris","records-tsv"]){
  const label=document.createElement("label"),box=document.createElement("input");box.type="checkbox";box.dataset.export=key;box.checked=formValues.exports.includes(key);
  if(["png","tsv","html"].includes(key)){box.checked=true;box.disabled=true;}
  label.append(box,document.createTextNode(key.toUpperCase()));exports.append(label);
 }
 $("settings-error").textContent="";setSettingsTab(settingsTab);translateUI();
}
function readAppearanceForm(){
 const draft={...appearanceDraft};
 for(const input of $("appearance-fields").querySelectorAll("[data-appearance]")){
  const key=input.dataset.appearance,value=input.type==="checkbox"?input.checked:input.type==="number"?Number(input.value):input.value;
  if(input.type==="number"&&(!input.checkValidity()||!Number.isFinite(value)))throw new Error(t("请检查字号与倍率范围。","Check the font size and scale ranges."));
  draft[key]=value;
 }
 return draft;
}
function appearancePreview(){
 const families={auto:'"Noto Sans SC",sans-serif',sans:'"Noto Sans SC",sans-serif',serif:'"Lora",Georgia,"Noto Sans SC",serif',mono:'Consolas,"Noto Sans SC",monospace'};
 const summary=$("annotation-sample"),legend=$("legend-sample"),logo=$("logo-sample");
 summary.hidden=!appearanceDraft.show_annotations;summary.style.fontSize=appearanceDraft.annotation_font_size+"px";summary.style.fontFamily=families[appearanceDraft.annotation_font_family];
 legend.hidden=!appearanceDraft.show_legend;legend.style.fontSize=appearanceDraft.legend_font_size+"px";legend.style.fontFamily=families[appearanceDraft.legend_font_family];legend.style.width=34*appearanceDraft.legend_scale+"px";legend.style.minHeight=70*appearanceDraft.legend_scale+"px";
 logo.style.fontFamily=families[appearanceDraft.logo_font_family];logo.style.fontSize=(appearanceDraft.logo_font_size||10*appearanceDraft.logo_scale)+"px";logo.querySelector("img").style.width=28*appearanceDraft.logo_scale+"px";
}
function appearanceForm(){
 const host=$("appearance-fields");host.replaceChildren();
 for(const[heading,en,prefixes]of [["左上参数摘要","Upper-left summary",["annotation_","show_annotations"]],["左下图例","Lower-left legend",["legend_","show_legend"]],["左下标志","Lower-left logo",["logo_"]],["中间主图","Main chart",["graph_"]]]){
  const section=document.createElement("section"),title=document.createElement("h3");title.textContent=t(heading,en);section.append(title);
  for(const[key,zh,english,type,min,max]of appearanceFields.filter(field=>prefixes.some(prefix=>field[0].startsWith(prefix)))){
   const row=document.createElement("div");row.className="appearance-field";const label=document.createElement("label");label.htmlFor="appearance-"+key;label.textContent=t(zh,english);row.append(label);
   const input=document.createElement(type==="select"?"select":"input");input.id="appearance-"+key;input.dataset.appearance=key;
   if(type==="select")for(const value of Object.keys(fontNames))input.add(new Option(t(...fontNames[value]),value));else input.type=type;
   if(type==="checkbox")input.checked=appearanceDraft[key];else input.value=appearanceDraft[key];
   const controls=document.createElement("div");controls.className="appearance-value";
   if(type==="number"){
    input.min=min;input.max=max;input.step=key.includes("_offset_")?"any":key==="graph_scale"?".01":key.endsWith("scale")?".1":"1";
    const slider=document.createElement("input");slider.type="range";slider.min=min;slider.max=max;slider.step=input.step;slider.value=input.value;slider.setAttribute("aria-label",t(zh,english)+t("滑块"," slider"));
    slider.oninput=()=>{input.value=slider.value;appearanceDraft=readAppearanceForm();appearancePreview();$("appearance-error").textContent="";};
    input.oninput=()=>{try{appearanceDraft=readAppearanceForm();slider.value=input.value;appearancePreview();$("appearance-error").textContent="";}catch(error){$("appearance-error").textContent=error.message;}};controls.append(slider);
   }else input.onchange=()=>{appearanceDraft=readAppearanceForm();appearancePreview();};
   controls.append(input);row.append(controls);section.append(row);
  }
  host.append(section);
 }
 $("appearance-error").textContent="";$("appearance-apply").textContent=inputs.length?t("保存并更新当前图","Save and update current chart"):t("保存设置","Save settings");appearancePreview();
}
function openAppearance(){appearanceDraft=Object.fromEntries(appearanceFields.map(([key])=>[key,settings[key]]));appearanceForm();$("appearance-dialog").showModal();}
$("open-appearance").onclick=openAppearance;$("close-appearance").onclick=()=>$("appearance-dialog").close();
$("appearance-readable").onclick=()=>{Object.assign(appearanceDraft,{annotation_font_size:14,legend_font_size:11,legend_scale:1.4,logo_scale:1.5,show_annotations:true,show_legend:true});appearanceForm();};
$("appearance-paper").onclick=()=>{Object.assign(appearanceDraft,{annotation_font_size:12,annotation_font_family:"serif",legend_font_size:10,legend_font_family:"serif",legend_scale:1.2,logo_font_family:"serif"});appearanceForm();};
$("appearance-reset").onclick=()=>{appearanceDraft=Object.fromEntries(appearanceFields.map(([key])=>[key,capabilities.default_settings[key]]));appearanceForm();};
$("appearance-apply").onclick=async()=>{
 const button=$("appearance-apply");button.disabled=true;
 try{
  appearanceDraft=readAppearanceForm();const logoChoice=$("download-logo").checked;
  await rememberSettings(()=>({...settings,...appearanceDraft}));analysisDirty=true;updateSettingsSummary();$("download-logo").checked=logoChoice;render();$("appearance-dialog").close();
  if(viewJob()?.status==="complete"&&currentFigure(viewJob())&&window.YcsciteLayout){await window.YcsciteLayout.saveSettings(true);}else if(inputs.length)await startJob();else notice(t("图中文字设置已保存。","Figure text settings saved."));
 }catch(error){if($("appearance-dialog").open)$("appearance-error").textContent=error.message;else notice(error.message);}finally{button.disabled=false;}
};
function readSettingsForm(){
 const draft={...(settingsDraft||settings)};
 for(const input of $("settings-fields").querySelectorAll("[data-key]"))draft[input.dataset.key]=input.dataset.list?input.value.split(/[,;，；\n]+/).map(v=>v.trim()).filter(Boolean):input.type==="checkbox"?input.checked:input.type==="number"?Number(input.value):input.value;
 draft.charts=[...$("chart-options").querySelectorAll("input:checked")].map(el=>el.dataset.chart);
 draft.analysis_modules=[...$("module-options").querySelectorAll("input:checked")].map(el=>el.dataset.module);
 draft.exports=[...$("export-options").querySelectorAll("input:checked")].map(el=>el.dataset.export);
 if(!draft.charts.length)throw new Error(language==="en"?"Choose at least one chart":"请至少选择一张图");
 if(draft.from_year&&draft.to_year&&draft.from_year>draft.to_year)throw new Error(language==="en"?"Start year must not exceed end year":"开始年份不能晚于结束年份");
 for(const[key,value]of Object.entries(draft))if(typeof value==="number"&&!Number.isFinite(value))throw new Error(`${key}: invalid number`);
 return draft;
}
function updateSettingsSummary(){
 $("settings-summary").textContent=settings.selection==="gindex"?`k = ${settings.g_index_k}`:settings.selection;
 localWrite("ycscite-settings",JSON.stringify(settings));$("download-logo").checked=settings.logo!==false;
 renderQuickSettings();render();
}
async function inspectInputs(){
 if(!inputs.length)return;
 const inspectedInputs=JSON.stringify(inputs);inspectStatus="pending";let result;try{result=await api("inspect",{inputs:[...inputs],format:settings.format||"auto"});}catch(error){if(inspectedInputs!==JSON.stringify(inputs))return;inspectStatus="error";render();throw error;}
 if(inspectedInputs!==JSON.stringify(inputs))return;const info=result.result;previewInfo=info;inspectStatus="ready";$('input-hint').textContent=t('运行分析生成当前图；也可一键生成默认九图。','Run the current view, or generate all nine standard charts.');render();const preview=$("import-preview");preview.hidden=false;
 const missing=!info.records_with_keywords||!info.records_with_references;
 preview.classList.toggle("warning",missing);
 preview.textContent=language==="en"?`${info.records} records · ${info.from_year??"?"}–${info.to_year??"?"} · ${info.undated_records} undated. References: ${info.records_with_references} records.`:
  `${info.records} 篇文献 · ${info.from_year??"?"}–${info.to_year??"?"} · ${info.undated_records} 篇无年份。${info.records_with_references} 篇包含参考文献。`;
 if(!info.records_with_keywords)preview.textContent+=t(' 缺少关键词；可在扩展视图选用题名 / 摘要术语网络。',' No keywords; title/abstract term networks are available in additional views.');
 if(!info.records_with_references)preview.textContent+=language==="en"?" Co-citation and coupling need references.":" 共被引与耦合分析需要参考文献。";
}
function setSettingsTab(tab){settingsTab=tab;for(const el of $("settings-dialog").querySelectorAll("[data-settings-group]"))el.hidden=el.dataset.settingsGroup!==tab;for(const button of $("settings-dialog").querySelectorAll("[data-settings-tab]")){button.classList.toggle("active",button.dataset.settingsTab===tab);button.onclick=()=>{setSettingsTab(button.dataset.settingsTab);};}if(!batchMode)$('chart-options').parentElement.hidden=true;translateUI();}


Object.assign(uiEnglish,{
 "文字与图例":"Text and legends","图中文字与图例":"Figure text and legends",
 "分别调节左上摘要、图例和 Logo 的字体与大小":"Adjust summary, legend and logo fonts and sizes independently",
 "分别调节左上参数摘要、左下图例与 Logo。字号按原图像素计，历史结果不会被覆盖。":"Adjust the upper-left summary, lower-left legend and logo. Sizes use original image pixels; previous results are preserved.",
 "清晰阅读":"Readable preset","论文衬线":"Paper serif","原始比例":"Original proportions","排版预设":"Typography presets",
 "文字样式示意":"Typography example","关键词共现 · Ycscite":"Co-occurrence · Ycscite","参数摘要与网络信息":"Parameters and network information",
 "上方仅为文字样式示意；保存并更新后查看实际图谱。":"This is a text-style example. Save and update to see the actual chart.",
 "设置在 Web、桌面和 CLI 中通用":"Shared by Web, desktop and CLI","保存并更新当前图":"Save and update current chart",
 "一键默认九图":"Generate default nine charts",
 "运行分析生成当前图；也可一键生成默认九图。":"Run the current view, or generate all nine standard charts.",
 "交互编辑当前分析网络；已导出的图片保留原样。":"Edit the current analysis network; exported figures are retained.","每次运行创建独立子目录，保留历史结果。":"Each run gets a separate folder, preserving previous results.","结果保存位置（可选）":"Result location (optional)","选择输出目录":"Choose output folder","搜索数据":"Search data","分析结果总览":"Analysis result overview","跳至分析视图":"Skip to analysis view","文献计量工作台":"Bibliometric workbench","高级交互窗口":"Advanced editor","导入文献":"Import literature","打开项目结果":"Open result","分析设置":"Analysis settings","批量导出…":"Batch export…","结果目录":"Result folder","本地分析 · 数据不上传":"Local analysis · data stays on device","数据":"Data","使用示例":"Use sample","导入文献数据":"Import bibliographic data","选择目录":"Choose folder","选择文件":"Choose files","也可拖入文件":"Or drop files here","输入与输出路径":"Input and output paths","自动创建结果目录":"Create a result folder automatically","分析参数":"Analysis parameters","全部分析参数…":"All analysis parameters…","运行分析":"Run analysis","运行当前视图":"Run current view","停止分析":"Stop analysis","选择数据和视图后运行":"Choose data and a view, then run","项目结果":"Analysis history","暂无分析结果":"No results yet","分析视图":"Analysis views","年份":"Years","运行仅生成当前选中的视图。":"Run generates only the selected view.","数据表":"Data","图谱":"Chart","适应画布":"Fit to view","导出 PNG":"Export PNG","导出 PDF":"Export PDF","下载格式":"Export format","下载完整 TSV":"Download full TSV","尚未导入文献":"No data imported","打开结果总览":"Open result overview","结果概况":"Result summary","报告概况":"Result summary","文献":"Records","节点 / 连线":"Nodes / links","分析对象":"Analysis target","已生成视图":"Views in this result","网络质量":"Network quality","运行后显示网络指标":"Network metrics appear after analysis","高频节点":"Top nodes","检索节点":"Find a node","分析后可查看节点频次与中心性。":"Inspect node frequency and betweenness after analysis.","当前视图":"About this view","就绪":"Ready","所有设置均可保存，并在 CLI / headless 中复用。":"Save settings for reuse in CLI and headless workflows.","开始分析":"Start an analysis","输出图型":"Views for batch export","九图报告":"Analysis results","完整九图报告":"Analysis results","图型与导出":"Export settings","附加分析":"Additional analyses","数据":"Data","网络":"Network","聚类与突现":"Clusters and bursts","网络类型":"Network type","文献路径（每行一个）":"Input paths (one per line)"
});
async function restoreJob(id){selectedJob=id;const job=current();if(!job)return;setInputs(job.inputs||[]);if(!inputs.length)loadedReportId=id;if(job.manifest?.parameters){settings=await rememberSettings({...capabilities.default_settings,...job.manifest.parameters,language});}if(!job.manifest?.figures.some(f=>f.key===selectedKey)&&job.manifest?.figures.length)selectedKey=job.manifest.figures[0].key;analysisDirty=false;$('download-logo').checked=settings.logo!==false;renderQuickSettings();render();await rememberMetadata({inputs:[...inputs],view:selectedKey,download_logo:$('download-logo').checked});}

async function initialize(){
 const [catalog,savedState]=await Promise.all([api('capabilities'),api('workspace')]);capabilities=catalog;chartRegistry=capabilities.charts;for(const chart of chartRegistry)uiEnglish[chart.title_zh]=chart.title_en;
 const saved=savedState.workspace||{};lastRememberedReportId=saved.report_id||null;let legacy={};try{legacy=JSON.parse(localRead('ycscite-settings')||'{}');}catch{}
 const chosen=savedState.has_saved_state?(saved.settings||{}):legacy;language=savedState.has_saved_state?saved.language:localRead('ycscite-language')||'zh';if(!['zh','en'].includes(language))language='zh';
 settings={...capabilities.default_settings,...Object.fromEntries(Object.entries(chosen).filter(([key])=>key in capabilities.default_settings)),language};
 try{settings=(await api('validate-settings',{settings})).result;}catch{settings={...capabilities.default_settings,language};workspaceSaveStatus='error';notice(t('保存的参数无效，已恢复默认设置；原文件仍保留。','Saved settings were invalid; defaults were restored and the original file was retained.'));}
 $('language').value=language;$('download-logo').checked=saved.download_logo??settings.logo!==false;selectedKey=chartRegistry.some(c=>c.key===saved.view)?saved.view:'keywords';exportKey=saved.export_format||'png';dataMode=!!saved.data_mode;$('output').value=saved.output||'';
 selectedJob=saved.report_id||null;setInputs(saved.inputs||[]);if(!inputs.length&&selectedJob)loadedReportId=selectedJob;analysisDirty=false;renderQuickSettings();await refresh();workspaceReady=true;
 if(savedState.has_saved_state&&workspaceSaveStatus!=='error')workspaceSaveStatus='saved';renderWorkspaceStatus();translateUI();
 if(savedState.warning)notice(t('工作区文件无法完整读取，已保留恢复副本。','The workspace could not be fully read; a recovery copy was preserved.')+' '+savedState.warning);
 if(savedState.initial_report_id)await restoreJob(savedState.initial_report_id);
 else if(!savedState.has_saved_state&&(Object.keys(legacy).length||localRead('ycscite-language'))){await rememberSettings(settings);await rememberMetadata({inputs:[...inputs],view:selectedKey,report_id:selectedJob,output:$('output').value,download_logo:$('download-logo').checked});}
}
$('generate').onclick=safely(()=>startJob());$('canvas-run').onclick=$('generate').onclick;
$('generate-nine').onclick=safely(()=>{if(!DEFAULT_NINE_CHARTS.includes(selectedKey))selectView('keywords');return startJob([...DEFAULT_NINE_CHARTS]);});
$('pick-folder').onclick=safely(async()=>{const v=await api('pick',{kind:'folder',language});if(v.paths.length)setInputs(v.paths);});
$('command-import').onclick=()=>$('upload').click();$('pick-files').onclick=()=>$('upload').click();
$('upload').onchange=safely(async e=>{await upload(e.target.files);e.target.value='';});
$('pick-output').onclick=safely(async()=>{const v=await api('pick',{kind:'output',language});if(v.paths.length){$('output').value=v.paths[0];await rememberMetadata({output:v.paths[0]});}});
$('output').onchange=()=>rememberMetadata({output:$('output').value}).catch(()=>{});
$('paths').oninput=()=>setInputs($('paths').value.split(/\r?\n/).map(v=>v.trim().replace(/^"|"$/g,'')).filter(Boolean),false);
for(const type of['dragenter','dragover'])$('drop-zone').addEventListener(type,e=>{e.preventDefault();$('drop-zone').classList.add('dragging');});for(const type of['dragleave','drop'])$('drop-zone').addEventListener(type,e=>{e.preventDefault();$('drop-zone').classList.remove('dragging');});$('drop-zone').addEventListener('drop',safely(e=>upload(e.dataTransfer.files)));
$('use-demo').onclick=safely(async()=>{const value=await api('demo',{});setInputs(value.inputs);});
$('cancel').onclick=safely(async()=>{const job=jobs.find(j=>j.status==='running');if(job)await api('cancel',{id:job.id});await refresh();});
$('history').onchange=safely(()=>restoreJob($('history').value));
$('load-report').onclick=safely(async()=>{const pick=await api('pick',{kind:'report',language});if(!pick.paths.length)return;const id=(await api('load',{path:pick.paths[0]})).id;await refresh();await restoreJob(id);});
$('open-folder').onclick=safely(async()=>{if(viewJob())await api('open-output',{id:viewJob().id});});
$('doctor').onclick=safely(async()=>{const info=await api('doctor');notice(t('分析引擎：','Analysis engine: ')+(info.engine_available?t('可用','available'):t('不可用','unavailable'))+' · '+info.version);});
$('zoom-in').onclick=()=>{zoom=Math.min(5,zoom+.25);applyZoom();};$('zoom-out').onclick=()=>{zoom=Math.max(.5,zoom-.25);applyZoom();};$('zoom-fit').onclick=()=>{if(window.YcsciteLayout?.active()){window.YcsciteLayout.fit();return;}zoom=1;applyZoom();};
$('view-image').onclick=()=>{dataMode=false;render();rememberView();};$('view-data').onclick=()=>{dataMode=true;render();rememberView();};$('table-file').onchange=()=>{tableFileOverride=$('table-file').value;dataKey='';render();};$('table-search').oninput=renderTable;$('node-search').oninput=renderNodes;
$('download-logo').onchange=()=>{render();rememberMetadata({download_logo:$('download-logo').checked}).catch(()=>{});};$('export-format').onchange=()=>{exportKey=$('export-format').value;render();rememberView();};$('show-log').onclick=()=>{showLogs=!showLogs;render();};
$('report-overview').onclick=()=>{if(!viewJob())return;$('report-frame').src=reportBase(viewJob())+'index.html';$('overview').showModal();};$('close-overview').onclick=()=>$('overview').close();
function openSettings(batch=false){batchMode=batch;settingsDraft=structuredClone(settings);settingsTab=batch?'output':'data';settingsForm();$('apply-settings').textContent=batch?t('开始批量导出','Start batch export'):t('应用设置','Apply settings');$('chart-options').parentElement.hidden=!batch&&settingsTab==='output';$('settings-dialog').showModal();}
$('open-settings').onclick=()=>openSettings();$('more-settings').onclick=()=>openSettings();$('batch-export').onclick=()=>openSettings(true);$('close-settings').onclick=()=>$('settings-dialog').close();
$('apply-settings').onclick=async()=>{try{settings=await rememberSettings(readSettingsForm());analysisDirty=true;settingsDraft=null;updateSettingsSummary();const runBatch=batchMode;$('settings-dialog').close();if(runBatch)await startJob(settings.charts);}catch(e){$('settings-error').textContent=e.message;}};
$('reset-settings').onclick=()=>{settingsDraft=structuredClone(capabilities.default_settings);settingsDraft.language=language;settingsForm();};
$('save-settings').onclick=safely(async()=>{const value=(await api('validate-settings',{settings:{...readSettingsForm(),language}})).result;const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='ycscite-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('import-settings').onclick=()=>$('settings-file').click();$('settings-file').onchange=safely(async e=>{const file=e.target.files[0];if(!file)return;settingsDraft=(await api('validate-settings',{settings:JSON.parse(await file.text())})).result;settingsForm();e.target.value='';});$('settings-dialog').addEventListener('close',()=>{settingsDraft=null;});
$('language').onchange=()=>{language=$('language').value;settings.language=language;localWrite('ycscite-language',language);rememberMetadata({language}).catch(()=>{});nodeKey='';renderQuickSettings();render();if(dataMode)renderTable();if(inspectedNode)inspectNode(inspectedNode);if(inputs.length)inspectInputs().catch(e=>notice(e.message));};
$('open-workbench').onclick=safely(async()=>{const job=viewJob(),project=editableProject(job),reuse=job&&sameDataset(job)&&currentFigure(job)&&matchingParameters(job)&&sourceVerified(job)&&project;const result=await api('workbench',reuse?{id:job.id,project_file:project.file,language,logo:$('download-logo').checked}:{inputs,language,settings:parametersForView(),logo:$('download-logo').checked});notice(result.source==='project'?t('已打开当前结果的可编辑项目；请在高级窗口另行保存修改。','Opened the editable current result; save changes in the advanced editor.'):t('已按当前参数打开高级窗口。','Opened the advanced editor with the current settings.'));});
$('figure').onerror=()=>notice(t('图像无法读取，请重新运行当前视图。','Cannot load this image. Run this view again.'));
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushMetadata().catch(()=>{});});
initialize().catch(e=>notice(e.message));setInterval(()=>refresh().catch(e=>{$('status').textContent=t('服务连接中断：','Connection lost: ')+e.message;}),1200);
