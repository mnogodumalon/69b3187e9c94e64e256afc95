// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface KursVerwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    kursname?: string;
    kursbeschreibung?: string;
    kurstyp?: LookupValue;
    schwierigkeitsgrad?: LookupValue;
    startdatum?: string; // Format: YYYY-MM-DD oder ISO String
    enddatum?: string; // Format: YYYY-MM-DD oder ISO String
    strasse?: string;
    hausnummer?: string;
    postleitzahl?: string;
    stadt?: string;
    raum?: string;
    max_teilnehmer?: number;
    preis?: number;
    kursleiter?: string; // applookup -> URL zu 'KursleiterVerwaltung' Record
  };
}

export interface TeilnehmerAnmeldung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    tn_email?: string;
    tn_telefon?: string;
    tn_geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    tn_anmerkungen?: string;
    tn_datenschutz?: boolean;
    kurs?: string; // applookup -> URL zu 'KursVerwaltung' Record
    tn_vorname?: string;
    tn_nachname?: string;
  };
}

export interface KursleiterVerwaltung {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    nachname?: string;
    email?: string;
    telefon?: string;
    qualifikationen?: string;
    yoga_stile?: LookupValue[];
    profilbild?: string;
    vorname?: string;
  };
}

export const APP_IDS = {
  KURS_VERWALTUNG: '69b3186213a4ecabcd9dd952',
  TEILNEHMER_ANMELDUNG: '69b318630c18e5e5bf231864',
  KURSLEITER_VERWALTUNG: '69b3185fa9e25f2ff0f4182c',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'kurs_verwaltung': {
    kurstyp: [{ key: "vinyasa", label: "Vinyasa Yoga" }, { key: "yin", label: "Yin Yoga" }, { key: "ashtanga", label: "Ashtanga Yoga" }, { key: "restorative", label: "Restorative Yoga" }, { key: "kundalini", label: "Kundalini Yoga" }, { key: "power", label: "Power Yoga" }, { key: "bikram", label: "Bikram Yoga" }, { key: "hatha", label: "Hatha Yoga" }],
    schwierigkeitsgrad: [{ key: "anfaenger", label: "Anfänger" }, { key: "fortgeschrittene", label: "Fortgeschrittene" }, { key: "alle", label: "Alle Niveaus" }],
  },
  'kursleiter_verwaltung': {
    yoga_stile: [{ key: "hatha", label: "Hatha Yoga" }, { key: "vinyasa", label: "Vinyasa Yoga" }, { key: "yin", label: "Yin Yoga" }, { key: "ashtanga", label: "Ashtanga Yoga" }, { key: "restorative", label: "Restorative Yoga" }, { key: "kundalini", label: "Kundalini Yoga" }, { key: "power", label: "Power Yoga" }, { key: "bikram", label: "Bikram Yoga" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'kurs_verwaltung': {
    'kursname': 'string/text',
    'kursbeschreibung': 'string/textarea',
    'kurstyp': 'lookup/select',
    'schwierigkeitsgrad': 'lookup/radio',
    'startdatum': 'date/datetimeminute',
    'enddatum': 'date/datetimeminute',
    'strasse': 'string/text',
    'hausnummer': 'string/text',
    'postleitzahl': 'string/text',
    'stadt': 'string/text',
    'raum': 'string/text',
    'max_teilnehmer': 'number',
    'preis': 'number',
    'kursleiter': 'applookup/select',
  },
  'teilnehmer_anmeldung': {
    'tn_email': 'string/email',
    'tn_telefon': 'string/tel',
    'tn_geburtsdatum': 'date/date',
    'tn_anmerkungen': 'string/textarea',
    'tn_datenschutz': 'bool',
    'kurs': 'applookup/select',
    'tn_vorname': 'string/text',
    'tn_nachname': 'string/text',
  },
  'kursleiter_verwaltung': {
    'nachname': 'string/text',
    'email': 'string/email',
    'telefon': 'string/tel',
    'qualifikationen': 'string/textarea',
    'yoga_stile': 'multiplelookup/checkbox',
    'profilbild': 'file',
    'vorname': 'string/text',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateKursVerwaltung = StripLookup<KursVerwaltung['fields']>;
export type CreateTeilnehmerAnmeldung = StripLookup<TeilnehmerAnmeldung['fields']>;
export type CreateKursleiterVerwaltung = StripLookup<KursleiterVerwaltung['fields']>;