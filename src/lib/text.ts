import type { Lang } from "./types";

/** Words a buyer sees. A native speaker still has to check the Nepali. */
export const TEXT = {
  "en": {
    "name": "Your name",
    "phone": "Phone number (WhatsApp)",
    "want": "I want to",
    "buy": "Buy",
    "rent": "Rent",
    "when": "When?",
    "w1": "Within 3 months",
    "w2": "Later this year",
    "w3": "Just looking",
    "ok": "You can message me on WhatsApp about this apartment.",
    "see": "See prices",
    "b3": "3-bedroom, to buy",
    "r2": "2-bedroom, to rent",
    "pick": "Choose a time",
    "done": "Done! Your visit is booked:",
    "remind": "We will remind you the day before and 1 hour before.",
    "auto": "WhatsApp, automatic reply",
    "other": "नेपाली"
  },
  "ne": {
    "name": "तपाईंको नाम",
    "phone": "फोन नम्बर (WhatsApp)",
    "want": "म चाहन्छु",
    "buy": "किन्न",
    "rent": "भाडामा लिन",
    "when": "कहिले?",
    "w1": "३ महिनाभित्र",
    "w2": "यो वर्षपछि",
    "w3": "हेर्दै मात्र",
    "ok": "यो अपार्टमेन्टबारे मलाई WhatsApp मा सन्देश पठाउन सक्नुहुन्छ।",
    "see": "मूल्य हेर्नुहोस्",
    "b3": "३ बेडरुम, किन्न",
    "r2": "२ बेडरुम, भाडामा",
    "pick": "समय छान्नुहोस्",
    "done": "भयो! तपाईंको भ्रमण बुक भयो:",
    "remind": "हामी एक दिन अघि र एक घण्टा अघि सम्झाउनेछौं।",
    "auto": "WhatsApp, स्वचालित जवाफ",
    "other": "English"
  }
} satisfies Record<Lang, Record<string, string>>;
