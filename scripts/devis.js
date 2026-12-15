(function () {
  'use strict';
  var form = document.getElementById('quote-form');
  if (!form) return;

  var offers = {
    sans: 'Nettoyage intérieur complet sans shampouinage (70 € hors déplacement)',
    avec: 'Nettoyage intérieur complet avec shampouinage (100 € hors déplacement)'
  };
  var car = form.elements.namedItem('car');
  var town = form.elements.namedItem('town');
  var date = form.elements.namedItem('day');
  var query = new URLSearchParams(location.search);
  var preferredCity = query.get('ville');
  if (preferredCity) town.value = preferredCity.trim().slice(0, 80);
  var preferredOffer = query.get('formule');
  if (preferredOffer === 'sans' || preferredOffer === 'avec') {
    form.querySelector('input[value="' + preferredOffer + '"]').checked = true;
  }

  var parisISO = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  var labels = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  function weekendDates(now) {
    var parts = {};
    parisISO.formatToParts(now).forEach(function (part) { parts[part.type] = part.value; });
    var first = Date.UTC(+parts.year, +parts.month - 1, +parts.day);
    var choices = new Map();
    for (var offset = 0; offset < 56; offset++) {
      var day = new Date(first + offset * 86400000);
      if (day.getUTCDay() === 6 || day.getUTCDay() === 0) {
        choices.set(day.toISOString().slice(0, 10), labels.format(day));
      }
    }
    return choices;
  }

  function displayDates(choices) {
    while (date.options.length > 1) date.remove(1);
    choices.forEach(function (label, iso) { date.add(new Option(label, iso)); });
  }

  [car, town, date].forEach(function (field) {
    field.addEventListener('input', function () { field.setCustomValidity(''); });
  });
  displayDates(weekendDates(new Date()));

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var values = new FormData(form);
    var model = String(values.get('car') || '').trim();
    var city = String(values.get('town') || '').trim();
    var condition = String(values.get('condition') || '').trim();
    if (!city || !model) {
      var empty = city ? car : town;
      empty.setCustomValidity(city ? 'Indiquez le modèle de votre voiture.' : 'Indiquez votre commune.');
      empty.reportValidity();
      return;
    }
    var choices = weekendDates(new Date());
    var day = choices.get(values.get('day'));
    if (!day) {
      displayDates(choices);
      date.setCustomValidity('Choisissez une date de week-end à venir.');
      date.reportValidity();
      return;
    }
    var offer = offers[values.get('offer')];
    if (!offer || !form.reportValidity()) return;

    var message = [
      'Bonjour Karnett, je souhaite un devis pour un nettoyage intérieur.',
      'Formule : ' + offer,
      'Commune : ' + city + ' (' + values.get('postcode') + ')',
      'Véhicule : ' + model,
      'Date souhaitée : ' + day,
      'Prise électrique accessible : ' + values.get('outlet'),
      'État de l’intérieur : ' + (condition || 'non précisé'),
      'Photos à joindre avant l’envoi : sièges, tapis et coffre ; gros plan des zones très sales.',
      'Pouvez-vous me confirmer le créneau, les frais de déplacement et le total ?'
    ].join('\n');

    var link = document.createElement('a');
    link.href = 'https://wa.me/33782107303?text=' + encodeURIComponent(message);
    link.hidden = true;
    document.body.appendChild(link);
    // Keep consent-aware tracking on the click; do not include form fields in analytics.
    link.click();
    link.remove();
  });

  form.hidden = false;
})();
