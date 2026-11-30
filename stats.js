(function(){
var data=[],esp={};
function g(id){return document.getElementById(id);}
function el(t,txt,cls){var e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;}

var st=document.createElement('style');
st.textContent=
'#statsTab h3{margin:16px 0 6px}'+
'#stSum span{display:inline-block;background:#fff;border-radius:8px;padding:6px 10px;margin:0 6px 6px 0}'+
'.fbar{background:#fff;border-radius:6px;margin-bottom:4px;position:relative;overflow:hidden}'+
'.fbar i{position:absolute;left:0;top:0;bottom:0;background:#e3c9a8}'+
'.fbar b{position:relative;display:block;padding:6px 8px;font-size:.9em;font-weight:600}'+
'#stCalBox{overflow-x:auto;margin-top:8px}'+
'#stCalBox table{border-collapse:collapse;font-size:.85em}'+
'#stCalBox th,#stCalBox td{padding:4px 0;min-width:26px;text-align:center;border:1px solid #ddd}'+
'#stCalBox td.n{position:sticky;left:0;background:#fff;text-align:left;padding:4px 6px;min-width:130px;max-width:130px;font-style:italic}'+
'#stCalBox tr.tot td{font-weight:700}';
document.head.appendChild(st);

var nb=el('button','📊 Stats');
nb.setAttribute('data-s','statsTab');
nb.onclick=function(){show('statsTab');};
document.querySelector('nav').appendChild(nb);

var sec=document.createElement('section');
sec.id='statsTab';sec.hidden=true;
sec.innerHTML=
'<h3>📊 Tableau de bord</h3><div id="stSum"></div>'+
'<h3>Photos par famille</h3><div id="stFam"></div>'+
'<details id="stOne"><summary>Espèces avec une seule photo</summary><div id="stOneList"></div></details>'+
'<h3>📅 Calendrier de saison</h3>'+
'<small>Chiffre = nombre de jours de cueillette distincts, par mois (1 = janvier … 12 = décembre).</small>'+
'<input id="stSearch" placeholder="🔍 Chercher une espèce">'+
'<div id="stCalBox"></div><p id="stMsg"></p>';
document.body.insertBefore(sec,document.getElementById('lightbox'));

function load(){
  return new Promise(function(res){
    var r=indexedDB.open('champi-ref',1);
    r.onupgradeneeded=function(){
      r.result.createObjectStore('items',{keyPath:'id'});
      r.result.createObjectStore('meta');
    };
    r.onsuccess=function(){
      var db=r.result;
      try{
        var q=db.transaction('meta','readonly').objectStore('meta').get('index');
        q.onsuccess=function(){data=q.result||[];db.close();res();};
        q.onerror=function(){db.close();res();};
      }catch(e){db.close();res();}
    };
    r.onerror=function(){res();};
  });
}

function month(d){return parseInt(d.slice(5,7),10);}

function renderAll(){
  var fam={},genres={},withDate=0;
  esp={};
  data.forEach(function(e){
    var f=e.famille||'Non classé';
    fam[f]=fam[f]||{n:0,sp:{}};
    fam[f].n++;
    if(e.genre) genres[e.genre]=1;
    if(e.date) withDate++;
    if(e.espece){
      fam[f].sp[e.espece]=1;
      esp[e.espece]=esp[e.espece]||{n:0,days:{}};
      esp[e.espece].n++;
      if(e.date) esp[e.espece].days[e.date]=1;
    }
  });
  var names=Object.keys(esp);
  var sum=g('stSum');sum.innerHTML='';
  [data.length+' photos',Object.keys(fam).length+' familles',Object.keys(genres).length+' genres',
   names.length+' espèces',withDate+' avec date',(data.length-withDate)+' sans date'
  ].forEach(function(t){sum.appendChild(el('span',t));});

  var fl=Object.keys(fam).sort(function(a,b){return fam[b].n-fam[a].n;});
  var max=fam[fl[0]]?fam[fl[0]].n:1;
  var fb=g('stFam');fb.innerHTML='';
  fl.forEach(function(f){
    var d=el('div',null,'fbar');
    var i=document.createElement('i');i.style.width=Math.round(100*fam[f].n/max)+'%';
    d.appendChild(i);
    d.appendChild(el('b',f+' · '+Object.keys(fam[f].sp).length+' esp. · '+fam[f].n+' photo(s)'));
    fb.appendChild(d);
  });

  var one=names.filter(function(n){return esp[n].n===1;}).sort(function(a,b){return a.localeCompare(b,'fr');});
  g('stOne').querySelector('summary').textContent='Espèces avec une seule photo ('+one.length+')';
  var ol=g('stOneList');ol.innerHTML='';
  one.forEach(function(n){ol.appendChild(el('small',n));});

  renderCal(withDate);
}

function renderCal(withDate){
  var q=g('stSearch').value.toLowerCase().trim();
  var all=Object.keys(esp).sort(function(a,b){return a.localeCompare(b,'fr');});
  var list=all.filter(function(n){return !q||n.toLowerCase().indexOf(q)!==-1;});
  var tot=[],allDays={};
  data.forEach(function(e){if(e.date&&e.espece) allDays[e.date]=1;});
  Object.keys(allDays).forEach(function(d){var m=month(d);tot[m]=(tot[m]||0)+1;});

  var t=document.createElement('table');
  var h=document.createElement('tr');
  h.appendChild(el('th','Espèce'));
  for(var m=1;m<=12;m++) h.appendChild(el('th',String(m)));
  t.appendChild(h);

  function row(name,counts,cls){
    var r=document.createElement('tr');
    if(cls) r.className=cls;
    r.appendChild(el('td',name,'n'));
    for(var m=1;m<=12;m++){
      var c=counts[m]||0,td=el('td',c?String(c):'');
      if(c){
        td.style.background='rgba(91,58,30,'+Math.min(0.9,0.2+0.15*c)+')';
        td.style.color=c>=3?'#fff':'#222';
      }
      r.appendChild(td);
    }
    t.appendChild(r);
  }
  row('Toutes espèces',tot,'tot');
  list.forEach(function(n){
    var c=[];
    Object.keys(esp[n].days).forEach(function(d){var m=month(d);c[m]=(c[m]||0)+1;});
    row(n,c);
  });
  var box=g('stCalBox');box.innerHTML='';box.appendChild(t);
  var undated=data.filter(function(e){return !e.date;}).length;
  g('stMsg').textContent=list.length+' espèce(s) affichée(s). '+undated+' photo(s) sans date, non comptées dans le calendrier.';
}

g('stSearch').addEventListener('input',function(){renderCal();});

var oldShow=show;
show=function(id,fromHistory){
  oldShow(id,fromHistory);
  if(id==='statsTab') load().then(renderAll);
};
})();
