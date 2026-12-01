(function(){
if(!window.ficheHooks) return;
var ndb=null;
function el(t,txt,cls){var e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;}
function openN(){
  if(ndb) return Promise.resolve();
  return new Promise(function(res,rej){
    var r=indexedDB.open('champi-notes',1);
    r.onupgradeneeded=function(){r.result.createObjectStore('n');};
    r.onsuccess=function(){ndb=r.result;res();};
    r.onerror=function(){rej(r.error);};
  });
}
function getN(k){
  return new Promise(function(res,rej){
    var q=ndb.transaction('n','readonly').objectStore('n').get(k);
    q.onsuccess=function(){res(q.result);};
    q.onerror=function(){rej(q.error);};
  });
}
function putN(k,v){
  return new Promise(function(res,rej){
    var t=ndb.transaction('n','readwrite'),s=t.objectStore('n');
    if(v) s.put(v,k); else s.delete(k);
    t.oncomplete=function(){res();};
    t.onerror=t.onabort=function(){rej(t.error);};
  });
}

window.ficheHooks.push(function(name,photos,body,alive){
  var sGen=el('div'),sNotes=el('div'),sJ=el('div');
  body.appendChild(sGen);body.appendChild(sNotes);body.appendChild(sJ);

  sGen.appendChild(el('h3','📝 Ma note sur l\'espèce'));
  var ta=document.createElement('textarea');
  ta.rows=5;ta.placeholder='Odeur, confusions possibles, habitat…';
  var sv=el('button','💾 Enregistrer la note','act');
  sGen.appendChild(ta);sGen.appendChild(sv);
  var key='esp:'+name;
  openN().then(function(){return getN(key);}).then(function(v){
    if(alive()) ta.value=v||'';
  }).catch(function(){});
  sv.onclick=function(){
    openN().then(function(){return putN(key,ta.value.trim());})
      .then(function(){toast('Note enregistrée ✅');})
      .catch(function(){alert('Note non enregistrée.');});
  };

  sNotes.appendChild(el('h3','🗒️ Notes de mes photos'));
  openN().then(function(){
    return Promise.all(photos.map(function(e){
      var k=e.src||('id'+e.id);
      return getN(k).then(function(v){return [e,v];});
    }));
  }).then(function(r){
    if(!alive()) return;
    var n=0;
    r.forEach(function(p){
      if(!p[1]) return;
      n++;
      var d=el('div',null,'fnote');
      d.appendChild(el('small',p[0].src||''));
      d.appendChild(el('div',p[1]));
      sNotes.appendChild(d);
    });
    if(!n) sNotes.appendChild(el('small','Aucune note sur les photos de cette espèce.'));
  }).catch(function(){});

  sJ.appendChild(el('h3','🧺 Mes trouvailles'));
  all().then(function(list){
    if(!alive()) return;
    var mine=list.filter(function(f){
      return f.species===name||f.species===name+' (annoté)';
    }).sort(function(a,b){return b.date.localeCompare(a.date);});
    if(!mine.length){
      sJ.appendChild(el('small','Aucune trouvaille du Journal sous ce nom.'));
      return;
    }
    mine.forEach(function(f){
      var d=el('div',null,'fnote');
      d.appendChild(el('b',new Date(f.date).toLocaleDateString('fr-FR')));
      if(f.habitat) d.appendChild(el('div','🌲 '+f.habitat));
      if(f.notes) d.appendChild(el('div','📝 '+f.notes));
      sJ.appendChild(d);
    });
  }).catch(function(){});
});
})();
