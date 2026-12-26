// Le bouton Retour ferme d'abord la fenêtre ouverte par-dessus l'écran
(function(){
  function clic(id){ return function(){ document.getElementById(id).click(); }; }
  // De la fenêtre la plus au-dessus à la plus en dessous
  var fenetres = [
    ['eform', clic('efCancel')],
    ['annot', clic('aClose')],
    ['nview', clic('nClose')],
    ['fiche', clic('fClose')],
    ['lightbox', function(){ closeLightbox(); }],
    ['compare', clic('cmpOther')]
  ];
  window.addEventListener('popstate', function(e){
    for (var i = 0; i < fenetres.length; i++) {
      var el = document.getElementById(fenetres[i][0]);
      if (el && getComputedStyle(el).display !== 'none') {
        e.stopImmediatePropagation();       // on ne change pas d'écran
        var ecran = document.querySelector('section:not([hidden])').id;
        history.pushState({id: ecran}, ''); // on remet l'écran actuel dans l'historique
        fenetres[i][1]();
        return;
      }
    }
  }, true);
})();
