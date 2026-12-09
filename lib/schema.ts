import {
  BUSINESS_CITY,
  BUSINESS_COUNTRY,
  BUSINESS_MAP_LINK,
  BUSINESS_POSTAL_CODE,
  BUSINESS_REGION,
  BUSINESS_STREET,
  COMPANY_NAME,
  EMAIL,
  LEGAL_NAME,
  LICENSE_CLASS,
  PHONE_NUMBER,
  ROC_NUMBER,
  SCHEMA_CLOSES,
  SCHEMA_OPEN_DAYS,
  SCHEMA_OPENS,
  SCHEMA_OPENING_HOURS,
  SERVICE_AREAS,
  SITE_URL,
} from "@/lib/constants";

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function openingHoursFields() {
  return {
    openingHours: SCHEMA_OPENING_HOURS,
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [...SCHEMA_OPEN_DAYS],
        opens: SCHEMA_OPENS,
        closes: SCHEMA_CLOSES,
      },
    ],
  };
}

export function postalAddress() {
  return {
    "@type": "PostalAddress",
    streetAddress: BUSINESS_STREET,
    addressLocality: BUSINESS_CITY,
    addressRegion: BUSINESS_REGION,
    postalCode: BUSINESS_POSTAL_CODE,
    addressCountry: BUSINESS_COUNTRY,
  };
}

export function metroAreaServed() {
  return [
    {
      "@type": "AdministrativeArea",
      name: "Phoenix metropolitan area",
      containedInPlace: {
        "@type": "State",
        name: "Arizona",
      },
    },
    ...SERVICE_AREAS.map((city) => ({
      "@type": "City",
      name: city,
      containedInPlace: {
        "@type": "State",
        name: "Arizona",
      },
    })),
  ];
}

/** Electrician / LocalBusiness node shared by the homepage and service pages. */
export function localBusinessSchema() {
  return {
    "@type": ["Electrician", "LocalBusiness"],
    "@id": `${SITE_URL}/#electrician`,
    name: COMPANY_NAME,
    legalName: LEGAL_NAME,
    url: SITE_URL,
    telephone: PHONE_NUMBER,
    email: EMAIL,
    image: `${SITE_URL}/numar-electric-logo-green.png`,
    logo: `${SITE_URL}/numar-electric-logo-green.png`,
    address: postalAddress(),
    hasMap: BUSINESS_MAP_LINK,
    identifier: {
      "@type": "PropertyValue",
      name: "Arizona ROC License",
      value: ROC_NUMBER,
    },
    additionalProperty: [
      {
        "@type": "PropertyValue",
        name: "ROC License",
        value: ROC_NUMBER,
      },
      {
        "@type": "PropertyValue",
        name: "License Classification",
        value: LICENSE_CLASS,
      },
    ],
    areaServed: metroAreaServed(),
    ...openingHoursFields(),
  };
}

export function homepageJsonLd() {
  return {
    "@context": "https://schema.org",
    ...localBusinessSchema(),
  };
}
