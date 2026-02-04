// src/utils/algerianCities.ts
import citiesData from '../data/algerian_cities.json';

// --- MODIFIED: Update Wilaya interface to include tariff fields ---
interface Wilaya {
  wilaya_code: string;
  wilaya_name: string;
  wilaya_name_ascii: string;
  tarif_dom?: number; // Add optional tarif_dom from JSON
  tarif_desk?: number; // Add optional tarif_desk from JSON
  dairas: {
    daira_name: string;
    daira_name_ascii: string;
    communes: {
      commune_name: string;
      commune_name_ascii: string;
    }[];
  }[];
}
// --- END MODIFICATION ---

// --- MODIFIED: Update getWilayas to return tariff fields ---
export const getWilayas = () => {
  // Type assertion for the imported JSON data can improve safety
  const typedCitiesData = citiesData as Wilaya[];

  return typedCitiesData.map((wilaya) => ({
    // Keep existing fields
    code: wilaya.wilaya_code, // Use wilaya_code from JSON for the 'code' property
    name: wilaya.wilaya_name,
    name_ascii: wilaya.wilaya_name_ascii,
    // Add the tariff fields from the JSON data
    tarif_dom: wilaya.tarif_dom,
    tarif_desk: wilaya.tarif_desk
    // Note: We are intentionally *not* including the 'dairas' array here
    // because the OrderForm component only needs the top-level Wilaya info (code, name, tariffs).
    // If you needed dairas here for some other reason, you could include wilaya.dairas.
  }));
  // The return type of this function now implicitly matches the structure expected by OrderForm
  // { code: string; name: string; name_ascii: string; tarif_dom?: number; tarif_desk?: number; }[]
};
// --- END MODIFICATION ---


// --- getDairas function (no changes needed if JSON structure matches interface) ---
export const getDairas = (wilayaCode: string) => {
  // Type assertion for safety
  const typedCitiesData = citiesData as Wilaya[];
  // Find based on wilaya_code from JSON
  const wilaya = typedCitiesData.find((w) => w.wilaya_code === wilayaCode);
  // Map daira properties as before
  return wilaya ? wilaya.dairas.map(daira => ({
    name: daira.daira_name,
    name_ascii: daira.daira_name_ascii
  })) : [];
};
// --- END getDairas ---

// --- getCommunes function (no changes needed if JSON structure matches interface) ---
export const getCommunes = (wilayaCode: string, dairaName: string) => {
   // Type assertion for safety
  const typedCitiesData = citiesData as Wilaya[];
  // Find wilaya based on wilaya_code
  const wilaya = typedCitiesData.find((w) => w.wilaya_code === wilayaCode);
  if (!wilaya) return [];

  // Find daira based on daira_name
  const daira = wilaya.dairas.find(d => d.daira_name === dairaName);
  // Map commune properties as before
  return daira ? daira.communes.map(commune => ({
    name: commune.commune_name,
    name_ascii: commune.commune_name_ascii
  })) : [];
};
// --- END getCommunes ---