(function(){
var data=[],rdb=null,token=0;
window.ficheHooks=[];
function g(id){return document.getElementById(id);}
function el(t,txt,cls){var e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;}

var st=document.createElement('style');
st.textContent=
'#fiche{position:fixed;top:0;left:0;right:0;bottom:0;background:#f4f1ea;z-index:4400;display:none;flex-direction:column}'+
'#fiche .ftop{display:flex;gap:8px;padding:8px;background:#5b3a1e}'+
'#fiche .ftop button{flex:1;padding:12px;font-size:1em;border:0;border-radius:8px}'+
'#fBody{flex:1;overflow-y:auto;padding:12px}'+
'#fBody h2{margin:0 0 6px;font-style:italic}'+
'#fBody h3{margin:16px 0 6px}'+
'.fitem{display:block;width:100%;text-align:left;padding:12px;margin-top:6px;background:#fff;border:1px solid #ccc;border-radius:8px;font-size:1em}'+
'.fmon{display:grid;grid-template-columns:repeat(12,1fr);gap:3px}'+
'.fm{background:#fff;border-radius:4px;text-align:center;padding:4px 0}'+
'.fm small,.fm b{display:block}'+
'.fgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}'+
'.fgrid img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;background:#ddd}';
document.head.appendChild(st);

var box=document.createElement('div');
box.id='fiche';
box.innerHTML='<div class="ftop"><button id="fBack">← Liste</button><button id="fClose">✕ Fermer</button></div><div id="fBody"></div>';
document.body.appendChild(box);
var body=g('fBody');
g('fClose').onclick=function(){box.style.display='none';token++;};
g('fBack').onclick=function(){showList();};

function openR(){
  if(rdb) return Promise.resolve();
  return new Promise(function(res,rej){
    var r=indexedDB.open('champi-ref',1);
    r.onupgradeneeded=function(){
      r.result.createObjectStore('items',{keyPath:'id'});
      r.result.createObjectStore('meta');
    };
    r.onsuccess=function(){rdb=r.result;res();};
    r.onerror=function(){rej(r.error);};
  });
}
function rget(store,key){
  return new Promise(function(res,rej){
    var q=rdb.transaction(store,'readonly').objectStore(store).get(key);
    q.onsuccess=function(){res(q.result);};
    q.onerror=function(){rej(q.error);};
  });
}
async function loadIndex(){
  await openR();
  data=(await rget('meta','index'))||[];
}

function showList(){
  token++;
  box.style.display='flex';
  g('fBack').style.display='none';
  body.innerHTML='';
  body.appendChild(el('h2','📖 Fiches par espèce'));
  var inp=document.createElement('input');
  inp.placeholder='🔍 Chercher une espèce';
  body.appendChild(inp);
  var out=el('div');
  body.appendChild(out);
  var sp={};
  data.forEach(function(e){
    if(!e.espece) return;
    sp[e.espece]=sp[e.espece]||{n:0,f:e.famille||''};
    sp[e.espece].n++;
  });
  var names=Object.keys(sp).sort(function(a,b){return a.localeCompare(b,'fr');});
  function draw(){
    var q=inp.value.toLowerCase().trim();
    out.innerHTML='';
    var shown=names.filter(function(n){return !q||n.toLowerCase().indexOf(q)!==-1;});
    shown.forEach(function(n){
      var b=el('button',n+' · '+sp[n].f+' · '+sp[n].n+' photo(s)','fitem');
      b.onclick=function(){showFiche(n);};
      out.appendChild(b);
    });
    if(!shown.length) out.appendChild(el('p','Aucune espèce.'));
  }
  inp.addEventListener('input',draw);
  draw();
}

function showFiche(name){
  var tok=++token;
  box.style.display='flex';
  g('fBack').style.display='';
  body.innerHTML='';
  var photos=data.filter(function(e){return e.espece===name;});
  var f0=photos[0]||{};
  body.appendChild(el('h2',name));
  body.appendChild(el('p',[f0.phylum,f0.classe,f0.ordre,f0.famille].filter(Boolean).join(' › ')));
  body.appendChild(el('p','Genre : '+(f0.genre||'?')+' · '+photos.length+' photo(s) de référence'));
  body.appendChild(el('small','Fiche personnelle : elle ne dit rien de la comestibilité.'));

  var days={},undated=0;
  photos.forEach(function(e){if(e.date) days[e.date]=1; else undated++;});
  var dl=Object.keys(days).sort(),mc=[];
  dl.forEach(function(d){var m=parseInt(d.slice(5,7),10);mc[m]=(mc[m]||0)+1;});
  body.appendChild(el('h3','📅 Mois de cueillette'));
  var row=el('div',null,'fmon'),L='JFMAMJJASOND';
  for(var m=1;m<=12;m++){
    var c=el('div',null,'fm');
    c.appendChild(el('small',L.charAt(m-1)));
    c.appendChild(el('b',mc[m]?String(mc[m]):'·'));
    if(mc[m]){
      c.style.background='rgba(91,58,30,'+Math.min(0.9,0.2+0.15*mc[m])+')';
      if(mc[m]>=3) c.style.color='#fff';
    }
    row.appendChild(c);
  }
  body.appendChild(row);
  var txt=dl.length?('Photographiée sur '+dl.length+' jour(s), de '+dl[0].slice(0,4)+' à '+dl[dl.length-1].slice(0,4)+'.'):'Aucune date connue.';
  if(undated) txt+=' '+undated+' photo(s) sans date.';
  body.appendChild(el('small',txt));

  body.appendChild(el('h3','🖼️ Photos'));
  var grid=el('div',null,'fgrid');
  body.appendChild(grid);
  photos.forEach(function(e){
    var im=document.createElement('img');
    im.alt=name;
    grid.appendChild(im);
    rget('items',e.id).then(function(it){
      if(tok!==token||!it||!it.thumb) return;
      im.onload=function(){URL.revokeObjectURL(im.src);};
      im.src=URL.createObjectURL(it.thumb);
      im.onclick=function(){
        if(window.refView) window.refView(e,it.photo,name);
      };
    }).catch(function(){});
  });

  window.ficheHooks.forEach(function(h){
    try{h(name,photos,body,function(){return tok===token;});}catch(x){}
  });
}

window.ficheOpen=function(name){
  loadIndex().then(function(){showFiche(name);});
};

var rt=g('refTab');
if(rt){
  var b=el('button','📖 Fiches par espèce','act');
  b.onclick=function(){loadIndex().then(showList);};
  rt.insertBefore(b,rt.firstChild);
}
})();
