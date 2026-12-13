document.addEventListener('DOMContentLoaded', async () => {
  const heroCarousel = document.getElementById('hero-carousel');
  const calendarGrid = document.getElementById('calendar-grid');
  const currentMonthLabel = document.getElementById('current-month-label');
  const selectedDateTitle = document.getElementById('selected-date-title');
  const dayEventsList = document.getElementById('day-events-list');
  const archiveGrid = document.getElementById('archive-grid');

  let events = [];
  let currentDate = new Date(); // Date réelle du navigateur
  let displayedYear = currentDate.getFullYear();
  let displayedMonth = currentDate.getMonth();

  // Normaliser "aujourd'hui" à minuit pour comparer les jours proprement
  const todayMidnight = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());

  // Charger les données depuis eventos.json
  try {
    const response = await fetch('eventos.json');
    events = await response.json();
  } catch (error) {
    console.error('Erreur lors du chargement de eventos.json:', error);
    heroCarousel.innerHTML = '<p>Impossible de charger la programmation.</p>';
    return;
  }

  // Générer le lien Google Agenda sans API ni serveur
  function buildGoogleCalendarUrl(ev) {
    const startClean = ev.fecha.replace(/-/g, '') + 'T' + ev.horaInicio.replace(':', '') + '00';
    const endClean = ev.fecha.replace(/-/g, '') + 'T' + ev.horaFin.replace(':', '') + '00';
    const text = encodeURIComponent(ev.titulo);
    const details = encodeURIComponent(`${ev.descripcion}\n\nPlus d'informations : ${ev.link}`);
    const location = encodeURIComponent(ev.lugar);

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${startClean}/${endClean}&details=${details}&location=${location}`;
  }

  // Formater la date en français (ex: "vendredi 18 décembre 2026")
  function formatFrenchDate(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    return dateObj.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  // Séparer événements à venir et événements passés
  const upcomingEvents = [];
  const pastEvents = [];

  events.forEach(ev => {
    const [y, m, d] = ev.fecha.split('-').map(Number);
    const evDate = new Date(y, m - 1, d);
    if (evDate >= todayMidnight) {
      upcomingEvents.push(ev);
    } else {
      pastEvents.push(ev);
    }
  });

  // Trier par date croissante pour le futur, décroissante pour les archives
  upcomingEvents.sort((a, b) => a.fecha.localeCompare(b.fecha));
  pastEvents.sort((a, b) => b.fecha.localeCompare(a.fecha));

  // 1. REMPLIR LE HERO (Événements de la semaine ou prochains événements)
  function renderHero() {
    const sevenDaysLater = new Date(todayMidnight);
    sevenDaysLater.setDate(todayMidnight.getDate() + 7);

    let weekEvents = upcomingEvents.filter(ev => {
      const [y, m, d] = ev.fecha.split('-').map(Number);
      const evDate = new Date(y, m - 1, d);
      return evDate <= sevenDaysLater;
    });

    // Si moins de 2 événements dans les 7 jours, afficher les prochains à venir
    if (weekEvents.length === 0) {
      weekEvents = upcomingEvents.slice(0, 4);
    }

    if (weekEvents.length === 0) {
      heroCarousel.innerHTML = '<p>Aucun événement programmé cette semaine.</p>';
      return;
    }

    heroCarousel.innerHTML = weekEvents.map(ev => `
      <article class="hero-card">
        <div class="hero-card-media">
          <span class="category-badge">${ev.categoria}</span>
          <img src="${ev.imagen}" alt="${ev.titulo}" loading="lazy">
        </div>
        <div class="hero-card-body">
          <div class="event-meta">${formatFrenchDate(ev.fecha)} · ${ev.horaInicio} — ${ev.lugar}</div>
          <h3>${ev.titulo}</h3>
          <p>${ev.descripcion}</p>
          <div class="card-actions">
            <a href="${ev.link}" target="_blank" rel="noopener" class="btn-primary">Découvrir / Réserver</a>
            <a href="${buildGoogleCalendarUrl(ev)}" target="_blank" rel="noopener" class="btn-secondary">+ Google Agenda</a>
          </div>
        </div>
      </article>
    `).join('');
  }

  // Contrôles du carrousel Hero
  document.getElementById('prev-slide').addEventListener('click', () => {
    heroCarousel.scrollBy({ left: -450, behavior: 'smooth' });
  });
  document.getElementById('next-slide').addEventListener('click', () => {
    heroCarousel.scrollBy({ left: 450, behavior: 'smooth' });
  });

  // 2. CALENDRIER INTERACTIF
  function renderCalendar(year, month) {
    calendarGrid.innerHTML = '';
    const monthDate = new Date(year, month, 1);
    currentMonthLabel.textContent = monthDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

    // Ajuster pour que la semaine commence le lundi (0 = Lundi ... 6 = Dimanche)
    let firstDayIndex = monthDate.getDay() - 1;
    if (firstDayIndex < 0) firstDayIndex = 6;

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDayIndex; i++) {
      const emptyCell = document.createElement('div');
      emptyCell.className = 'calendar-day empty';
      calendarGrid.appendChild(emptyCell);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayEvents = events.filter(ev => ev.fecha === dateStr);

      const btn = document.createElement('button');
      btn.className = 'calendar-day';
      btn.textContent = day;

      if (dayEvents.length > 0) {
        btn.classList.add('has-event');
      }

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
      dayEventsList.innerHTML = '<p style="color: var(--muted);">Aucun événement prévu à cette date.</p>';
      return;
    }

    dayEventsList.innerHTML = dayEvents.map(ev => {
      const [y, m, d] = ev.fecha.split('-').map(Number);
      const isPast = new Date(y, m - 1, d) < todayMidnight;

      return `
        <div class="mini-event-card">
          <span class="tag">${ev.categoria} · ${ev.horaInicio}</span>
          <h4>${ev.titulo}</h4>
          <p>${ev.descripcion}</p>
          <p style="font-size:0.8rem; color: var(--ink);">Lieu : ${ev.lugar}</p>
          <div class="card-actions">
            <a href="${ev.link}" target="_blank" rel="noopener" class="btn-primary">Plus d'infos</a>
            ${!isPast ? `<a href="${buildGoogleCalendarUrl(ev)}" target="_blank" rel="noopener" class="btn-secondary">+ Google Agenda</a>` : `<span class="missed-stamp" style="position:static;">T'as perdu cet événement</span>`}
          </div>
        </div>
      `;
    }).join('');
  }

  // Afficher par défaut les prochains événements dans le panneau latéral
  function renderInitialUpcomingList() {
    selectedDateTitle.textContent = 'Prochains rendez-vous';
    const preview = upcomingEvents.slice(0, 3);
    if (preview.length === 0) {
      dayEventsList.innerHTML = '<p>Aucun événement à venir.</p>';
      return;
    }
    dayEventsList.innerHTML = preview.map(ev => `
      <div class="mini-event-card">
        <span class="tag">${ev.categoria} · ${formatFrenchDate(ev.fecha)}</span>
        <h4>${ev.titulo}</h4>
        <p>${ev.descripcion}</p>
        <div class="card-actions">
          <a href="${ev.link}" target="_blank" rel="noopener" class="btn-primary">Détails</a>
          <a href="${buildGoogleCalendarUrl(ev)}" target="_blank" rel="noopener" class="btn-secondary">+ Google Agenda</a>
        </div>
      </div>
    `).join('');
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

  // 3. ARCHIVES AUTOMATIQUES ("T'as perdu cet événement" + masquage image > 30 jours)
  function renderArchives() {
    if (pastEvents.length === 0) {
      archiveGrid.innerHTML = '<p style="color: var(--muted);">Aucun événement archivé pour le moment.</p>';
      return;
    }

    archiveGrid.innerHTML = pastEvents.map(ev => {
      const [y, m, d] = ev.fecha.split('-').map(Number);
      const evDate = new Date(y, m - 1, d);
      const diffDays = Math.floor((todayMidnight - evDate) / (1000 * 60 * 60 * 24));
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
            <span class="tag" style="font-size:0.72rem; color:var(--muted); text-transform:uppercase;">${ev.categoria} · ${formatFrenchDate(ev.fecha)}</span>
            <h3>${ev.titulo}</h3>
            <p>${ev.descripcion}</p>
            <a href="${ev.link}" target="_blank" rel="noopener" class="archive-link">Voir la fiche de l'événement →</a>
          </div>
        </article>
      `;
    }).join('');
  }

  // Initialisation
  renderHero();
  renderCalendar(displayedYear, displayedMonth);
  renderInitialUpcomingList();
  renderArchives();
});