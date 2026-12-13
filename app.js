document.addEventListener('DOMContentLoaded', async () => {
  const AGENDAS = [
    {
      id: 'concerts-spectacles',
      label: 'Concerts, spectacles, expos, conférences',
      color: '#8c3b2b'
    },
    {
      id: 'stages-ateliers',
      label: 'Stages & ateliers (danse, cirque, théâtre, musique...)',
      color: '#235789'
    },
    {
      id: 'jeux-societe',
      label: 'Jeux de société',
      color: '#2e6f40'
    },
    {
      id: 'foires-marche-art',
      label: "Foires et marché d'art",
      color: '#9b6b18'
    }
  ];

  const fourHeroesContainer = document.getElementById('four-heroes-container');
  const colorLegendBar = document.getElementById('color-legend-bar');
  const calendarGrid = document.getElementById('calendar-grid');
  const currentMonthLabel = document.getElementById('current-month-label');
  const selectedDateTitle = document.getElementById('selected-date-title');
  const dayEventsList = document.getElementById('day-events-list');
  const subagendasGrid = document.getElementById('subagendas-grid');
  const archiveGrid = document.getElementById('archive-grid');

  let events = [];
  let subagendas = [];
  let activeAgendaFilter = 'all';

  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let displayedYear = now.getFullYear();
  let displayedMonth = now.getMonth();

  try {
    const response = await fetch('eventos.json');
    const data = await response.json();
    events = data.events || [];
    subagendas = data.subagendas || [];
  } catch (err) {
    console.error('Erreur chargement eventos.json:', err);
    fourHeroesContainer.innerHTML = '<p>Impossible de charger la programmation.</p>';
    return;
  }

  function getAgendaInfo(agendaId) {
    return AGENDAS.find(a => a.id === agendaId) || {
      id: 'concerts-spectacles',
      label: 'Agenda Culturel',
      color: '#181818'
    };
  }

  function parseDateLocal(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function formatFrenchDate(dateStr) {
    return parseDateLocal(dateStr).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  function buildGoogleCalendarUrl(ev) {
    const startClean = ev.fecha.replace(/-/g, '') + 'T' + ev.horaInicio.replace(':', '') + '00';
    const endClean = ev.fecha.replace(/-/g, '') + 'T' + ev.horaFin.replace(':', '') + '00';
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(ev.titulo)}&dates=${startClean}/${endClean}&details=${encodeURIComponent(ev.descripcion + '\n\nPlus d’infos : ' + ev.link)}&location=${encodeURIComponent(ev.lugar)}`;
  }

  const upcomingEvents = events
    .filter(ev => parseDateLocal(ev.fecha) >= todayMidnight)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  const pastEvents = events
    .filter(ev => parseDateLocal(ev.fecha) < todayMidnight)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));

  // 1. 4 HEROES DE LA SEMAINE (UN PAR AGENDA)
  function renderFourHeroes() {
    const sevenDaysLater = new Date(todayMidnight);
    sevenDaysLater.setDate(todayMidnight.getDate() + 7);

    fourHeroesContainer.innerHTML = AGENDAS.map((ag, index) => {
      const agendaUpcoming = upcomingEvents.filter(ev => ev.agenda === ag.id);
      let weekList = agendaUpcoming.filter(ev => parseDateLocal(ev.fecha) <= sevenDaysLater);

      // Si pas d'événement dans les 7 prochains jours pour cette sous-agenda, montrer les prochains à venir
      if (weekList.length === 0) {
        weekList = agendaUpcoming.slice(0, 3);
      }

      const cardsHtml = weekList.length > 0
        ? weekList.map(ev => `
            <article class="hero-card" style="--agenda-color: ${ag.color};">
              <div class="hero-card-media">
                <span class="category-tag">${ev.sousCategorie || ag.label}</span>
                <img src="${ev.imagen}" alt="${ev.titulo}" loading="lazy">
              </div>
              <div class="hero-card-body">
                <div class="event-meta">${formatFrenchDate(ev.fecha)} · ${ev.horaInicio} — ${ev.lugar}</div>
                <h4>${ev.titulo}</h4>
                <p>${ev.descripcion}</p>
                <div class="card-actions">
                  <a href="${ev.link}" target="_blank" rel="noopener" class="btn-primary">Plus d'infos</a>
                  <a href="${buildGoogleCalendarUrl(ev)}" target="_blank" rel="noopener" class="btn-secondary">+ Google Agenda</a>
                </div>
              </div>
            </article>
          `).join('')
        : `<p style="color: var(--muted); font-size: 0.9rem;">Aucun événement programmé pour le moment dans cet agenda.</p>`;

      return `
        <div class="agenda-block" style="--agenda-color: ${ag.color};">
          <div class="agenda-block-header">
            <div class="agenda-title-group">
              <span class="agenda-color-dot"></span>
              <h3>${index + 1}. ${ag.label}</h3>
            </div>
            <div class="slider-controls">
              <button class="hero-prev" data-target="carousel-${ag.id}" aria-label="Précédent">←</button>
              <button class="hero-next" data-target="carousel-${ag.id}" aria-label="Suivant">→</button>
            </div>
          </div>
          <div id="carousel-${ag.id}" class="hero-carousel">
            ${cardsHtml}
          </div>
        </div>
      `;
    }).join('');

    document.querySelectorAll('.hero-prev').forEach(btn => {
      btn.addEventListener('click', () => {
        const el = document.getElementById(btn.dataset.target);
        if (el) el.scrollBy({ left: -380, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('.hero-next').forEach(btn => {
      btn.addEventListener('click', () => {
        const el = document.getElementById(btn.dataset.target);
        if (el) el.scrollBy({ left: 380, behavior: 'smooth' });
      });
    });
  }

  // 2. LÉGENDE DES 4 COULEURS + CALENDRIER UNIQUE
  function renderLegend() {
    const allPill = `
      <button class="legend-pill ${activeAgendaFilter === 'all' ? 'active-filter' : ''}" data-filter="all">
        Toutes les agendas
      </button>
    `;

    const agendaPills = AGENDAS.map(ag => `
      <button class="legend-pill ${activeAgendaFilter === ag.id ? 'active-filter' : ''}" data-filter="${ag.id}">
        <span class="legend-swatch" style="background: ${ag.color};"></span>
        ${ag.label}
      </button>
    `).join('');

    colorLegendBar.innerHTML = allPill + agendaPills;

    colorLegendBar.querySelectorAll('.legend-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        activeAgendaFilter = pill.dataset.filter;
        renderLegend();
        renderCalendar(displayedYear, displayedMonth);
        renderInitialUpcomingList();
      });
    });
  }

  function getFilteredEvents() {
    if (activeAgendaFilter === 'all') return events;
    return events.filter(ev => ev.agenda === activeAgendaFilter);
  }

  function renderCalendar(year, month) {
    calendarGrid.innerHTML = '';
    const monthDate = new Date(year, month, 1);
    currentMonthLabel.textContent = monthDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

    let firstDayIndex = monthDate.getDay() - 1;
    if (firstDayIndex < 0) firstDayIndex = 6;

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const pool = getFilteredEvents();

    for (let i = 0; i < firstDayIndex; i++) {
      const empty = document.createElement('div');
      empty.className = 'calendar-day empty';
      calendarGrid.appendChild(empty);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayEvents = pool.filter(ev => ev.fecha === dateStr);

      // Couleurs uniques des agendas présents ce jour-là
      const uniqueColors = [...new Set(dayEvents.map(ev => getAgendaInfo(ev.agenda).color))];

      const btn = document.createElement('button');
      btn.className = 'calendar-day';
      btn.innerHTML = `
        <span>${day}</span>
        <span class="day-dots">
          ${uniqueColors.map(c => `<span class="day-dot" style="background:${c};"></span>`).join('')}
        </span>
      `;

      btn.addEventListener('click', () => {
        document.querySelectorAll('.calendar-day').forEach(el => el.classList.remove('selected'));
        btn.classList.add('selected');
        renderDayDetails(dateStr, dayEvents);
      });

      calendarGrid.appendChild(btn);
    }
  }

  function renderDayDetails(dateStr, dayEvents) {
    selectedDateTitle.textContent = formatFrenchDate(dateStr);

    if (dayEvents.length === 0) {
      dayEventsList.innerHTML = '<p style="color: var(--muted);">Aucun événement sur cette sélection à cette date.</p>';
      return;
    }

    dayEventsList.innerHTML = dayEvents.map(ev => {
      const ag = getAgendaInfo(ev.agenda);
      const isPast = parseDateLocal(ev.fecha) < todayMidnight;

      return `
        <div class="mini-event-card" style="--ev-color: ${ag.color};">
          <span class="tag">${ag.label} · ${ev.horaInicio}</span>
          <h4>${ev.titulo}</h4>
          <p>${ev.descripcion}</p>
          <p style="font-size: 0.8rem; color: var(--ink);">Lieu : ${ev.lugar}</p>
          <div class="card-actions">
            <a href="${ev.link}" target="_blank" rel="noopener" class="btn-primary">Plus d'infos</a>
            ${!isPast
              ? `<a href="${buildGoogleCalendarUrl(ev)}" target="_blank" rel="noopener" class="btn-secondary">+ Google Agenda</a>`
              : `<span class="missed-stamp" style="position:static;">T'as perdu cet événement</span>`
            }
          </div>
        </div>
      `;
    }).join('');
  }

  function renderInitialUpcomingList() {
    selectedDateTitle.textContent = 'Prochains rendez-vous';
    const list = upcomingEvents
      .filter(ev => activeAgendaFilter === 'all' || ev.agenda === activeAgendaFilter)
      .slice(0, 4);

    if (list.length === 0) {
      dayEventsList.innerHTML = '<p style="color: var(--muted);">Aucun événement à venir pour ce filtre.</p>';
      return;
    }

    dayEventsList.innerHTML = list.map(ev => {
      const ag = getAgendaInfo(ev.agenda);
      return `
        <div class="mini-event-card" style="--ev-color: ${ag.color};">
          <span class="tag">${ag.label} · ${formatFrenchDate(ev.fecha)}</span>
          <h4>${ev.titulo}</h4>
          <p>${ev.descripcion}</p>
          <div class="card-actions">
            <a href="${ev.link}" target="_blank" rel="noopener" class="btn-primary">Détails</a>
            <a href="${buildGoogleCalendarUrl(ev)}" target="_blank" rel="noopener" class="btn-secondary">+ Google Agenda</a>
          </div>
        </div>
      `;
    }).join('');
  }

  document.getElementById('prev-month').addEventListener('click', () => {
    displayedMonth--;
    if (displayedMonth < 0) {
      displayedMonth = 11;
      displayedYear--;
    }
    renderCalendar(displayedYear, displayedMonth);
  });

  document.getElementById('next-month').addEventListener('click', () => {
    displayedMonth++;
    if (displayedMonth > 11) {
      displayedMonth = 0;
      displayedYear++;
    }
    renderCalendar(displayedYear, displayedMonth);
  });

  // 3. SOUS-AGENDAS LIÉES (COVOITURAGE, BLABLA ZONE, ETC.)
  function renderSubagendas() {
    subagendasGrid.innerHTML = subagendas.map(sub => `
      <article class="subagenda-card">
        <div>
          <span class="subagenda-badge">Espace lié</span>
          <h3>${sub.titre}</h3>
          <p>${sub.description}</p>
        </div>
        <div>
          <a href="${sub.link}" target="_blank" rel="noopener" class="btn-secondary">${sub.cta || 'Accéder'}</a>
        </div>
      </article>
    `).join('');
  }

  // 4. ARCHIVES ("T'as perdu cet événement" + image masquée > 30 jours)
  function renderArchives() {
    if (pastEvents.length === 0) {
      archiveGrid.innerHTML = '<p style="color: var(--muted);">Aucun événement passé pour le moment.</p>';
      return;
    }

    archiveGrid.innerHTML = pastEvents.map(ev => {
      const ag = getAgendaInfo(ev.agenda);
      const diffDays = Math.floor((todayMidnight - parseDateLocal(ev.fecha)) / (1000 * 60 * 60 * 24));
      const imageExpired = diffDays > 30 || !ev.imagen;

      return `
        <article class="archive-card">
          <div class="archive-media">
            ${imageExpired
              ? `<div class="archive-placeholder">Visuel archivé (+30 jours)</div>`
              : `<img src="${ev.imagen}" alt="${ev.titulo}" loading="lazy">`
            }
            <span class="missed-stamp">T'as perdu cet événement</span>
          </div>
          <div class="archive-body">
            <span style="font-size:0.72rem; color:${ag.color}; text-transform:uppercase; font-weight:500;">${ag.label} · ${formatFrenchDate(ev.fecha)}</span>
            <h3>${ev.titulo}</h3>
            <p>${ev.descripcion}</p>
            <a href="${ev.link}" target="_blank" rel="noopener" class="archive-link">Voir l'événement →</a>
          </div>
        </article>
      `;
    }).join('');
  }

  // 5. MENTIONS LÉGALES & POLITIQUE DE CONFIDENTIALITÉ
  const legalDrawer = document.getElementById('legal-drawer');
  const legalContent = document.getElementById('legal-content');
  const tabMentions = document.getElementById('tab-mentions');
  const tabPrivacy = document.getElementById('tab-privacy');

  const LEGAL_TEXTS = {
    mentions: `
      <h3>Mentions légales</h3>
      <p><strong>Éditeur de la programmation :</strong> Direction culturelle / Équipe de l'Agenda Culturel (à compléter avec vos coordonnées officielles).</p>
      <p><strong>Conception et développement web :</strong> Réalisé par [Ton Nom] — GitHub : github.com/TON_UTILISATEUR_GITHUB.</p>
      <p><strong>Hébergement :</strong> GitHub Pages (GitHub, Inc., 88 Colin P. Kelly Jr. St., San Francisco, CA 94107, États-Unis).</p>
    `,
    privacy: `
      <h3>Politique de confidentialité</h3>
      <p><strong>Données collectées :</strong> Ce site vitrine n'impose pas de création de compte aux visiteurs et ne dépose pas de cookies publicitaires.</p>
      <p><strong>Liens externes :</strong> Les boutons « + Google Agenda » ouvrent un lien vers Google Calendar avec les informations de l'événement sélectionné. Les liens vers les billetteries ou groupes de discussion renvoient vers leurs plateformes respectives.</p>
      <p><strong>Contact :</strong> Pour toute question relative aux données ou au retrait d'un contenu, contactez l'équipe éditoriale.</p>
    `
  };

  function openLegal(type) {
    legalDrawer.hidden = false;
    if (type === 'privacy') {
      tabPrivacy.classList.add('active');
      tabMentions.classList.remove('active');
      legalContent.innerHTML = LEGAL_TEXTS.privacy;
    } else {
      tabMentions.classList.add('active');
      tabPrivacy.classList.remove('active');
      legalContent.innerHTML = LEGAL_TEXTS.mentions;
    }
    legalDrawer.scrollIntoView({ behavior: 'smooth' });
  }

  document.getElementById('open-mentions').addEventListener('click', () => openLegal('mentions'));
  document.getElementById('open-privacy').addEventListener('click', () => openLegal('privacy'));
  tabMentions.addEventListener('click', () => openLegal('mentions'));
  tabPrivacy.addEventListener('click', () => openLegal('privacy'));
  document.getElementById('close-legal').addEventListener('click', () => {
    legalDrawer.hidden = true;
  });

  // Initialisation
  renderFourHeroes();
  renderLegend();
  renderCalendar(displayedYear, displayedMonth);
  renderInitialUpcomingList();
  renderSubagendas();
  renderArchives();
});