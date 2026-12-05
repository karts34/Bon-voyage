export type SupportedLocale = "en" | "ta" | "hi";

export const LOCALE_LABELS: Record<SupportedLocale, string> = {
  en: "English",
  ta: "தமிழ் (Tamil)",
  hi: "हिन्दी (Hindi)",
};

const DICTIONARY: Record<SupportedLocale, Record<string, string>> = {
  en: {
    brand_tagline: "One Journey. Every Possibility.",
    brand_message: "All Transport. All Prices. One AI.",
    nav_home: "Home",
    nav_explore: "Explore",
    nav_compare: "Compare",
    nav_routes: "Route Planner",
    nav_ai: "AI Assistant",
    nav_trips: "My Trips",
    nav_login: "Login",
    nav_get_started: "Get Started",
    nav_profile: "Profile",
    hero_headline: "One Journey. Every Possibility.",
    hero_subtitle:
      "Compare every transport option, discover destinations and plan smarter journeys with AI.",
    search_from: "From",
    search_to: "To",
    search_departure: "Departure",
    search_return: "Return (Optional)",
    search_passengers: "Passengers",
    search_budget: "Budget (INR)",
    search_cta: "Search Journey",
    ai_welcome: "Where would you like to go?",
    demo_notice:
      "Demonstration & estimated figures shown for planning until live partner APIs are connected.",
    budget_remaining: "Remaining Budget",
    budget_estimated: "Estimated Expenses",
    per_person: "Per Person",
  },
  ta: {
    brand_tagline: "ஒரு பயணம். அனைத்து வாய்ப்புகளும்.",
    brand_message: "அனைத்து போக்குவரத்து. அனைத்து கட்டணங்கள். ஒரே AI.",
    nav_home: "முகப்பு",
    nav_explore: "ஆராய்",
    nav_compare: "ஒப்பிடு",
    nav_routes: "வழித்தடம்",
    nav_ai: "AI உதவியாளர்",
    nav_trips: "என் பயணங்கள்",
    nav_login: "உள்நுழைக",
    nav_get_started: "தொடங்கு",
    nav_profile: "சுயவிவரம்",
    hero_headline: "ஒரு பயணம். அனைத்து வாய்ப்புகளும்.",
    hero_subtitle:
      "அனைத்து போக்குவரத்துகளையும் ஒப்பிடுங்கள், இடங்களை கண்டறியுங்கள், AI உடன் சிறப்பாக திட்டமிடுங்கள்.",
    search_from: "புறப்படும் இடம்",
    search_to: "சேருமிடம்",
    search_departure: "புறப்படும் தேதி",
    search_return: "திரும்பும் தேதி",
    search_passengers: "பயணிகள்",
    search_budget: "பட்ஜெட் (INR)",
    search_cta: "பயணம் தேடு",
    ai_welcome: "நீங்கள் எங்கு செல்ல விரும்புகிறீர்கள்?",
    demo_notice:
      "நேரலை கூட்டாளர் APIகள் இணைக்கப்படும் வரை திட்டமிடலுக்கான மாதிரி மற்றும் மதிப்பீட்டு கட்டணங்கள் காட்டப்படுகின்றன.",
    budget_remaining: "மீதமுள்ள பட்ஜெட்",
    budget_estimated: "மதிப்பிடப்பட்ட செலவு",
    per_person: "ஒரு நபருக்கு",
  },
  hi: {
    brand_tagline: "एक यात्रा। हर संभावना।",
    brand_message: "सभी परिवहन। सभी किराए। एक AI।",
    nav_home: "होम",
    nav_explore: "खोजें",
    nav_compare: "तुलना",
    nav_routes: "रूट प्लानर",
    nav_ai: "AI सहायक",
    nav_trips: "मेरी यात्राएं",
    nav_login: "लॉगिन",
    nav_get_started: "शुरू करें",
    nav_profile: "प्रोफ़ाइल",
    hero_headline: "एक यात्रा। हर संभावना।",
    hero_subtitle:
      "हर परिवहन विकल्प की तुलना करें, गंतव्य खोजें और AI के साथ स्मार्ट यात्रा की योजना बनाएं।",
    search_from: "कहां से",
    search_to: "कहां तक",
    search_departure: "प्रस्थान तिथि",
    search_return: "वापसी तिथि",
    search_passengers: "यात्री",
    search_budget: "बजट (INR)",
    search_cta: "यात्रा खोजें",
    ai_welcome: "आप कहां जाना चाहेंगे?",
    demo_notice:
      "लाइव पार्टनर API जुड़ने तक योजना के लिए उदाहरणात्मक और अनुमानित दरें दिखाई जा रही हैं।",
    budget_remaining: "शेष बजट",
    budget_estimated: "अनुमानित खर्च",
    per_person: "प्रति व्यक्ति",
  },
};

export function translate(locale: SupportedLocale, key: string): string {
  return DICTIONARY[locale]?.[key] ?? DICTIONARY.en[key] ?? key;
}

export function formatLocalizedDate(
  dateStr: string,
  locale: SupportedLocale = "en"
): string {
  try {
    const dt = new Date(dateStr);
    if (Number.isNaN(dt.getTime())) return dateStr;
    const tag = locale === "ta" ? "ta-IN" : locale === "hi" ? "hi-IN" : "en-IN";
    return new Intl.DateTimeFormat(tag, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(dt);
  } catch {
    return dateStr;
  }
}
