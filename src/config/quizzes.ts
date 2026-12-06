// Quiz questions (based on the Coveredly Tally forms), in English with Spanish versions for policyholders.
// Answers are always saved in English so the matching formula and Google Sheet keep working.
import type { Question } from '../components/Quiz';
import {
  AG_ADVISE, AG_EXPLAIN, AG_LEAD_TYPE, AG_LINES, AG_SPEED, CONTACT_METHODS, PH_COVERAGE, PH_DECISION, PH_EXPLAIN, PH_MATTERS, PH_TIMING,
} from '../../supabase/functions/_shared/matching';
import { countiesFor, countyKeysFor, STATE_NAMES } from './geo';
import { LANGUAGES, languageOptionLabel, NO_LANGUAGE_PREFERENCE, OTHER_LANGUAGE } from './languages';

const LANGUAGE_NAMES = LANGUAGES.map((l) => l.name);

export const POLICYHOLDER_QUIZ: Question[] = [
  { id: 'state', type: 'single', title: 'Which state do you live in? 📍', options: [...STATE_NAMES, 'Another state'],
    es: { title: '¿En qué estado vives? 📍' } },
  { id: 'county', type: 'dropdown', title: 'Which county? 🗺️', hint: 'Helps us match you with an agent near you.',
    optionsFrom: (a) => countiesFor(a.state as string),
    es: { title: '¿En qué condado? 🗺️', hint: 'Nos ayuda a encontrarte un agente cerca de ti.' } },
  { id: 'coverage', type: 'multi', title: 'What kind of coverage are you looking for? 🛡️', hint: 'Pick all that apply. We currently match personal insurance and life insurance only.', options: [...PH_COVERAGE],
    es: { title: '¿Qué tipo de cobertura buscas? 🛡️', hint: 'Elige todas las que apliquen. Por ahora trabajamos solo con seguros personales y de vida.' } },
  { id: 'contactMethod', type: 'single', title: 'How do you want to hear from your agent? 📩', options: [...CONTACT_METHODS],
    es: { title: '¿Cómo quieres que tu agente se comunique contigo? 📩' } },
  { id: 'language', type: 'dropdown', title: 'What language do you prefer? 🗣️', hint: 'The language you would like your agent to speak with you.',
    options: [NO_LANGUAGE_PREFERENCE, ...LANGUAGE_NAMES, OTHER_LANGUAGE], otherLabel: OTHER_LANGUAGE, labelFor: languageOptionLabel,
    es: { title: '¿En qué idioma prefieres que te atiendan? 🗣️', hint: 'El idioma en el que quieres que tu agente hable contigo.' } },
  { id: 'explainStyle', type: 'single', title: 'How should your agent explain things? 💡', options: [...PH_EXPLAIN],
    es: { title: '¿Cómo quieres que tu agente te explique las cosas? 💡' } },
  { id: 'decisionStyle', type: 'single', title: 'How do you like to make decisions? 🧭', options: [...PH_DECISION],
    es: { title: '¿Cómo te gusta tomar decisiones? 🧭' } },
  { id: 'timing', type: 'single', title: 'How soon do you need coverage? ⏳', options: [...PH_TIMING],
    es: { title: '¿Para cuándo necesitas la cobertura? ⏳' } },
  { id: 'mattersMost', type: 'single', title: 'What matters most in an agent? 🎯', options: [...PH_MATTERS],
    es: { title: '¿Qué es lo más importante para ti en un agente? 🎯' } },
  { id: 'contact', type: 'text', title: "Lastly... let's keep the connection alive! 🔗",
    hint: "Your contact info is shared only with the one agent you're matched with, and only once you're matched. We don't share your quiz answers, and we don't spam.",
    fields: [{ id: 'phone', label: 'Your phone number', placeholder: '(973) 555-0100', optional: true, keyboard: 'phone-pad' }, { id: 'zip', label: 'ZIP code', placeholder: '07102', optional: true, keyboard: 'number-pad' }],
    es: {
      title: '¡Por último, mantengámonos en contacto! 🔗',
      hint: 'Tu información de contacto solo se comparte con el agente que te asignemos, y solo después de confirmar la coincidencia. No compartimos tus respuestas y no enviamos spam.',
      fields: { phone: { label: 'Tu número de teléfono' }, zip: { label: 'Código postal' } },
    } },
];

export const AGENT_QUIZ: Question[] = [
  { id: 'licensedStates', type: 'multi', title: 'Which states are you licensed in? 📍',
    hint: 'You will only be matched with people who live in these states.', options: [...STATE_NAMES] },
  { id: 'contactMethod', type: 'single', title: 'How do you prefer to talk with clients? 📱', options: [...CONTACT_METHODS] },
  { id: 'languages', type: 'dropdown', multiple: true, title: 'What languages can you serve clients in? 🗣️',
    hint: 'Pick every language you can explain a full policy in, spoken and written.',
    options: [...LANGUAGE_NAMES, OTHER_LANGUAGE], otherLabel: OTHER_LANGUAGE, labelFor: languageOptionLabel },
  { id: 'explains', type: 'single', title: 'How do you explain coverage? 💡', options: [...AG_EXPLAIN] },
  { id: 'advises', type: 'single', title: 'How do you advise clients? 🧭', options: [...AG_ADVISE] },
  { id: 'speed', type: 'single', title: 'How fast can you reach a brand-new lead? ⚡', options: [...AG_SPEED] },
  { id: 'bestLeadType', type: 'single', title: 'Which leads do you work best with? 🎯', options: [...AG_LEAD_TYPE] },
  { id: 'lines', type: 'multi', title: 'Which lines do you write? 🛡️', options: [...AG_LINES] },
  { id: 'counties', type: 'dropdown', multiple: true, title: 'Which counties do you mainly serve? 🗺️',
    hint: 'Optional. Used to break ties between equally good matches.', optional: true,
    optionsFrom: (a) => countyKeysFor((a.licensedStates as string[]) ?? []) },
  { id: 'id', type: 'text', title: "What's your National Producer Number (NPN)? 🪪",
    hint: 'We use it to verify your license in each state you picked. It is never shared.',
    fields: [{ id: 'license', label: 'National Producer Number (NPN)', placeholder: 'e.g. 19876543', keyboard: 'number-pad' }, { id: 'phone', label: 'Your phone number', placeholder: '(973) 555-0100', optional: true, keyboard: 'phone-pad' }] },
];
