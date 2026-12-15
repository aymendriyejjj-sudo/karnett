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
  var service = form.elements.namedItem('service');
  var furniture = {
    canape: { label: 'Canapé en tissu', count: 'Nombre de places' },
    fauteuil: { label: 'Fauteuil ou autre assise en tissu', count: 'Nombre de pièces' }
  };
  var requestedService = query.get('service');
  if (requestedService === 'canape' || requestedService === 'fauteuil') service.value = requestedService;

  function showField(control, wrapperId, visible) {
    control.disabled = !visible;
    document.getElementById(wrapperId).hidden = !visible;
  }

  function adaptService() {
    var isCar = service.value === 'auto';
    var offerGroup = document.getElementById('quote-auto-offers');
    offerGroup.hidden = offerGroup.disabled = !isCar;
    document.getElementById('quote-car-note').hidden = !isCar;
    document.getElementById('quote-furniture-prices').hidden = isCar;
    document.getElementById('quote-canape-prices').hidden = service.value !== 'canape';
    document.getElementById('quote-fauteuil-prices').hidden = service.value !== 'fauteuil';
    showField(car, 'quote-car-label', isCar);
    showField(form.elements.namedItem('count'), 'quote-count-label', !isCar);
    showField(form.elements.namedItem('material'), 'quote-material-label', !isCar);
    if (!isCar) document.getElementById('quote-count-caption').textContent = furniture[service.value].count;
    document.getElementById('quote-condition-caption').textContent = isCar ? 'État de l’intérieur (facultatif)' : 'État du tissu (facultatif)';
    form.elements.namedItem('condition').placeholder = isCar ? 'Ex. tapis très boueux, sièges tachés' : 'Ex. tache sur une assise';
  }

  service.addEventListener('change', adaptService);
  adaptService();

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
    var isCar = service.value === 'auto';
    var model = String(values.get('car') || '').trim();
    var city = String(values.get('town') || '').trim();
    var condition = String(values.get('condition') || '').trim();
    if (!city || (isCar && !model)) {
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
    if (!form.reportValidity()) return;
    var lines = ['Bonjour Karnett, je souhaite un devis.'];
    if (isCar) {
      var offer = offers[values.get('offer')];
      if (!offer) return;
      lines.push('Formule : ' + offer, 'Véhicule : ' + model);
    } else {
      var item = furniture[service.value];
      lines.push('Prestation : shampouinage de mobilier en tissu', 'Mobilier : ' + item.label,
        item.count + ' : ' + values.get('count'),
        'Revêtement : ' + (String(values.get('material') || '').trim() || 'non précisé'));
    }
    lines.push(
      'Commune : ' + city + ' (' + values.get('postcode') + ')',
      'Date souhaitée : ' + day,
      'Prise électrique accessible : ' + values.get('outlet'),
      (isCar ? 'État de l’intérieur : ' : 'État du tissu : ') + (condition || 'non précisé'),
      isCar ? 'Photos à joindre avant l’envoi : sièges, tapis et coffre ; gros plan des zones très sales.'
        : 'Photos à joindre avant l’envoi : mobilier entier, gros plan des taches et étiquette d’entretien si disponible.',
      'Pouvez-vous me confirmer le créneau, les frais de déplacement et le total ?'
    );
    var message = lines.join('\n');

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
