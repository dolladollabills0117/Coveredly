// Personal-lines policy types shown on the policyholder home screen, in English and Spanish.
// ⚠️ General education only. Have a licensed colleague double-check state details before launch.
export type PolicyText = { name: string; tagline: string; what: string; covers: string[]; whoNeeds: string; tip: string };
export type PolicyType = PolicyText & {
  id: string;
  icon: string; // Ionicons name
  matchLine: string; // matches quiz coverage answers
  es: PolicyText;
};

export const POLICY_TYPES: PolicyType[] = [
  {
    id: 'auto', name: 'Auto', icon: 'car-sport-outline', matchLine: 'Auto',
    tagline: 'Required for every registered car',
    what: 'Auto insurance pays for damage and injuries from car accidents, and protects you if you are sued after one. NJ, NY, PA and CT all require liability coverage. NJ and NY also require Personal Injury Protection (PIP), PA requires first-party medical benefits, and CT and NY require uninsured motorist coverage.',
    covers: ['Liability for injuries and damage you cause', 'Medical bills for you and your passengers (PIP or medical benefits)', 'Collision and comprehensive for your own car (optional)', 'Uninsured / underinsured motorist protection'],
    whoNeeds: 'Anyone who owns, leases or regularly drives a car.',
    tip: "State minimums are low. Ask your agent to compare the minimum with higher limits. In NJ and PA you also choose how much you can sue after an accident, so ask what that choice means for you.",
    es: {
      name: 'Auto', tagline: 'Obligatorio para todo carro registrado',
      what: 'El seguro de auto paga los daños y lesiones de un accidente, y te protege si te demandan después de uno. NJ, NY, PA y CT exigen cobertura de responsabilidad civil. NJ y NY también exigen protección por lesiones personales (PIP), PA exige beneficios médicos propios, y CT y NY exigen cobertura contra conductores sin seguro.',
      covers: ['Responsabilidad por lesiones y daños que causes', 'Gastos médicos tuyos y de tus pasajeros (PIP o beneficios médicos)', 'Choque y cobertura amplia para tu propio carro (opcional)', 'Protección contra conductores sin seguro o con seguro insuficiente'],
      whoNeeds: 'Cualquier persona que tenga, rente o maneje un carro con frecuencia.',
      tip: 'Los mínimos del estado son bajos. Pídele a tu agente que compare el mínimo con límites más altos. En NJ y PA también eliges cuánto puedes demandar después de un accidente; pregunta qué significa para ti.',
    },
  },
  {
    id: 'home', name: 'Homeowners', icon: 'home-outline', matchLine: 'Home',
    tagline: 'Protects your house, your stuff, and you',
    what: 'Homeowners insurance covers the structure of your house, your belongings, and your liability if someone is hurt on your property. Most mortgage lenders require it.',
    covers: ['Your home and attached structures', 'Personal belongings', 'Liability if a guest is injured', 'Living costs if you cannot stay home after a covered loss'],
    whoNeeds: 'Anyone who owns a house, especially with a mortgage.',
    tip: 'Standard policies do not cover flood. Near the coast or rivers in NJ, NY, PA or CT, a separate flood policy is worth a look.',
    es: {
      name: 'Casa (propietario)', tagline: 'Protege tu casa, tus cosas y a ti',
      what: 'El seguro de propietario cubre la estructura de tu casa, tus pertenencias y tu responsabilidad si alguien se lastima en tu propiedad. La mayoría de los bancos lo exigen para la hipoteca.',
      covers: ['Tu casa y las estructuras unidas a ella', 'Tus pertenencias', 'Responsabilidad si un invitado se lastima', 'Gastos de vivienda si no puedes quedarte en casa tras una pérdida cubierta'],
      whoNeeds: 'Cualquier persona dueña de una casa, sobre todo si tiene hipoteca.',
      tip: 'Las pólizas normales no cubren inundaciones. Cerca de la costa o de ríos en NJ, NY, PA o CT, vale la pena considerar una póliza de inundación aparte.',
    },
  },
  {
    id: 'renters', name: 'Renters', icon: 'key-outline', matchLine: 'Renters',
    tagline: 'Usually less than a coffee a week',
    what: "Renters insurance covers your belongings and your personal liability. Your landlord's policy covers the building, not your things.",
    covers: ['Furniture, electronics, clothes and more', 'Liability if someone is hurt in your unit', 'Temporary housing after a covered loss', 'Theft, even away from home'],
    whoNeeds: 'Anyone who rents an apartment or house. Many landlords require it.',
    tip: 'Bundling renters with auto often saves more than the renters policy costs.',
    es: {
      name: 'Inquilino', tagline: 'Normalmente cuesta menos que un café a la semana',
      what: 'El seguro de inquilino cubre tus pertenencias y tu responsabilidad personal. La póliza del dueño cubre el edificio, no tus cosas.',
      covers: ['Muebles, aparatos electrónicos, ropa y más', 'Responsabilidad si alguien se lastima en tu apartamento', 'Vivienda temporal tras una pérdida cubierta', 'Robo, incluso fuera de casa'],
      whoNeeds: 'Cualquier persona que renta un apartamento o una casa. Muchos dueños lo exigen.',
      tip: 'Combinar el seguro de inquilino con el de auto muchas veces ahorra más de lo que cuesta la póliza de inquilino.',
    },
  },
  {
    id: 'condo', name: 'Condo', icon: 'business-outline', matchLine: 'Condo',
    tagline: "Fills the gaps in your association's policy",
    what: "Condo (HO-6) insurance covers the inside of your unit, your belongings, and your liability. Your HOA's master policy usually covers only the building and common areas.",
    covers: ['Walls-in: floors, cabinets, fixtures', 'Personal belongings', 'Liability coverage', 'Loss assessment from your HOA'],
    whoNeeds: 'Condo owners. Check your HOA bylaws for what you must insure.',
    tip: 'Ask for your master policy and have your agent read it with you to size coverage right.',
    es: {
      name: 'Condominio', tagline: 'Cubre lo que no cubre la póliza de la asociación',
      what: 'El seguro de condominio (HO-6) cubre el interior de tu unidad, tus pertenencias y tu responsabilidad. La póliza general de la asociación (HOA) normalmente solo cubre el edificio y las áreas comunes.',
      covers: ['De las paredes hacia adentro: pisos, gabinetes, instalaciones', 'Tus pertenencias', 'Cobertura de responsabilidad', 'Cuotas especiales que cobre la asociación por un daño'],
      whoNeeds: 'Dueños de condominios. Revisa las reglas de tu asociación para saber qué debes asegurar.',
      tip: 'Pide la póliza general de la asociación y revísala con tu agente para elegir la cobertura correcta.',
    },
  },
  {
    id: 'umbrella', name: 'Umbrella', icon: 'umbrella-outline', matchLine: 'Umbrella',
    tagline: 'Extra liability protection on top of everything else',
    what: 'Umbrella insurance adds liability coverage (usually $1M or more) above your auto and home policies, for large claims or lawsuits.',
    covers: ['Big injury claims beyond your auto or home limits', 'Certain lawsuits like libel or slander', 'Legal defense costs'],
    whoNeeds: 'Homeowners, people with teen drivers, pools, rental properties, or significant savings.',
    tip: 'It is often surprisingly affordable, around a few hundred dollars a year for $1M.',
    es: {
      name: 'Responsabilidad adicional (umbrella)', tagline: 'Protección extra sobre todo lo demás',
      what: 'El seguro umbrella agrega cobertura de responsabilidad (normalmente $1 millón o más) por encima de tus pólizas de auto y casa, para reclamos o demandas grandes.',
      covers: ['Reclamos grandes por lesiones que superen los límites de tu auto o casa', 'Ciertas demandas, como difamación', 'Costos de defensa legal'],
      whoNeeds: 'Dueños de casa, familias con conductores adolescentes, piscinas, propiedades en alquiler o ahorros importantes.',
      tip: 'Suele ser más económico de lo que crees: unos cientos de dólares al año por $1 millón.',
    },
  },
  {
    id: 'landlord', name: 'Landlord', icon: 'construct-outline', matchLine: 'Landlord / dwelling fire',
    tagline: 'For homes you rent out to others',
    what: 'Landlord (dwelling fire) insurance covers a property you rent to tenants: the building, your liability as an owner, and lost rent after a covered loss.',
    covers: ['The rental building', 'Landlord liability', 'Lost rental income', 'Appliances or furnishings you provide'],
    whoNeeds: 'Anyone renting out a house, condo, or unit, including a basement apartment.',
    tip: 'A regular homeowners policy usually does not cover a home you rent out. Tell your agent.',
    es: {
      name: 'Propiedad en alquiler (landlord)', tagline: 'Para casas que le rentas a otras personas',
      what: 'El seguro de propietario arrendador (landlord o dwelling fire) cubre una propiedad que le rentas a inquilinos: el edificio, tu responsabilidad como dueño y la renta perdida tras una pérdida cubierta.',
      covers: ['El edificio que rentas', 'Responsabilidad como arrendador', 'Pérdida de ingresos por renta', 'Electrodomésticos o muebles que tú pones'],
      whoNeeds: 'Cualquier persona que rente una casa, condominio o unidad, incluso un sótano.',
      tip: 'Una póliza normal de casa casi nunca cubre una casa que rentas. Díselo a tu agente.',
    },
  },
  {
    id: 'life', name: 'Life', icon: 'heart-outline', matchLine: 'Life',
    tagline: 'Peace of mind for the people who count on you',
    what: 'Life insurance pays a tax-free sum to your beneficiaries if you pass away. Term life covers a set number of years; permanent life lasts your whole life and can build cash value.',
    covers: ['Income replacement for your family', 'Mortgage and debt payoff', 'College costs for kids', 'Final expenses'],
    whoNeeds: 'Anyone with a partner, kids, a mortgage, or people who depend on their income.',
    tip: 'Rates are based on age and health. The younger you lock it in, the cheaper it tends to be.',
    es: {
      name: 'Vida', tagline: 'Tranquilidad para quienes dependen de ti',
      what: 'El seguro de vida le paga una suma libre de impuestos a tus beneficiarios si falleces. El seguro a término cubre cierto número de años; el permanente dura toda la vida y puede acumular valor en efectivo.',
      covers: ['Reemplazo de ingresos para tu familia', 'Pago de la hipoteca y deudas', 'Gastos universitarios de los hijos', 'Gastos finales'],
      whoNeeds: 'Cualquier persona con pareja, hijos, hipoteca, o personas que dependan de sus ingresos.',
      tip: 'El precio depende de la edad y la salud. Mientras más joven lo contrates, más barato suele ser.',
    },
  },
];

/** Policy text in the chosen language. */
export const policyText = (p: PolicyType, lang: 'en' | 'es'): PolicyText => (lang === 'es' ? p.es : p);
