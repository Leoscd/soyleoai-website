// Landing de recursos — rellena la página con los datos de recursos.json
// y maneja el formulario de 3 pasos. No hace falta tocarlo para agregar un recurso.
(async () => {
  const slug = location.pathname.replace(/\/+$/, '').split('/').pop();
  let recurso;
  try {
    const catalogo = await (await fetch('/recursos/recursos.json', { cache: 'no-cache' })).json();
    recurso = catalogo.find(r => r.slug === slug);
  } catch (e) { console.error(e); }
  if (!recurso) { location.replace('/recursos'); return; }

  // ---- contenido de la página ----
  const gold = t => t.replace(/\*(.+?)\*/g, '<em>$1</em>');
  document.title = `${recurso.titulo.replace(/\*/g, '')} · SoyLeo AI`;
  document.querySelector('meta[name=description]').content = recurso.bajada;
  document.getElementById('eyebrow').textContent = recurso.etiqueta || 'Recurso gratuito · PDF';
  document.getElementById('titulo').innerHTML = gold(recurso.titulo);
  document.getElementById('bajada').innerHTML = gold(recurso.bajada);
  document.getElementById('bullets').innerHTML = recurso.bullets.map(b => `<li>${b}</li>`).join('');
  const url = `https://soyleoai.com/recursos/${recurso.slug}`;
  // Las páginas generadas por nuevo-recurso.py ya traen estas etiquetas en el HTML
  if (!document.querySelector('link[rel=canonical]')) document.head.insertAdjacentHTML('beforeend',
    `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">` +
    `<meta property="og:title" content="${recurso.titulo.replace(/\*/g, '')}">` +
    `<meta property="og:description" content="${recurso.bajada.replace(/\*/g, '')}">`);
  const archivo = recurso.archivo || recurso.pdf;
  window.CONFIG.PDF_URL = archivo;
  const formato = recurso.formato || 'PDF';
  document.querySelector('.jump').textContent = `Quiero ${recurso.formato === 'ZIP' ? 'la herramienta' : 'el recurso'} gratis ↓`;
  document.getElementById('dl').textContent = `Descargar (${formato})`;

  // En GA4: clics en "Descargar" por recurso (no cuenta las bajadas desde el email)
  document.getElementById('dl').addEventListener('click', () => {
    if (window.gtag) gtag('event', 'descarga_recurso', { recurso: recurso.slug, formato });
  });

  const form = document.getElementById('lead');
  form.elements.recurso.value = recurso.slug;
  // Primer interacción con el formulario = empezó el paso 1
  form.addEventListener('focusin', () => {
    if (window.gtag) gtag('event', 'form_paso', { paso: 1, recurso: recurso.slug });
  }, { once: true });
  form.insertAdjacentHTML('beforeend',
    `<input type="hidden" name="titulo" value="${recurso.titulo.replace(/\*/g, '')}">` +
    `<input type="hidden" name="archivo" value="${archivo}">`);
  const steps = [...form.querySelectorAll('.step')];
  const bars = [...document.querySelectorAll('.progress span')];
  const back = document.getElementById('back'), next = document.getElementById('next');
  let cur = 0;

  // UTM / fbclid
  const qs = new URLSearchParams(location.search);
  ['utm_source','utm_medium','utm_campaign','utm_content','fbclid'].forEach(k => {
    if (qs.get(k)) form.elements[k].value = qs.get(k);
  });

  // Preguntas condicionales de inversión
  const qCap = document.getElementById('qCap'), qSis = document.getElementById('qSis');
  form.querySelectorAll('input[name=preferencia]').forEach(r => r.addEventListener('change', () => {
    const v = r.value;
    qCap.classList.toggle('hidden', v === 'Contratarlos armados');
    qSis.classList.toggle('hidden', v === 'Aprender a armarlos');
  }));

  // Máximo 3 tareas
  const dolor = [...form.querySelectorAll('input[name=dolor]')];
  dolor.forEach(c => c.addEventListener('change', () => {
    const n = dolor.filter(x => x.checked).length;
    dolor.forEach(x => { if (!x.checked) x.disabled = n >= 3; x.nextElementSibling.style.opacity = x.disabled ? .4 : 1; });
  }));

  // Al elegir el país, el WhatsApp arranca con su código (si todavía no escribieron un número)
  const CODIGOS = {
    'Argentina': '+54 9 ', 'México': '+52 ', 'Colombia': '+57 ', 'Chile': '+56 ', 'Perú': '+51 ', 'Uruguay': '+598 ',
    'Paraguay': '+595 ', 'Bolivia': '+591 ', 'Ecuador': '+593 ', 'Venezuela': '+58 ', 'Costa Rica': '+506 ',
    'Panamá': '+507 ', 'Guatemala': '+502 ', 'República Dominicana': '+1 ', 'España': '+34 ', 'Estados Unidos': '+1 ', 'Otro': '+'
  };
  const wa = form.elements.whatsapp;
  form.elements.pais.addEventListener('change', e => {
    const actual = wa.value.trim();
    if (!actual || Object.values(CODIGOS).some(c => c.trim() === actual)) wa.value = CODIGOS[e.target.value] || '';
  });

  // Si pegan el número completo detrás del código que ya estaba, queda solo el que pegaron
  wa.addEventListener('blur', () => { if (wa.value.lastIndexOf('+') > 0) wa.value = wa.value.slice(wa.value.lastIndexOf('+')); });

  // Además de no estar vacíos, estos datos tienen que servir para contactar a la persona
  const MAL_ESCRITOS = /@(gmai|gmial|gmal|gamil|gnail|hitmail|hotmial|hotmai|homail|outlok|outloo|yaho|yahooo)\.|@(gmail|hotmail|outlook|icloud)\.(con|co|cm|om|comm)$/i;
  const REGLAS = {
    nombre: v => /\S{2,}\s+\S+/.test(v),
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && !MAL_ESCRITOS.test(v),
    whatsapp: v => {
      const n = v.replace(/^00/, '+').replace(/[\s().-]/g, '');
      return /^\+[1-9]\d{9,14}$/.test(n) && !/(\d)\1{6}/.test(n);
    }
  };

  function validate(step) {
    let ok = true;
    step.querySelectorAll('.field').forEach(f => {
      if (f.classList.contains('hidden')) return;
      let valid = true;
      const input = f.querySelector('input[required], select[required]');
      if (input) { const v = input.value.trim(); valid = v !== '' && (!REGLAS[input.name] || REGLAS[input.name](v)); }
      if (f.dataset.radio) valid = !!f.querySelector('input:checked');
      if (f.dataset.check) { const n = f.querySelectorAll('input:checked').length; valid = n >= 1 && n <= 3; }
      if ('consent' in f.dataset) valid = document.getElementById('consent').checked;
      f.classList.toggle('invalid', !valid);
      if (!valid && ok) { ok = false; f.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });
    return ok;
  }
  // Con 'input' y no 'change': así el error se va al escribir y no al salir del campo, que corría
  // el botón justo cuando lo estaban tocando y se perdía el clic
  form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f) f.classList.remove('invalid'); });

  function show(i) {
    steps[cur].classList.remove('active');
    cur = i;
    steps[cur].classList.add('active');
    bars.forEach((b, j) => b.classList.toggle('on', j <= cur));
    document.getElementById('stepLabel').textContent = `Paso ${cur + 1} de ${steps.length}`;
    back.classList.toggle('hidden', cur === 0);
    next.textContent = cur === steps.length - 1 ? 'Descargar' : 'Continuar';
    // En GA4: cuánta gente llega a cada paso (para ver dónde abandonan)
    if (window.gtag) gtag('event', 'form_paso', { paso: cur + 1, recurso: recurso.slug });
    form.closest('.card').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  back.addEventListener('click', () => show(cur - 1));

  function collect() {
    const data = {};
    new FormData(form).forEach((v, k) => { data[k] = data[k] ? data[k] + ' | ' + v : v; });
    if (qCap.classList.contains('hidden')) delete data.inversion_capacitacion;
    if (qSis.classList.contains('hidden')) delete data.inversion_sistema;
    data.pagina = location.href.split('?')[0];
    return data;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validate(steps[cur])) return;
    if (cur < steps.length - 1) {
      if (cur === 0 && window.fbq) fbq('trackCustom', 'LeadPaso1');
      return show(cur + 1);
    }
    const data = collect();
    if (data.website) return; // bot
    const errEnvio = document.getElementById('errEnvio');
    errEnvio.classList.add('hidden');
    next.disabled = true; next.textContent = 'Enviando…';
    try {
      if (window.CONFIG.ENDPOINT) {
        await fetch(window.CONFIG.ENDPOINT, {
          method: 'POST', mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(data)
        });
      } else {
        console.warn('Sin ENDPOINT configurado. Datos:', data);
      }
    } catch (err) {
      // Sin datos guardados no hay descarga: se queda en el formulario para reintentar
      console.error(err);
      next.disabled = false; next.textContent = 'Descargar';
      errEnvio.classList.remove('hidden');
      return;
    }
    if (window.fbq) fbq('track', 'Lead', {
      content_name: 'guia-skill-presupuestos',
      preferencia: data.preferencia, perfil: data.perfil, pais: data.pais,
      inversion_sistema: data.inversion_sistema || '', inversion_capacitacion: data.inversion_capacitacion || ''
    });
    if (window.gtag) gtag('event', 'generate_lead', { lead_source: 'guia-skill-presupuestos', preferencia: data.preferencia || '' });
    form.classList.add('hidden');
    document.getElementById('doneName').textContent = (data.nombre || '').split(' ')[0];
    document.getElementById('dl').href = window.CONFIG.PDF_URL;
    document.getElementById('done').classList.remove('hidden');
  });
})();
