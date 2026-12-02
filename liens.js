(function(){
var cur=null;
function g(id){return document.getElementById(id);}

function myco(name){
  if(!name) return toast('Aucun nom à chercher');
  try{
    if(navigator.clipboard) navigator.clipboard.writeText(name).catch(function(){});
  }catch(x){}
  toast('Nom copié : '+name+'. Collez-le dans la recherche MycoDB.');
  window.open('https://mycodb.fr/quicksearch.php','_blank','noopener');
}

// Boutons dans la visionneuse avec note
var oldView=window.refView;
var nv=g('nview');
if(oldView&&nv){
  window.refView=function(e){cur=e;return oldView.apply(this,arguments);};
  var bar=document.createElement('div');
  bar.className='bar';
  var bf=document.createElement('button');
  bf.textContent='📖 Fiche';
  var bm=document.createElement('button');
  bm.textContent='🌐 MycoDB';
  bar.appendChild(bf);
  bar.appendChild(bm);
  nv.insertBefore(bar,nv.querySelector('.bar'));
  bf.onclick=function(){
    var n=cur&&cur.espece;
    if(!n) return toast('Pas de fiche : espèce non précisée');
    g('nClose').click();
    if(window.ficheOpen) window.ficheOpen(n);
  };
  bm.onclick=function(){
    myco(cur&&(cur.espece||cur.genre||cur.famille));
  };
}

// Bouton en bas de chaque fiche
if(window.ficheHooks){
  window.ficheHooks.push(function(name,photos,body,alive){
    var b=document.createElement('button');
    b.className='act sec';
    b.textContent='🌐 Chercher sur MycoDB';
    b.onclick=function(){myco(name);};
    body.appendChild(b);
  });
}
})();
