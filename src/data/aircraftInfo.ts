import type { LangCode } from '../types/flight';

export interface AircraftProfile {
  modelName: string;
  wikiTitle: string;
  facts: Record<LangCode, string[]>;
}

const AIRCRAFT_PROFILES: Record<string, AircraftProfile> = {
  A320: {
    modelName: 'Airbus A320',
    wikiTitle: 'Airbus A320 family',
    facts: {
      0: [
        'Avión comercial europeo de fuselaje estrecho, pilar de las rutas de corto y medio radio.',
        'Suele transportar entre 150 y 180 pasajeros con un alcance cercano a 6 100 km.',
        'Fue el primer avión de pasajeros en introducir mandos de vuelo digitales fly-by-wire en 1988.',
      ],
      1: [
        'Avión comercial europeo de fuselaxe estreita, piar das rutas de curto e medio radio.',
        'Adoita transportar entre 150 e 180 pasaxeiros cun alcance próximo a 6 100 km.',
        'Foi o primeiro avión de pasaxeiros en introducir mandos de voo dixitais fly-by-wire en 1988.',
      ],
      2: [
        'European narrow-body airliner, a backbone of short- and medium-haul commercial routes.',
        'Typically carries 150 to 180 passengers with a range of around 6,100 km.',
        'Introduced digital fly-by-wire flight controls to commercial aviation in 1988.',
      ],
    },
  },
  A20N: {
    modelName: 'Airbus A320neo',
    wikiTitle: 'Airbus A320neo family',
    facts: {
      0: [
        'Versión modernizada del A320 con motores de nueva generación y puntas alares Sharklets.',
        'Reduce alrededor de un 15–20 % el consumo de combustible y el ruido frente a modelos anteriores.',
        'Opera habitualmente rutas europeas entre 9 000 y 12 000 metros de altitud.',
      ],
      1: [
        'Versión modernizada do A320 con motores de nova xeración e puntas alares Sharklets.',
        'Reduce arredor dun 15–20 % o consumo de combustible e o ruído fronte a modelos anteriores.',
        'Opera habitualmente rutas europeas entre 9 000 e 12 000 metros de altitude.',
      ],
      2: [
        'Modernized A320 variant featuring new-generation turbofans and Sharklet wingtips.',
        'Cuts fuel burn by roughly 15–20% and significantly lowers acoustic footprint.',
        'Regularly cruises European corridors between 9,000 and 12,000 meters altitude.',
      ],
    },
  },
  A321: {
    modelName: 'Airbus A321',
    wikiTitle: 'Airbus A321',
    facts: {
      0: [
        'El miembro de mayor tamaño de la familia A320, capaz de llevar hasta 220–240 pasajeros.',
        'Muy usado en rutas troncales europeas y conexiones de alta demanda.',
        'Cruza el espacio aéreo a unos 840 km/h de velocidad de crucero.',
      ],
      1: [
        'O membro de maior tamaño da familia A320, capaz de levar ata 220–240 pasaxeiros.',
        'Moi empregado en rutas troncais europeas e conexións de alta demanda.',
        'Cruza o espazo aéreo a uns 840 km/h de velocidade de cruceiro.',
      ],
      2: [
        'Stretched member of the A320 family seating up to 220–240 passengers.',
        'Widely flown on high-demand trunk routes across Europe and the Atlantic rim.',
        'Cruises at roughly 840 km/h at high altitude.',
      ],
    },
  },
  A21N: {
    modelName: 'Airbus A321neo / LR',
    wikiTitle: 'Airbus A321neo',
    facts: {
      0: [
        'Versión de largo alcance y alta eficiencia de la familia A320neo.',
        'Su versión LR/XLR permite cruzar el océano Atlántico con un avión de un solo pasillo.',
        'Puede volar hasta 7 400–8 700 km sin escalas.',
      ],
      1: [
        'Versión de longo alcance e alta eficiencia da familia A320neo.',
        'A súa versión LR/XLR permite cruzar o océano Atlántico cun avión dun só corredor.',
        'Pode voar ata 7 400–8 700 km sen escalas.',
      ],
      2: [
        'Long-range, high-efficiency version of the A320neo family.',
        'Its LR/XLR variants fly transatlantic routes in a single-aisle cabin.',
        'Capable of non-stop flights up to 7,400–8,700 km.',
      ],
    },
  },
  A319: {
    modelName: 'Airbus A319',
    wikiTitle: 'Airbus A319',
    facts: {
      0: [
        'Versión acortada del A320, ágil para aeropuertos regionales y pistas más cortas como A Coruña.',
        'Transporta alrededor de 124–156 pasajeros con gran flexibilidad de alcance.',
        'Habitual en enlaces domésticos y europeos.',
      ],
      1: [
        'Versión acurtada do A320, áxil para aeroportos rexionais e pistas máis curtas como A Coruña.',
        'Transporta arredor de 124–156 pasaxeiros con gran flexibilidade de alcance.',
        'Habitual en enlaces domésticos e europeos.',
      ],
      2: [
        'Shortened A320 sibling well suited to regional airports and shorter runways like A Coruña.',
        'Seats roughly 124–156 passengers with strong range flexibility.',
        'Common on domestic and intra-European routes.',
      ],
    },
  },
  A332: {
    modelName: 'Airbus A330-200',
    wikiTitle: 'Airbus A330',
    facts: {
      0: [
        'Avión bimotor de fuselaje ancho diseñado para vuelos intercontinentales.',
        'Tiene dos pasillos y puede recorrer más de 13 000 km sin escalas.',
        'Cruza con frecuencia el cielo gallego en rutas entre Madrid/Europa y América.',
      ],
      1: [
        'Avión bimotor de fuselaxe ancha deseñado para voos intercontinentais.',
        'Ten dous corredores e pode percorrer máis de 13 000 km sen escalas.',
        'Cruza con frecuencia o ceo galego en rutas entre Madrid/Europa e América.',
      ],
      2: [
        'Twin-engine widebody jet built for long-haul intercontinental flights.',
        'Features twin aisles and a non-stop range exceeding 13,000 km.',
        'Frequently crosses Galician skies linking Europe and the Americas.',
      ],
    },
  },
  A333: {
    modelName: 'Airbus A330-300',
    wikiTitle: 'Airbus A330',
    facts: {
      0: [
        'Reactor de doble pasillo con capacidad para unos 277–300 pasajeros.',
        'Combina gran capacidad en rutas transatlánticas con costes operativos contenidos.',
        'Su envergadura supera los 60 metros.',
      ],
      1: [
        'Reactor de dobre corredor con capacidade para uns 277–300 pasaxeiros.',
        'Combina gran capacidade en rutas transatlánticas con custos operativos contidos.',
        'A súa envergadura supera os 60 metros.',
      ],
      2: [
        'Twin-aisle widebody carrying roughly 277–300 passengers.',
        'Pairs long-range Atlantic capability with efficient twin-engine economics.',
        'Its wingspan exceeds 60 meters.',
      ],
    },
  },
  A359: {
    modelName: 'Airbus A350-900',
    wikiTitle: 'Airbus A350',
    facts: {
      0: [
        'Uno de los aviones intercontinentales más modernos, construido en más de un 50 % con fibra de carbono.',
        'Sus características puntas de ala curvadas mejoran la aerodinámica en crucero.',
        'Vuela rutas de hasta 15 000 km conectando Europa con América y Asia.',
      ],
      1: [
        'Un dos avións intercontinentais máis modernos, construído en máis dun 50 % con fibra de carbono.',
        'As súas características puntas de á curvadas melloran a aerodinámica en cruceiro.',
        'Voa rutas de ata 15 000 km conectando Europa con América e Asia.',
      ],
      2: [
        'Modern long-haul widebody built with over 50% carbon-fiber composites.',
        'Signature curved scimitar winglets boost high-altitude cruise efficiency.',
        'Serves ultra-long-haul routes up to 15,000 km between Europe, the Americas, and Asia.',
      ],
    },
  },
  B738: {
    modelName: 'Boeing 737-800',
    wikiTitle: 'Boeing 737 Next Generation',
    facts: {
      0: [
        'Uno de los reactores comerciales más fabricados de la historia, muy común en rutas europeas.',
        'Transporta hasta 189 pasajeros con velocidad de crucero cercana a 840 km/h.',
        'Fácil de identificar por sus winglets verticales en los extremos de las alas.',
      ],
      1: [
        'Un dos reactores comerciais máis fabricados da historia, moi común en rutas europeas.',
        'Transporta ata 189 pasaxeiros con velocidade de cruceiro próxima a 840 km/h.',
        'Doado de identificar polos seus winglets verticais nos extremos das ás.',
      ],
      2: [
        'One of the best-selling commercial airliners ever built, ubiquitous across Europe.',
        'Seats up to 189 passengers at cruise speeds near 840 km/h.',
        'Distinctive for its tall blended winglets at the wingtips.',
      ],
    },
  },
  B38M: {
    modelName: 'Boeing 737 MAX 8',
    wikiTitle: 'Boeing 737 MAX',
    facts: {
      0: [
        'Generación más reciente del 737 con winglets dobles divididos hacia arriba y abajo.',
        'Equipado con motores CFM LEAP-1B más silenciosos y eficientes.',
        'Alcanza más de 6 500 km de autonomía.',
      ],
      1: [
        'Xeración máis recente do 737 con winglets dobres divididos cara arriba e abaixo.',
        'Equipado con motores CFM LEAP-1B máis silenciosos e eficientes.',
        'Alcanza máis de 6 500 km de autonomía.',
      ],
      2: [
        'Newest 737 generation featuring split-tip dual winglets.',
        'Powered by quieter, fuel-efficient CFM LEAP-1B turbofans.',
        'Delivers a range exceeding 6,500 km.',
      ],
    },
  },
  B788: {
    modelName: 'Boeing 787-8 Dreamliner',
    wikiTitle: 'Boeing 787 Dreamliner',
    facts: {
      0: [
        'Avión transoceánico de fuselaje compuesto con alas muy flexibles que se curvan en vuelo.',
        'Sus ventanas son más grandes y se oscurecen electrónicamente sin persianas físicas.',
        'Puede volar más de 13 500 km con menor consumo por pasajero.',
      ],
      1: [
        'Avión transoceánico de fuselaxe composta con ás moi flexibles que se curvan en voo.',
        'As súas xanelas son máis grandes e escurécense electronicamente sen persianas físicas.',
        'Pode voar máis de 13 500 km con menor consumo por pasaxeiro.',
      ],
      2: [
        'Composite transoceanic airliner whose wings visibly flex upward in flight.',
        'Features oversized electronically dimmable windows instead of mechanical shades.',
        'Flies over 13,500 km non-stop with high fuel efficiency.',
      ],
    },
  },
  B789: {
    modelName: 'Boeing 787-9 Dreamliner',
    wikiTitle: 'Boeing 787 Dreamliner',
    facts: {
      0: [
        'Versión alargada del Dreamliner muy utilizada en rutas entre Europa y Norteamérica o Sudamérica.',
        'Lleva alrededor de 290 pasajeros con un alcance superior a 14 000 km.',
        'Sus carenados de motor con borde dentado (chevrons) reducen el ruido al despegar.',
      ],
      1: [
        'Versión alongada do Dreamliner moi utilizada en rutas entre Europa e Norteamérica ou Sudamérica.',
        'Leva arredor de 290 pasaxeiros cun alcance superior a 14 000 km.',
        'Os seus carenados de motor con bordo dentado (chevrons) reducen o ruído ao engalar.',
      ],
      2: [
        'Stretched Dreamliner widely used on corridors linking Europe with the Americas.',
        'Carries around 290 passengers over 14,000 km non-stop.',
        'Serrated chevron engine nacelles help quiet takeoff noise.',
      ],
    },
  },
  B77W: {
    modelName: 'Boeing 777-300ER',
    wikiTitle: 'Boeing 777',
    facts: {
      0: [
        'Uno de los bimotores más grandes y potentes del mundo: sus motores GE90 tienen el diámetro de un fuselaje de 737.',
        'Transporta más de 350 pasajeros en rutas intercontinentales de muy largo recorrido.',
        'Cruza habitualmente el corredor atlántico rumbo a América o Europa.',
      ],
      1: [
        'Un dos bimotores máis grandes e potentes do mundo: os seus motores GE90 teñen o diámetro dunha fuselaxe de 737.',
        'Transporta máis de 350 pasaxeiros en rutas intercontinentais de moi longo percorrido.',
        'Cruza habitualmente o corredor atlántico rumbo a América ou Europa.',
      ],
      2: [
        'One of the largest twin-engine jets ever built; its GE90 engines match a 737 fuselage in diameter.',
        'Carries over 350 passengers on ultra-long-range intercontinental flights.',
        'Regularly crosses the Atlantic corridor between Europe and the Americas.',
      ],
    },
  },
  CRJX: {
    modelName: 'Bombardier CRJ-1000',
    wikiTitle: 'Bombardier CRJ700 series',
    facts: {
      0: [
        'Reactor regional con motores montados en la cola y ala baja sin góndolas debajo.',
        'Muy habitual en rutas regionales españolas y conexiones hacia Madrid desde aeropuertos gallegos.',
        'Transporta unos 100 pasajeros con rápida tasa de ascenso.',
      ],
      1: [
        'Reactor rexional con motores montados na cola e á baixa sen góndolas debaixo.',
        'Moi habitual en rutas rexionais españolas e conexións cara a Madrid desde aeroportos galegos.',
        'Transporta uns 100 pasaxeiros cunha rápida taxa de ascenso.',
      ],
      2: [
        'Regional jet with rear-mounted engines and a clean low-slung wing.',
        'Very common on Spanish regional flights connecting Galician airports to Madrid.',
        'Seats around 100 passengers with brisk climb performance.',
      ],
    },
  },
  E195: {
    modelName: 'Embraer E195',
    wikiTitle: 'Embraer E-Jet family',
    facts: {
      0: [
        'Reactor regional brasileño de configuración 2+2 sin asiento central.',
        'Ideal para rutas europeas de media densidad con unos 120–130 pasajeros.',
        'Combina agilidad en pistas cortas con velocidades de crucero de reactor.',
      ],
      1: [
        'Reactor rexional brasileiro de configuración 2+2 sen asento central.',
        'Ideal para rutas europeas de media densidade cuns 120–130 pasaxeiros.',
        'Combina axilidade en pistas curtas con velocidades de cruceiro de reactor.',
      ],
      2: [
        'Brazilian regional jet with comfortable 2+2 seating and no middle seat.',
        'Ideal for medium-density European routes carrying 120–130 passengers.',
        'Combines short-field agility with mainline jet cruise speeds.',
      ],
    },
  },
  AT76: {
    modelName: 'ATR 72-600',
    wikiTitle: 'ATR 72',
    facts: {
      0: [
        'Turbohélice regional de ala alta con hélices de seis palas muy eficiente en vuelos cortos.',
        'Vuela más bajo y algo más despacio que los reactores (unos 500 km/h a 6 000–7 000 m).',
        'Su consumo por kilómetro en saltos cortos es notablemente menor que el de un jet.',
      ],
      1: [
        'Turbohélice rexional de á alta con hélices de seis pas moi eficiente en voos curtos.',
        'Voa máis baixo e algo máis amodo ca os reactores (uns 500 km/h a 6 000–7 000 m).',
        'O seu consumo por quilómetro en saltos curtos é notablemente menor ca o dun jet.',
      ],
      2: [
        'High-wing regional turboprop with six-blade propellers built for short hops.',
        'Cruises lower and slower than jets (~500 km/h at 6,000–7,000 m).',
        'Burns significantly less fuel than jets on short regional sectors.',
      ],
    },
  },
};

const ALIASES: Record<string, string> = {
  A318: 'A319',
  A19N: 'A319',
  A320: 'A320',
  A20N: 'A20N',
  A321: 'A321',
  A21N: 'A21N',
  A332: 'A332',
  A333: 'A333',
  A339: 'A333',
  A359: 'A359',
  A35K: 'A359',
  A388: 'A359',
  B737: 'B738',
  B738: 'B738',
  B739: 'B738',
  B38M: 'B38M',
  B39M: 'B38M',
  B788: 'B788',
  B789: 'B789',
  B78X: 'B789',
  B772: 'B77W',
  B77W: 'B77W',
  B77L: 'B77W',
  B763: 'A332',
  B752: 'A321',
  CRJ2: 'CRJX',
  CRJ7: 'CRJX',
  CRJ9: 'CRJX',
  CRJX: 'CRJX',
  E190: 'E195',
  E195: 'E195',
  E295: 'E195',
  E170: 'E195',
  AT75: 'AT76',
  AT76: 'AT76',
  AT72: 'AT76',
};

const GENERIC_FACTS: Record<LangCode, string[]> = {
  0: [
    'Aeronave comercial en ruta equipada con transpondedor ADS-B, que emite su posición GPS, altitud y velocidad cada segundo.',
    'Los corredores aéreos organizan el tráfico en niveles de vuelo (FL) separados verticalmente cada 1 000 pies.',
    'A gran altitud, el aire es menos denso y permite volar más rápido gastando menos combustible.',
  ],
  1: [
    'Aeronave comercial en ruta equipada con transpondedor ADS-B, que emite a súa posición GPS, altitude e velocidade cada segundo.',
    'Os corredores aéreos organizan o tráfico en niveis de voo (FL) separados verticalmente cada 1 000 pés.',
    'A grande altitude, o aire é menos denso e permite voar máis rápido gastando menos combustible.',
  ],
  2: [
    'Commercial aircraft en route equipped with an ADS-B transponder broadcasting GPS position, altitude, and velocity every second.',
    'Air traffic airways separate cruising aircraft vertically into Flight Levels spaced 1,000 feet apart.',
    'Thinner air at high altitude reduces drag, allowing faster speeds with lower fuel consumption.',
  ],
};

export function getAircraftProfile(typeCode: string | null, lang: LangCode): {
  modelName: string;
  wikiTitle: string;
  facts: string[];
} {
  const code = (typeCode || '').toUpperCase().trim();
  const mapped = ALIASES[code] || code;
  const profile = AIRCRAFT_PROFILES[mapped];
  if (profile) {
    return {
      modelName: profile.modelName,
      wikiTitle: profile.wikiTitle,
      facts: profile.facts[lang],
    };
  }
  return {
    modelName: code ? `Modelo ${code}` : 'Aeronave comercial',
    wikiTitle: 'Commercial aviation',
    facts: GENERIC_FACTS[lang],
  };
}
