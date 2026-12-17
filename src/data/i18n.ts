import type { LangCode } from '../types/flight';

export function tr<T>(lang: LangCode, es: T, gl: T, en: T): T {
  return lang === 1 ? gl : lang === 2 ? en : es;
}

export function localeForLang(lang: LangCode): string {
  return lang === 1 ? 'gl-ES' : lang === 2 ? 'en-GB' : 'es-ES';
}

export const COMPASS_POINTS: Record<LangCode, string[]> = {
  0: ['norte', 'noreste', 'este', 'sureste', 'sur', 'suroeste', 'oeste', 'noroeste'],
  1: ['norte', 'nordés', 'leste', 'sueste', 'sur', 'suroeste', 'oeste', 'noroeste'],
  2: ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'],
};

export function getUiText(lang: LangCode, observerName = 'A Coruña') {
  return {
    title: tr(lang, 'Misión vuelo', 'Misión voo', 'Flight mission'),
    subtitle: tr(
      lang,
      'Rutas comerciales y telemetría aérea en tiempo real',
      'Rutas comerciais e telemetría aérea en tempo real',
      'Commercial routes and real-time flight telemetry'
    ),
    lightMode: tr(lang, 'Modo claro', 'Modo claro', 'Light mode'),
    darkMode: tr(lang, 'Modo oscuro', 'Modo escuro', 'Dark mode'),
    dayNight: tr(lang, 'Día y noche', 'Día e noite', 'Day and night'),
    challengeMode: tr(lang, 'Modo reto', 'Modo reto', 'Challenge mode'),
    exitChallenge: tr(lang, 'Salir del reto', 'Saír do reto', 'Exit challenge'),
    classroomMode: tr(lang, 'Modo aula', 'Modo aula', 'Classroom mode'),
    showAll: tr(
      lang,
      'Ver nombres y rutas de todos',
      'Ver nomes e rutas de todos',
      'Show all names and routes'
    ),
    hideLabels: tr(
      lang,
      'Sin etiquetas',
      'Sen etiquetas',
      'Hide labels'
    ),
    follow: tr(lang, 'Seguir', 'Seguir', 'Follow'),
    unfollow: tr(lang, 'No seguir', 'Non seguir', 'Unfollow'),
    projector: tr(lang, 'Proyector', 'Proxector', 'Projector'),
    exitProjector: tr(lang, 'Salir', 'Saír', 'Exit'),
    globe3d: tr(lang, 'Globo 3D', 'Globo 3D', '3D globe'),
    flatMap: tr(lang, 'Mapa plano', 'Mapa plano', 'Flat map'),
    galicia: 'Galicia',
    zoneCoruna: tr(
      lang,
      `Se asoma sobre ${observerName}`,
      `Asoma sobre ${observerName}`,
      `Approaches ${observerName}`
    ),
    zoneGalicia: tr(
      lang,
      'Pasa justo encima de Galicia',
      'Pasa xusto por riba de Galicia',
      'Flies right over Galicia'
    ),
    corridorLabel: tr(lang, 'Corredor aéreo', 'Corredor aéreo', 'Air corridor'),
    corridorGalicia: tr(
      lang,
      'Galicia y Atlántico',
      'Galicia e Atlántico',
      'Galicia & Atlantic'
    ),
    corridorIberia: tr(lang, 'Península Ibérica', 'Península Ibérica', 'Iberian Peninsula'),
    corridorEurope: tr(lang, 'Europa Occidental', 'Europa Occidental', 'Western Europe'),
    searchPlaceholder: tr(
      lang,
      'Buscar vuelo, aerolínea o aeropuerto…',
      'Buscar voo, aeroliña ou aeroporto…',
      'Search flight, airline or airport…'
    ),
    loadingFlights: tr(
      lang,
      'Cargando vuelos comerciales en tiempo real…',
      'Cargando voos comerciais en tempo real…',
      'Loading real-time commercial flights…'
    ),
    loadError: tr(
      lang,
      'No se pudieron cargar los datos de vuelo. Revisa la conexión y vuelve a intentarlo.',
      'Non se puideron cargar os datos de voo. Revisa a conexión e téntao de novo.',
      'Could not load flight data. Check your connection and try again.'
    ),
    sunTitle: tr(
      lang,
      `El Sol hoy en ${observerName}`,
      `O Sol hoxe en ${observerName}`,
      `The Sun today in ${observerName}`
    ),
    sunrise: tr(lang, 'Salida', 'Saída', 'Sunrise'),
    sunset: tr(lang, 'Puesta', 'Posta', 'Sunset'),
    daylight: tr(lang, 'Luz', 'Luz', 'Daylight'),
    challengesTitle: tr(
      lang,
      'Retos. Elige un avión comercial que cumpla cada uno y pulsa el botón.',
      'Retos. Escolle un avión comercial que cumpra cada un e preme o botón.',
      'Challenges. Choose a commercial flight that meets each one and press the button.'
    ),
    challenges: [
      tr(
        lang,
        'Está sobre el océano Atlántico',
        'Está sobre o océano Atlántico',
        'Is over the Atlantic Ocean'
      ),
      tr(
        lang,
        'Vuela a más de 10 000 m de altura',
        'Voa a máis de 10 000 m de altura',
        'Flies higher than 10,000 m'
      ),
      tr(
        lang,
        'Va a más de 850 km/h',
        'Vai a máis de 850 km/h',
        'Goes faster than 850 km/h'
      ),
      tr(
        lang,
        'Está ascendiendo o descendiendo',
        'Está ascendendo ou descendendo',
        'Is climbing or descending'
      ),
    ],
    challengeSuccess: tr(
      lang,
      '¡Reto conseguido!',
      'Reto conseguido!',
      'Challenge complete!'
    ),
    challengeFail: tr(
      lang,
      'Este vuelo no lo cumple ahora. Prueba con otro.',
      'Este voo non o cumpre agora. Proba con otro.',
      'This flight does not meet it right now. Try another.'
    ),
    nearbyTitle: tr(
      lang,
      `Vuelos próximos que podrían verse desde ${observerName}`,
      `Voos próximos que poderían verse desde ${observerName}`,
      `Nearby flights that may be visible from ${observerName}`
    ),
    noneNearby: tr(
      lang,
      `Ningún vuelo comercial previsto sobre el cielo de ${observerName} en los próximos minutos.`,
      `Ningún voo comercial previsto sobre o ceo de ${observerName} nos próximos minutos.`,
      `No commercial flights predicted over ${observerName} in the next few minutes.`
    ),
    calculating: tr(lang, 'Calculando…', 'Calculando…', 'Calculating…'),
    helpTitle: tr(lang, '¿Cómo se usa?', 'Como se usa?', 'How to use it'),
    close: tr(lang, 'Cerrar', 'Pechar', 'Close'),
    helpSteps: [
      tr(
        lang,
        'Elige un vuelo comercial en la lista o tócalo directamente en el mapa.',
        'Escolle un voo comercial na lista ou tócao directamente no mapa.',
        'Choose a commercial flight from the list or tap it directly on the map.'
      ),
      tr(
        lang,
        'Filtra por aeropuerto gallego (LCG, SCQ, VGO) para ver llegadas, salidas y la pista activa según el viento METAR real.',
        'Filtra por aeroporto galego (LCG, SCQ, VGO) para ver chegadas, saídas e a pista activa segundo o vento METAR real.',
        'Filter by Galician airport (LCG, SCQ, VGO) to inspect arrivals, departures, and active runway from live METAR wind.'
      ),
      tr(
        lang,
        'Activa “Modo aula” para situar el punto de observación en tu colegio o ciudad mediante clic en el mapa o código de aeropuerto.',
        'Activa “Modo aula” para situar o punto de observación no teu colexio ou cidade mediante clic no mapa ou código de aeroporto.',
        'Enable “Classroom mode” to place the observer at your school or city by clicking the map or entering an airport code.'
      ),
      tr(
        lang,
        'Consulta la gráfica de perfil vertical y estela histórica para distinguir el ascenso, el crucero y el descenso en clase.',
        'Consulta a gráfica de perfil vertical e o ronsel histórico para distinguir o ascenso, o cruceiro e o descenso na clase.',
        'Use the vertical profile chart and flight trail to distinguish climb, cruise, and approach in class.'
      ),
      tr(
        lang,
        'Para avistarlo: mira hacia el punto cardinal indicado. De día busca su estela blanca; de noche, las luces intermitentes.',
        'Para avistalo: mira cara ao punto cardinal indicado. De día busca o seu ronsel branco; de noite, as luces intermitentes.',
        'To spot it: face the indicated compass direction. By day look for white contrails; at night, blinking navigation lights.'
      ),
    ],
    phaseClimb: tr(lang, 'Ascenso', 'Ascenso', 'Climbing'),
    phaseDescent: tr(lang, 'Descenso', 'Descenso', 'Descending'),
    phaseCruise: tr(lang, 'Crucero', 'Cruceiro', 'Cruising'),
    noPassPlanned: tr(
      lang,
      'Su ruta actual no pasa por esa zona',
      'A súa ruta actual non pasa por esa zona',
      'Its current route does not cross that zone'
    ),
    flyingNowTitle: (name: string) =>
      tr(
        lang,
        `¡${name} está sobrevolando la zona ahora! Sale en`,
        `${name} está sobrevoando a zona agora! Sae en`,
        `${name} is flying over the zone now! Exits in`
      ),
    nextPassTitle: (name: string) =>
      tr(
        lang,
        `Próximo paso: ${name}, entra en`,
        `Próximo paso: ${name}, entra en`,
        `Next arrival: ${name}, enters in`
      ),
    lookNow: (compass: string, elev: number) =>
      tr(
        lang,
        `mira al ${compass}, a ${elev}° sobre el horizonte.`,
        `mira cara ao ${compass}, a ${elev}° sobre o horizonte.`,
        `look ${compass}, ${elev}° above the horizon.`
      ),
    routeSummary: (entry: string, maxElev: number, exit: string) =>
      tr(
        lang,
        `aparece por el ${entry}, alcanza ${maxElev}° sobre el horizonte y se aleja por el ${exit}`,
        `aparece polo ${entry}, alcanza ${maxElev}° sobre o horizonte e afástase polo ${exit}`,
        `approaches from the ${entry}, reaches ${maxElev}° elevation and departs toward the ${exit}`
      ),
    visibleDay: tr(
      lang,
      'De día puede verse su estela de condensación si el cielo está despejado.',
      'De día pode verse o seu ronsel de condensación se o ceo está despexado.',
      'In daylight, its contrail may be visible if the sky is clear.'
    ),
    visibleNight: tr(
      lang,
      'De noche pueden verse sus luces de navegación parpadeando si no hay nubes.',
      'De noite poden verse as súas luces de navegación pestanexando se non hai nubes.',
      'At night, its blinking navigation lights may be visible under clear skies.'
    ),
    farVisibility: tr(
      lang,
      'Demasiado bajo en el horizonte para distinguirlo bien desde tierra.',
      'Demasiado baixo no horizonte para distinguilo ben desde terra.',
      'Too low on the horizon to spot clearly from the ground.'
    ),
    refreshNow: tr(lang, 'Actualizar radar', 'Actualizar radar', 'Refresh radar'),
    aircraftSection: tr(
      lang,
      'Ficha del avión y ruta comercial',
      'Ficha do avión e ruta comercial',
      'Aircraft dossier & commercial route'
    ),
    noRouteInfo: tr(
      lang,
      'Ruta comercial en curso (origen/destino no publicado en el transpondedor)',
      'Ruta comercial en curso (orixe/destino non publicado no transpondedor)',
      'Commercial flight en route (origin/destination not broadcast on transponder)'
    ),
    airportFilterAll: tr(lang, 'Todos los vuelos', 'Todos os voos', 'All flights'),
    galicianAirportsTitle: tr(
      lang,
      'Aeropuertos gallegos y pista activa según viento',
      'Aeroportos galegos e pista activa segundo o vento',
      'Galician airports & active runway from wind'
    ),
    activeRunway: tr(lang, 'Pista activa', 'Pista activa', 'Active runway'),
    wind: tr(lang, 'Viento', 'Ventos', 'Wind'),
    arrivalLabel: tr(lang, 'Llegada', 'Chegada', 'Arrival'),
    departureLabel: tr(lang, 'Salida', 'Saída', 'Departure'),
    approachLabel: tr(lang, 'Aprox./Zona', 'Aprox./Zona', 'Approach/Area'),
    verticalProfileTitle: tr(
      lang,
      'Perfil vertical y velocidad (estela histórica)',
      'Perfil vertical e velocidade (ronsel histórico)',
      'Vertical profile & speed (historical track)'
    ),
    altitudeLabel: tr(lang, 'Altitud (m)', 'Altitude (m)', 'Altitude (m)'),
    speedLabel: tr(lang, 'Velocidad (km/h)', 'Velocidade (km/h)', 'Speed (km/h)'),
    accumulatingSamples: tr(
      lang,
      'Registrando puntos cada 15 s para trazar el perfil completo…',
      'Rexistrando puntos cada 15 s para trazar o perfil completo…',
      'Recording samples every 15 s to plot the full profile…'
    ),
    observerPanelTitle: tr(
      lang,
      'Punto de observación (Modo aula)',
      'Punto de observación (Modo aula)',
      'Observer location (Classroom mode)'
    ),
    pickOnMap: tr(lang, 'Elegir en el mapa', 'Escoller no mapa', 'Pick on map'),
    pickingOnMapHint: tr(
      lang,
      'Haz clic en cualquier punto del mapa para situar tu colegio o estación',
      'Fai clic en calquera punto do mapa para situar o teu colexio ou estación',
      'Click anywhere on the map to place your school or observation point'
    ),
    customPlaceName: tr(lang, 'Nombre del colegio / lugar', 'Nome do colexio / lugar', 'School or place name'),
    presetOrCodePlaceholder: tr(
      lang,
      'Código (LCG, SCQ, VGO, MAD…) o ciudad',
      'Código (LCG, SCQ, VGO, MAD…) ou cidade',
      'Airport code (LCG, SCQ, VGO, MAD…) or city'
    ),
    applyObserver: tr(lang, 'Aplicar', 'Aplicar', 'Apply'),
    resetCoruna: tr(lang, 'Restablecer A Coruña', 'Restablecer A Coruña', 'Reset A Coruña'),
  };
}
