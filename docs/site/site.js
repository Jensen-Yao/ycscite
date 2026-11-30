"use strict";
const $=id=>document.getElementById(id);
const charts=[
["01-publications.png","发文趋势","年度发文量趋势","按年度统计纳入文献数量。"],
["02-keywords.png","关键词共现","关键词共现网络","节点大小反映出现频次；连线表示在同一篇文献中出现。"],
["03-clusters.png","聚类视图","关键词聚类","根据网络结构识别主题簇；编号按规模排序。"],
["04-timezone.png","时区视图","关键词时区","横向位置表示关键词的首次出现年份。"],
["05-timeline.png","时间线","关键词时间线","同一组聚类沿年份排列，展示主题的时间联系。"],
["06-landscape.png","聚类演化","聚类演化山峰","各行按自身峰值归一化，不能用高度直接比较不同簇的绝对频次。"],
["07-bursts.png","突现词","关键词突现","红色条段为检测到的突现区间；强度并非影响力排名。"],
["08-authors.png","作者合作","作者合作网络","连线来自文献共同署名；这里的作者姓名为公开合成数据。"],
["09-institutions.png","机构合作","机构合作网络","连线来自同一篇文献的机构字段；名称差异会影响网络。"]
];
const announce=message=>{$("site-status").textContent=message;};
function selectChart(index){const[file,,title,description]=charts[index];$("chart-title").textContent=title;$("chart-description").textContent=description;$("chart-image").src="assets/"+file;$("chart-image").alt="公开合成文献生成的"+title;$("chart-download").href="assets/"+file;[...$("chart-picker").children].forEach((button,i)=>button.setAttribute("aria-pressed",String(i===index)));announce("已切换："+title);}
charts.forEach(([,label],index)=>{const button=document.createElement("button");button.type="button";button.textContent=label;button.setAttribute("aria-pressed",String(index===1));button.onclick=()=>selectChart(index);$("chart-picker").append(button);});
const svg=$("demo-network").querySelector("svg"),ns="http://www.w3.org/2000/svg";
function element(tag,attributes,text){const item=document.createElementNS(ns,tag);for(const[key,value]of Object.entries(attributes))item.setAttribute(key,String(value));if(text!==undefined)item.textContent=text;return item;}
function yearColor(year){const t=(year-2010)/14,h=.78*(1-t)*6,s=.79,v=.96,c=v*s,x=c*(1-Math.abs(h%2-1)),m=v-c;let rgb=h<1?[c,x,0]:h<2?[x,c,0]:h<3?[0,c,x]:h<4?[0,x,c]:h<5?[x,0,c]:[c,0,x];return rgb.map(value=>Math.round((value+m)*255));}
function updateTypography(){
const summarySize=Number($("demo-summary-size").value),legendSize=Number($("demo-legend-size").value),logoScale=Number($("demo-logo-scale").value);
$("summary-size-value").textContent=summarySize+" px";$("legend-size-value").textContent=legendSize+" px";$("logo-scale-value").textContent=logoScale.toFixed(1)+"×";
const summary=svg.querySelector("#ycscite-annotations");summary.setAttribute("font-size",summarySize);summary.setAttribute("font-family",$("demo-summary-font").value);summary.style.display=$("demo-show-summary").checked?"":"none";const lines=summary.querySelectorAll("text");lines[0].setAttribute("y",summarySize*1.7);lines[1].setAttribute("y",summarySize*3.2);
const legend=svg.querySelector("#ycscite-year-legend");legend.replaceChildren();legend.setAttribute("font-size",legendSize);legend.setAttribute("font-family",$("demo-legend-font").value);legend.style.display=$("demo-show-legend").checked?"":"none";
const height=259,width=Math.max(39.2,legendSize*3.5),top=494,rows=Math.min(5,Math.max(2,Math.floor(height/(legendSize*1.6))));
for(let i=0;i<rows;i++){const year=2024-Math.round(i*14/(rows-1)),rgb=yearColor(year),y=top+i*height/rows;legend.append(element("rect",{x:17,y,width,height:height/rows+.2,fill:"rgb("+rgb.join(",")+")"}),element("text",{x:17+width/2,y:y+height/rows/2+legendSize*.35,fill:rgb[0]+2*rgb[1]+rgb[2]>425?"#26282c":"white"},year));}
const footer=svg.querySelector("#ycscite-brand-footer"),body=Number(svg.dataset.ycsciteBodyHeight||818),footerHeight=Math.round(60*logoScale),logoSize=50*logoScale;
svg.setAttribute("height",body+footerHeight);svg.setAttribute("viewBox","0 0 1320 "+(body+footerHeight));
const image=footer.querySelector("image"),text=footer.querySelector("text");image.setAttribute("width",logoSize);image.setAttribute("height",logoSize);text.setAttribute("x",logoSize+14);text.setAttribute("y",body+footerHeight*.58);text.setAttribute("font-size",14*logoScale);text.setAttribute("font-family",$("demo-logo-font").value);
}
for(const id of ["demo-summary-size","demo-summary-font","demo-legend-size","demo-legend-font","demo-logo-scale","demo-logo-font","demo-show-summary","demo-show-legend"])$(id).addEventListener("input",updateTypography);
$("demo-readable").onclick=()=>{$("demo-summary-size").value=14;$("demo-legend-size").value=11;$("demo-logo-scale").value=1.5;$("demo-show-summary").checked=true;$("demo-show-legend").checked=true;updateTypography();announce("已应用清晰阅读预设");};
$("demo-download").onclick=()=>{const source=new XMLSerializer().serializeToString(svg);const url=URL.createObjectURL(new Blob([source],{type:"image/svg+xml;charset=utf-8"}));const link=document.createElement("a");link.href=url;link.download="ycscite-synthetic-keyword-network.svg";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);announce("已下载当前文字样式的示例 SVG");};
$("copy-command").onclick=async()=>{try{await navigator.clipboard.writeText($("cli-command").textContent);$("copy-command").textContent="已复制";announce("分析命令已复制");setTimeout(()=>$("copy-command").textContent="复制命令",1800);}catch{$("copy-command").textContent="请选中下方命令复制";announce("浏览器未允许剪贴板访问，请手动复制命令");}};

// Local public SVG editing: no uploads, data mutation or hosted analysis.
const plot=svg.querySelector('#ycscite-network')||element('g',{id:'ycscite-network'});
if(!plot.parentNode){const parts=[...svg.children].filter(item=>!['ycscite-annotations','ycscite-year-legend','ycscite-brand-footer'].includes(item.id)&&item.tagName.toLowerCase()!=='rect');for(const part of parts)plot.append(part);svg.insertBefore(plot,svg.querySelector('#ycscite-annotations'));}
const layout={annotation:{x:0,y:0},legend:{x:0,y:0},logo:{x:0,y:0},graph:{x:0,y:0,scale:1}};
const elements={annotation:svg.querySelector('#ycscite-annotations'),legend:svg.querySelector('#ycscite-year-legend'),logo:svg.querySelector('#ycscite-brand-footer'),graph:plot};
for(const[key,item]of Object.entries(elements)){item.classList.add('svg-editable');item.dataset.part=key;item.setAttribute('tabindex','0');item.setAttribute('aria-label',({annotation:'参数摘要',legend:'年份图例',logo:'Logo',graph:'主图'})[key]+'；拖动或使用方向键调整');}
function placeParts(){for(const[key,item]of Object.entries(elements)){const position=layout[key];item.setAttribute('transform',key==='graph'?'translate('+(position.x+660)+' '+(position.y+409)+') scale('+position.scale+') translate(-660 -409)':'translate('+position.x+' '+position.y+')');}$('demo-zoom-value').textContent=Math.round(layout.graph.scale*100)+'%';}
function svgPoint(event){return new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());}
let dragPart=null;
svg.addEventListener('pointerdown',event=>{if(event.button!==0)return;const key=event.target.closest('[data-part]')?.dataset.part||'graph';const point=svgPoint(event);dragPart={id:event.pointerId,key,point,x:layout[key].x,y:layout[key].y};svg.setPointerCapture(event.pointerId);event.preventDefault();});
svg.addEventListener('pointermove',event=>{if(!dragPart||event.pointerId!==dragPart.id)return;const point=svgPoint(event),value=layout[dragPart.key];value.x=dragPart.x+point.x-dragPart.point.x;value.y=dragPart.y+point.y-dragPart.point.y;placeParts();});
for(const type of ['pointerup','pointercancel'])svg.addEventListener(type,event=>{if(!dragPart||event.pointerId!==dragPart.id)return;dragPart=null;if(svg.hasPointerCapture(event.pointerId))svg.releasePointerCapture(event.pointerId);});
svg.addEventListener('wheel',event=>{event.preventDefault();layout.graph.scale=Math.min(5,Math.max(.2,Math.round(layout.graph.scale*Math.exp(-event.deltaY*.0015)*100)/100));placeParts();},{passive:false});
svg.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;const key=event.target.closest('[data-part]')?.dataset.part||'graph',step=event.shiftKey?20:2;layout[key].x+=event.key==='ArrowRight'?step:event.key==='ArrowLeft'?-step:0;layout[key].y+=event.key==='ArrowDown'?step:event.key==='ArrowUp'?-step:0;event.preventDefault();placeParts();});
$('demo-reset-layout').onclick=()=>{for(const value of Object.values(layout)){value.x=0;value.y=0;}layout.graph.scale=1;placeParts();announce('已复位主图与文字位置');};placeParts();

updateTypography();
