(function () {
  'use strict';
  var form = document.getElementById('quote-form');
  if (!form) return;

  var offers = {
    sans: 'Nettoyage intérieur complet sans shampouinage (70 € hors déplacement)',
    avec: 'Nettoyage intérieur complet avec shampouinage (100 € hors déplacement)'
  };
  var car = form.elements.namedItem('car');

  car.addEventListener('input', function () {
    car.setCustomValidity('');
  });

  document.querySelectorAll('[data-quote-offer]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var radio = form.querySelector('input[name="offer"][value="' + link.dataset.quoteOffer + '"]');
      if (radio) radio.checked = true;
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var values = new FormData(form);
    var model = String(values.get('car') || '').trim();
    if (!model) {
      car.setCustomValidity('Indiquez le modèle de votre voiture.');
      car.reportValidity();
      return;
    }

    var offer = offers[values.get('offer')];
    if (!offer || !form.reportValidity()) return;

    var message = [
      'Bonjour Karnett, je souhaite un devis pour un nettoyage intérieur.',
      'Formule : ' + offer,
      'Code postal : ' + values.get('postcode'),
      'Véhicule : ' + model,
      'Jour souhaité : ' + values.get('day'),
      'Prise électrique accessible : ' + values.get('outlet'),
      'Pouvez-vous me confirmer les frais de déplacement et le total ?'
    ].join('\n');

    var link = document.createElement('a');
    link.href = 'https://wa.me/33782107303?text=' + encodeURIComponent(message);
    link.hidden = true;
    document.body.appendChild(link);
    // Let the existing consent-aware contact tracking see the click, not the form values.
    link.click();
    link.remove();
  });

  form.hidden = false;
})();
