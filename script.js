
/* =====================================================
   BHARAT CROPAI - COMPLETE SCRIPT.JS
   Real mandi data + 30-day history + price graph
===================================================== */

const MANDI_API = "https://api.dharun.dev/v1/mandi";
const COMMODITIES_API = "https://api.dharun.dev/v1/mandi/commodities";
const BACKEND_URL = "http://127.0.0.1:3000";

let currentLanguage = "en";
let currentChartRecords = [];

/* =====================================================
   1. LANGUAGE TRANSLATIONS
===================================================== */

const translations = {
    en: {
        welcome: "Welcome to Bharat CropAI. Select your crop and market to check mandi prices.",
        loading: "Fetching real mandi prices. Please wait...",
        selectCrop: "Please select a crop.",
        selectState: "Please select a state.",
        selectDistrict: "Please select a district.",
        selectMarket: "Please select a market.",
        noRecords: "No price records were found for this selected market.",
        error: "Unable to fetch mandi data. Please try again.",
        latestPrice: "Latest Reported Price",
        minPrice: "Minimum Price",
        maxPrice: "Maximum Price",
        modalPrice: "Modal Price",
        history: "Previous 30-Day Price History",
        possibleFactors: "Factors That May Affect Prices",
        noHistory: "No historical price records are available.",
        marketMismatch: "No matching market was found. Available markets are:",
        noStateRecords: "No records were returned for this crop in this state.",
        dataNote: "Prices are actual reported mandi prices in rupees per quintal.",
        estimateNote: "This website does not guarantee future prices.",
        backendNote: "Backend connection is unavailable. Mandi data will still be checked."
    },

    kn: {
        welcome: "ಭಾರತ್ ಕ್ರಾಪ್ AI ಗೆ ಸ್ವಾಗತ. ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ಬೆಳೆ ಮತ್ತು ಮಾರುಕಟ್ಟೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
        loading: "ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳನ್ನು ಪಡೆಯಲಾಗುತ್ತಿದೆ. ದಯವಿಟ್ಟು ಕಾಯಿರಿ...",
        selectCrop: "ದಯವಿಟ್ಟು ಬೆಳೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
        selectState: "ದಯವಿಟ್ಟು ರಾಜ್ಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
        selectDistrict: "ದಯವಿಟ್ಟು ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
        selectMarket: "ದಯವಿಟ್ಟು ಮಾರುಕಟ್ಟೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
        noRecords: "ಆಯ್ಕೆ ಮಾಡಿದ ಮಾರುಕಟ್ಟೆಗೆ ಬೆಲೆ ದಾಖಲೆಗಳು ಲಭ್ಯವಿಲ್ಲ.",
        error: "ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        latestPrice: "ಇತ್ತೀಚಿನ ವರದಿಯಾದ ಬೆಲೆ",
        minPrice: "ಕನಿಷ್ಠ ಬೆಲೆ",
        maxPrice: "ಗರಿಷ್ಠ ಬೆಲೆ",
        modalPrice: "ಮಾದರಿ ಬೆಲೆ",
        history: "ಹಿಂದಿನ 30 ದಿನಗಳ ಬೆಲೆ ಇತಿಹಾಸ",
        possibleFactors: "ಬೆಲೆಯ ಮೇಲೆ ಪರಿಣಾಮ ಬೀರುವ ಅಂಶಗಳು",
        noHistory: "ಹಿಂದಿನ ಬೆಲೆ ದಾಖಲೆಗಳು ಲಭ್ಯವಿಲ್ಲ.",
        marketMismatch: "ಹೊಂದಾಣಿಕೆಯ ಮಾರುಕಟ್ಟೆ ಕಂಡುಬಂದಿಲ್ಲ. ಲಭ್ಯವಿರುವ ಮಾರುಕಟ್ಟೆಗಳು:",
        noStateRecords: "ಈ ರಾಜ್ಯದಲ್ಲಿ ಈ ಬೆಳೆಗೆ ದಾಖಲೆಗಳು ಲಭ್ಯವಿಲ್ಲ.",
        dataNote: "ಬೆಲೆಗಳು ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ ರೂಪಾಯಿಗಳಲ್ಲಿ ವರದಿಯಾದ ನೈಜ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳಾಗಿವೆ.",
        estimateNote: "ಭವಿಷ್ಯದ ಬೆಲೆಗಳಿಗೆ ಈ ವೆಬ್‌ಸೈಟ್ ಖಾತರಿ ನೀಡುವುದಿಲ್ಲ.",
        backendNote: "ಬ್ಯಾಕೆಂಡ್ ಸಂಪರ್ಕ ಲಭ್ಯವಿಲ್ಲ. ಆದರೂ ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತದೆ."
    },

    hi: {
        welcome: "भारत क्रॉप AI में आपका स्वागत है। मंडी भाव देखने के लिए फसल और बाजार चुनें।",
        loading: "मंडी के भाव प्राप्त किए जा रहे हैं। कृपया प्रतीक्षा करें...",
        selectCrop: "कृपया फसल चुनें।",
        selectState: "कृपया राज्य चुनें।",
        selectDistrict: "कृपया जिला चुनें।",
        selectMarket: "कृपया बाजार चुनें।",
        noRecords: "इस बाजार के लिए मूल्य रिकॉर्ड उपलब्ध नहीं हैं।",
        error: "मंडी का डेटा प्राप्त नहीं हो सका। कृपया पुनः प्रयास करें।",
        latestPrice: "नवीनतम रिपोर्ट किया गया मूल्य",
        minPrice: "न्यूनतम मूल्य",
        maxPrice: "अधिकतम मूल्य",
        modalPrice: "मॉडल मूल्य",
        history: "पिछले 30 दिनों का मूल्य इतिहास",
        possibleFactors: "कीमतों को प्रभावित करने वाले कारक",
        noHistory: "ऐतिहासिक मूल्य रिकॉर्ड उपलब्ध नहीं हैं।",
        marketMismatch: "बाजार नहीं मिला। उपलब्ध बाजार:",
        noStateRecords: "इस राज्य में इस फसल का रिकॉर्ड नहीं मिला।",
        dataNote: "कीमतें रुपये प्रति क्विंटल में वास्तविक मंडी रिकॉर्ड हैं।",
        estimateNote: "यह वेबसाइट भविष्य की कीमतों की गारंटी नहीं देती।",
        backendNote: "बैकएंड कनेक्शन उपलब्ध नहीं है। फिर भी मंडी डेटा की जांच होगी।"
    },

    te: {
        welcome: "భారత్ క్రాప్ AI కి స్వాగతం. ధరలను చూడటానికి పంట మరియు మార్కెట్‌ను ఎంచుకోండి.",
        loading: "మార్కెట్ ధరలను పొందుతున్నాము. దయచేసి వేచి ఉండండి...",
        selectCrop: "దయచేసి పంటను ఎంచుకోండి.",
        selectState: "దయచేసి రాష్ట్రాన్ని ఎంచుకోండి.",
        selectDistrict: "దయచేసి జిల్లాను ఎంచుకోండి.",
        selectMarket: "దయచేసి మార్కెట్‌ను ఎంచుకోండి.",
        noRecords: "ఎంచుకున్న మార్కెట్‌కు ధరల రికార్డులు లేవు.",
        error: "మార్కెట్ డేటాను పొందలేకపోయాము. మళ్లీ ప్రయత్నించండి.",
        latestPrice: "తాజా నివేదించిన ధర",
        minPrice: "కనిష్ట ధర",
        maxPrice: "గరిష్ట ధర",
        modalPrice: "మోడల్ ధర",
        history: "గత 30 రోజుల ధరల చరిత్ర",
        possibleFactors: "ధరలను ప్రభావితం చేసే అంశాలు",
        noHistory: "గత ధరల రికార్డులు అందుబాటులో లేవు.",
        marketMismatch: "సరిపోలిన మార్కెట్ కనబడలేదు. అందుబాటులో ఉన్న మార్కెట్లు:",
        noStateRecords: "ఈ రాష్ట్రంలో ఈ పంటకు రికార్డులు లేవు.",
        dataNote: "ధరలు క్వింటాల్‌కు రూపాయల్లో నివేదించిన నిజమైన మార్కెట్ ధరలు.",
        estimateNote: "భవిష్యత్తు ధరలకు ఈ వెబ్‌సైట్ హామీ ఇవ్వదు.",
        backendNote: "బ్యాకెండ్ కనెక్షన్ అందుబాటులో లేదు. అయినప్పటికీ మార్కెట్ డేటా తనిఖీ చేయబడుతుంది."
    },

    ta: {
        welcome: "பாரத் கிராப் AI க்கு வரவேற்கிறோம். விலைகளைப் பார்க்க பயிர் மற்றும் சந்தையைத் தேர்ந்தெடுக்கவும்.",
        loading: "சந்தை விலைகள் பெறப்படுகின்றன. காத்திருக்கவும்...",
        selectCrop: "பயிரைத் தேர்ந்தெடுக்கவும்.",
        selectState: "மாநிலத்தைத் தேர்ந்தெடுக்கவும்.",
        selectDistrict: "மாவட்டத்தைத் தேர்ந்தெடுக்கவும்.",
        selectMarket: "சந்தையைத் தேர்ந்தெடுக்கவும்.",
        noRecords: "இந்த சந்தைக்கு விலை பதிவுகள் கிடைக்கவில்லை.",
        error: "சந்தைத் தரவைப் பெற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.",
        latestPrice: "சமீபத்திய அறிவிக்கப்பட்ட விலை",
        minPrice: "குறைந்தபட்ச விலை",
        maxPrice: "அதிகபட்ச விலை",
        modalPrice: "சராசரி பரிவர்த்தனை விலை",
        history: "கடந்த 30 நாட்களின் விலை வரலாறு",
        possibleFactors: "விலையைப் பாதிக்கும் காரணிகள்",
        noHistory: "வரலாற்று விலை பதிவுகள் இல்லை.",
        marketMismatch: "சந்தை பொருந்தவில்லை. கிடைக்கும் சந்தைகள்:",
        noStateRecords: "இந்த மாநிலத்தில் இந்த பயிருக்கு பதிவுகள் இல்லை.",
        dataNote: "விலைகள் ஒரு குவிண்டாலுக்கு ரூபாயில் உள்ள உண்மையான சந்தை பதிவுகள்.",
        estimateNote: "எதிர்கால விலைகளுக்கு இந்த இணையதளம் உத்தரவாதம் அளிக்காது.",
        backendNote: "பின்தள இணைப்பு இல்லை. இருப்பினும் சந்தைத் தரவு சரிபார்க்கப்படும்."
    },

    ml: {
        welcome: "ഭാരത് ക്രോപ്പ് AI ലേക്ക് സ്വാഗതം. വിലകൾ അറിയാൻ വിളയും വിപണിയും തിരഞ്ഞെടുക്കുക.",
        loading: "വിപണി വിലകൾ ലഭ്യമാക്കുന്നു. ദയവായി കാത്തിരിക്കുക...",
        selectCrop: "വിള തിരഞ്ഞെടുക്കുക.",
        selectState: "സംസ്ഥാനം തിരഞ്ഞെടുക്കുക.",
        selectDistrict: "ജില്ല തിരഞ്ഞെടുക്കുക.",
        selectMarket: "വിപണി തിരഞ്ഞെടുക്കുക.",
        noRecords: "ഈ വിപണിയിൽ വില രേഖകൾ ലഭ്യമല്ല.",
        error: "വിപണി വിവരങ്ങൾ ലഭ്യമാക്കാനായില്ല. വീണ്ടും ശ്രമിക്കുക.",
        latestPrice: "ഏറ്റവും പുതിയ റിപ്പോർട്ട് ചെയ്ത വില",
        minPrice: "കുറഞ്ഞ വില",
        maxPrice: "കൂടിയ വില",
        modalPrice: "മോഡൽ വില",
        history: "കഴിഞ്ഞ 30 ദിവസത്തെ വില ചരിത്രം",
        possibleFactors: "വിലയെ ബാധിക്കുന്ന ഘടകങ്ങൾ",
        noHistory: "ചരിത്രപരമായ വില രേഖകൾ ലഭ്യമല്ല.",
        marketMismatch: "വിപണി കണ്ടെത്താനായില്ല. ലഭ്യമായ വിപണികൾ:",
        noStateRecords: "ഈ സംസ്ഥാനത്ത് ഈ വിളയ്ക്ക് രേഖകളില്ല.",
        dataNote: "വിലകൾ ഒരു ക്വിന്റലിന് രൂപയിൽ റിപ്പോർട്ട് ചെയ്ത യഥാർത്ഥ വിപണി വിലകളാണ്.",
        estimateNote: "ഭാവിയിലെ വിലകൾക്ക് ഈ വെബ്സൈറ്റ് ഉറപ്പ് നൽകുന്നില്ല.",
        backendNote: "ബാക്ക്എൻഡ് കണക്ഷൻ ലഭ്യമല്ല. എങ്കിലും വിപണി ഡാറ്റ പരിശോധിക്കും."
    }
};


/* =====================================================
   2. LANGUAGE CHANGE
===================================================== */

function changeLanguage() {
    const languageElement = document.getElementById("language");

    if (!languageElement) return;

    currentLanguage = languageElement.value || "en";

    const selectedTranslations =
        translations[currentLanguage] || translations.en;

    document.querySelectorAll("[data-i18n]").forEach(element => {
        const key = element.getAttribute("data-i18n");

        if (selectedTranslations[key]) {
            element.textContent = selectedTranslations[key];
        }
    });

    speakWelcome();
}


/* =====================================================
   3. VOICE ASSISTANCE
===================================================== */

function speakText(message) {
    if (!("speechSynthesis" in window)) {
        alert("Voice assistance is not supported in this browser.");
        return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);

    const languageCodes = {
        en: "en-IN",
        kn: "kn-IN",
        hi: "hi-IN",
        te: "te-IN",
        ta: "ta-IN",
        ml: "ml-IN"
    };

    speech.lang = languageCodes[currentLanguage] || "en-IN";
    speech.rate = 0.9;

    window.speechSynthesis.speak(speech);
}

function speakWelcome() {
    const message =
        translations[currentLanguage]?.welcome ||
        translations.en.welcome;

    speakText(message);
}


/* =====================================================
   4. OTHER CROP INPUT
===================================================== */

function handleOtherCrop() {
    const cropElement = document.getElementById("crop");
    const otherCropElement = document.getElementById("otherCrop");

    if (!cropElement || !otherCropElement) return;

    const selectedCrop = cropElement.value.toLowerCase();

    if (selectedCrop === "other") {
        otherCropElement.style.display = "block";
    } else {
        otherCropElement.style.display = "none";
        otherCropElement.value = "";
    }
}


/* =====================================================
   5. COMMON HELPER FUNCTIONS
===================================================== */

function getText(key) {
    return translations[currentLanguage]?.[key] ||
        translations.en[key] ||
        key;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function normalizeName(value) {
    return String(value || "")
        .toLowerCase()
        .trim()
        .replace(/belagavi/g, "belgaum")
        .replace(/bangalore/g, "bengaluru")
        .replace(/apmc/g, "")
        .replace(/[^a-z0-9]/g, "");
}

function getDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatRupees(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "Not reported";
    }

    return "₹" + number.toLocaleString("en-IN");
}

function getModalPrice(record) {
    return Number(
        record.modal_price ??
        record.modal ??
        record.modalPrice ??
        0
    );
}

function getMinPrice(record) {
    return Number(
        record.min_price ??
        record.min ??
        record.minPrice ??
        0
    );
}

function getMaxPrice(record) {
    return Number(
        record.max_price ??
        record.max ??
        record.maxPrice ??
        0
    );
}

function getRecordDate(record) {
    return (
        record.arrival_date ||
        record.date ||
        record.price_date ||
        ""
    );
}

function parseRecordDate(value) {
    if (!value) return null;

    const text = String(value).trim();

    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
        const [year, month, day] = text.split("-").map(Number);
        return new Date(year, month - 1, day);
    }

    // DD/MM/YYYY
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(text)) {
        const [day, month, year] = text.split("/").map(Number);
        return new Date(year, month - 1, day);
    }

    const parsed = new Date(text);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
}


/* =====================================================
   6. FETCH JSON SAFELY
===================================================== */

async function fetchJSON(url) {
    const response = await fetch(url);

    let body;

    try {
        body = await response.json();
    } catch {
        throw new Error("The API returned an invalid response.");
    }

    if (!response.ok) {
        throw new Error(
            body?.error?.message ||
            body?.message ||
            `API request failed: ${response.status}`
        );
    }

    return body;
}


/* =====================================================
   7. SEND DETAILS TO YOUR BACKEND
===================================================== */

async function sendCropToBackend(crop, state, district, market) {
    try {
        const response = await fetch(
            `${BACKEND_URL}/api/crop-request`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    crop,
                    state,
                    district,
                    market
                })
            }
        );

        if (!response.ok) {
            throw new Error("Backend request failed.");
        }

        return await response.json();

    } catch (error) {
        console.warn(getText("backendNote"), error);
        return null;
    }
}


/* =====================================================
   8. FIND THE CORRECT COMMODITY NAME
===================================================== */

async function getAvailableCommodities(state) {
    const params = new URLSearchParams({
        state: state
    });

    const body = await fetchJSON(
        `${COMMODITIES_API}?${params.toString()}`
    );

    if (!Array.isArray(body.data)) {
        return [];
    }

    return body.data.map(item => {
        if (typeof item === "string") {
            return item;
        }

        return (
            item.commodity ||
            item.name ||
            item.commodity_name ||
            item.value ||
            ""
        );
    }).filter(Boolean);
}


function getCropAliases(crop) {
    const aliases = {
        rice: [
            "Paddy(Dhan)(Common)",
            "Paddy",
            "Rice"
        ],

        wheat: [
            "Wheat"
        ],

        maize: [
            "Maize",
            "Maize (Yellow)",
            "Corn"
        ],

        corn: [
            "Maize",
            "Corn"
        ],

        tomato: [
            "Tomato"
        ],

        onion: [
            "Onion"
        ],

        potato: [
            "Potato"
        ],

        cotton: [
            "Cotton"
        ],

        sugarcane: [
            "Sugarcane"
        ],

        groundnut: [
            "Groundnut"
        ],

        soybean: [
            "Soyabean",
            "Soybean"
        ],

        jowar: [
            "Jowar",
            "Sorghum"
        ],

        bajra: [
            "Bajra",
            "Pearl Millet"
        ],

        ragi: [
            "Ragi",
            "Finger Millet"
        ],

        banana: [
            "Banana"
        ],

        chilli: [
            "Green Chilli",
            "Chilli",
            "Dry Chillies"
        ],

        turmeric: [
            "Turmeric"
        ],

        garlic: [
            "Garlic"
        ],

        cabbage: [
            "Cabbage"
        ],

        cauliflower: [
            "Cauliflower"
        ],

        carrot: [
            "Carrot"
        ],

        beans: [
            "Beans"
        ],

        grapes: [
            "Grapes"
        ],

        mango: [
            "Mango"
        ],

        orange: [
            "Orange"
        ],

        coconut: [
            "Coconut"
        ],

        sunflower: [
            "Sunflower"
        ],

        mustard: [
            "Mustard"
        ],

        peas: [
            "Peas"
        ],

        lemon: [
            "Lemon"
        ]
    };

    const key = crop.toLowerCase().trim();

    return aliases[key] || [crop];
}


function findCommodityName(selectedCrop, availableCommodities) {
    const aliases = getCropAliases(selectedCrop);

    // First try exact matching
    for (const alias of aliases) {
        const match = availableCommodities.find(item =>
            normalizeName(item) === normalizeName(alias)
        );

        if (match) return match;
    }

    // Then try partial matching
    for (const alias of aliases) {
        const match = availableCommodities.find(item => {
            const available = normalizeName(item);
            const requested = normalizeName(alias);

            return available.includes(requested) ||
                requested.includes(available);
        });

        if (match) return match;
    }

    // Use the first known Agmarknet name if the list
    // does not contain a matching entry.
    return aliases[0];
}


/* =====================================================
   9. FETCH PRICES FOR ONE DATE
===================================================== */

async function fetchPricesForDate(commodity, state, date) {
    const params = new URLSearchParams({
        commodity: commodity,
        state: state,
        date: date,
        limit: "1000"
    });

    const url = `${MANDI_API}?${params.toString()}`;

    const body = await fetchJSON(url);

    return Array.isArray(body.data) ? body.data : [];
}


/* =====================================================
   10. FETCH LAST 30 DAYS OF PRICE RECORDS
===================================================== */

async function fetchHistory(commodity, state, district, market) {
    const dates = [];

    for (let i = 29; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        dates.push(getDateString(date));
    }

    const results = [];

    // Five requests at a time
    for (let i = 0; i < dates.length; i += 5) {
        const batch = dates.slice(i, i + 5);

        const batchResults = await Promise.all(
            batch.map(async date => {
                try {
                    return await fetchPricesForDate(
                        commodity,
                        state,
                        date
                    );
                } catch (error) {
                    console.warn(
                        "Date request failed:",
                        date,
                        error
                    );

                    return [];
                }
            })
        );

        results.push(...batchResults.flat());
    }

    console.log("All statewide records:", results.length);

    // Match district and market after fetching
    const wantedDistrict = normalizeName(district);
    const wantedMarket = normalizeName(market);

    const filtered = results.filter(record => {
        const recordDistrict = normalizeName(record.district);
        const recordMarket = normalizeName(record.market);

        const districtMatches =
            !wantedDistrict ||
            recordDistrict === wantedDistrict ||
            recordDistrict.includes(wantedDistrict) ||
            wantedDistrict.includes(recordDistrict);

        const marketMatches =
            !wantedMarket ||
            recordMarket === wantedMarket ||
            recordMarket.includes(wantedMarket) ||
            wantedMarket.includes(recordMarket);

        return districtMatches && marketMatches;
    });

    console.log("Selected market records:", filtered.length);
    console.log("Sample API records:", results.slice(0, 5));

    return {
        allRecords: results,
        matchingRecords: filtered
    };
}


/* =====================================================
   11. DISPLAY AVAILABLE MARKETS IF NO MATCH
===================================================== */

function displayAvailableMarkets(records, district) {
    const result = document.getElementById("result");

    if (!result) return;

    const wantedDistrict = normalizeName(district);

    const districtRecords = records.filter(record => {
        return normalizeName(record.district).includes(wantedDistrict);
    });

    const sourceRecords =
        districtRecords.length > 0 ? districtRecords : records;

    const marketNames = [
        ...new Set(
            sourceRecords
                .map(record => record.market)
                .filter(Boolean)
        )
    ];

    if (marketNames.length === 0) {
        result.innerHTML = `
            <div class="result-message">
                <h3>${escapeHTML(getText("noStateRecords"))}</h3>
                <p>${escapeHTML(getText("noRecords"))}</p>
            </div>
        `;

        return;
    }

    result.innerHTML = `
        <div class="result-message">
            <h3>${escapeHTML(getText("marketMismatch"))}</h3>

            <ul>
                ${marketNames.slice(0, 20).map(name =>
                    `<li>${escapeHTML(name)}</li>`
                ).join("")}
            </ul>

            <p>
                Please check the market name and select
                a market that appears in the available records.
            </p>
        </div>
    `;
}


/* =====================================================
   12. DISPLAY PRICE RESULTS
===================================================== */

function displayMandiResults(records, crop, state, district, market) {
    const result = document.getElementById("result");

    if (!result) return;

    if (!records || records.length === 0) {
        result.innerHTML = `
            <div class="result-message">
                <h3>${escapeHTML(getText("noRecords"))}</h3>

                <p>
                    Crop: ${escapeHTML(crop)}
                </p>

                <p>
                    Location: ${escapeHTML(district)}, ${escapeHTML(state)}
                </p>

                <p>
                    Market: ${escapeHTML(market)}
                </p>

                <p>
                    The mandi service did not return matching
                    records for this market in the available period.
                    This does not mean the crop has no market price.
                </p>
            </div>
        `;

        return;
    }

    // Sort newest date first
    records.sort((a, b) => {
        const dateA = parseRecordDate(getRecordDate(a));
        const dateB = parseRecordDate(getRecordDate(b));

        return (dateB?.getTime() || 0) -
            (dateA?.getTime() || 0);
    });

    const latest = records[0];

    const modal = getModalPrice(latest);
    const minimum = getMinPrice(latest);
    const maximum = getMaxPrice(latest);

    result.innerHTML = `
        <div class="price-results">

            <h2>${escapeHTML(getText("latestPrice"))}</h2>

            <div class="price-summary">

                <div class="price-card">
                    <h3>${escapeHTML(getText("modalPrice"))}</h3>
                    <p>${formatRupees(modal)}</p>
                </div>

                <div class="price-card">
                    <h3>${escapeHTML(getText("minPrice"))}</h3>
                    <p>${formatRupees(minimum)}</p>
                </div>

                <div class="price-card">
                    <h3>${escapeHTML(getText("maxPrice"))}</h3>
                    <p>${formatRupees(maximum)}</p>
                </div>

            </div>

            <p>
                <strong>Crop:</strong>
                ${escapeHTML(latest.commodity || crop)}
            </p>

            <p>
                <strong>State:</strong>
                ${escapeHTML(latest.state || state)}
            </p>

            <p>
                <strong>District:</strong>
                ${escapeHTML(latest.district || district)}
            </p>

            <p>
                <strong>Market:</strong>
                ${escapeHTML(latest.market || market)}
            </p>

            <p>
                <strong>Variety:</strong>
                ${escapeHTML(latest.variety || "Not reported")}
            </p>

            <p>
                <strong>Reported date:</strong>
                ${escapeHTML(getRecordDate(latest) || "Not reported")}
            </p>

            <p class="data-note">
                ${escapeHTML(getText("dataNote"))}
            </p>

            <h2>${escapeHTML(getText("history"))}</h2>

            <div class="chart-container">
                <canvas id="priceChart" height="280"></canvas>
            </div>

            <h2>${escapeHTML(getText("possibleFactors"))}</h2>

            <ul>
                <li>Market arrivals and supply quantity</li>
                <li>Buyer demand and local market activity</li>
                <li>Crop quality and variety</li>
                <li>Weather and transportation conditions</li>
            </ul>

            <p class="data-note">
                These are possible factors, not verified explanations
                for the price movement in this particular market.
            </p>

            <p class="data-note">
                ${escapeHTML(getText("estimateNote"))}
            </p>

            <h3>Recent price records</h3>

            <div class="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Min Price</th>
                            <th>Max Price</th>
                            <th>Modal Price</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${records.slice(0, 30).map(record => `
                            <tr>
                                <td>${escapeHTML(getRecordDate(record))}</td>
                                <td>${formatRupees(getMinPrice(record))}</td>
                                <td>${formatRupees(getMaxPrice(record))}</td>
                                <td>${formatRupees(getModalPrice(record))}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>

        </div>
    `;

    currentChartRecords = records;
    drawPriceGraph(records);
}


/* =====================================================
   13. DRAW PRICE GRAPH
===================================================== */

function drawPriceGraph(records) {
    const canvas = document.getElementById("priceChart");

    if (!canvas) return;

    const validRecords = records
        .filter(record => getModalPrice(record) > 0)
        .map(record => ({
            date: getRecordDate(record),
            price: getModalPrice(record)
        }))
        .sort((a, b) => {
            const dateA = parseRecordDate(a.date);
            const dateB = parseRecordDate(b.date);

            return (dateA?.getTime() || 0) -
                (dateB?.getTime() || 0);
        });

    if (validRecords.length === 0) {
        const context = canvas.getContext("2d");
        context.clearRect(0, 0, canvas.width, canvas.height);

        return;
    }

    const width = canvas.clientWidth || 600;
    const height = 280;
    const ratio = window.devicePixelRatio || 1;

    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");

    ctx.scale(ratio, ratio);
    ctx.clearRect(0, 0, width, height);

    const padding = {
        left: 65,
        right: 20,
        top: 25,
        bottom: 55
    };

    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    const prices = validRecords.map(item => item.price);

    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);

    const range = maxPrice - minPrice || 100;
    const lower = Math.max(0, minPrice - range * 0.15);
    const upper = maxPrice + range * 0.15;

    // Draw horizontal grid lines
    ctx.strokeStyle = "#dddddd";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#444444";
    ctx.font = "11px Arial";

    for (let i = 0; i <= 4; i++) {
        const y = padding.top + (chartHeight / 4) * i;

        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();

        const value = upper - ((upper - lower) / 4) * i;

        ctx.fillText(
            Math.round(value).toLocaleString("en-IN"),
            5,
            y + 4
        );
    }

    // Draw the price line
    ctx.strokeStyle = "#16834a";
    ctx.lineWidth = 3;
    ctx.beginPath();

    validRecords.forEach((item, index) => {
        const x = padding.left +
            (chartWidth * index) /
            Math.max(validRecords.length - 1, 1);

        const y = padding.top +
            chartHeight -
            ((item.price - lower) / (upper - lower)) *
            chartHeight;

        if (index === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }
    });

    ctx.stroke();

    // Draw data points
    validRecords.forEach((item, index) => {
        const x = padding.left +
            (chartWidth * index) /
            Math.max(validRecords.length - 1, 1);

        const y = padding.top +
            chartHeight -
            ((item.price - lower) / (upper - lower)) *
            chartHeight;

        ctx.fillStyle = "#16834a";
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
    });

    // X-axis labels
    ctx.fillStyle = "#444444";
    ctx.font = "10px Arial";

    const labelIndexes = [
        0,
        Math.floor((validRecords.length - 1) / 2),
        validRecords.length - 1
    ];

    [...new Set(labelIndexes)].forEach(index => {
        const item = validRecords[index];

        const x = padding.left +
            (chartWidth * index) /
            Math.max(validRecords.length - 1, 1);

        ctx.fillText(
            item.date,
            Math.max(0, x - 25),
            height - 15
        );
    });
}


/* =====================================================
   14. MAIN GET FORECAST FUNCTION
===================================================== */

async function getForecast() {
    const cropElement = document.getElementById("crop");
    const otherCropElement = document.getElementById("otherCrop");
    const stateElement = document.getElementById("state");
    const districtElement = document.getElementById("district");
    const marketElement = document.getElementById("market");
    const result = document.getElementById("result");

    if (!cropElement || !stateElement ||
        !districtElement || !marketElement || !result) {

        console.error(
            "One or more required HTML elements are missing."
        );

        return;
    }

    let crop = cropElement.value.trim();

    if (crop.toLowerCase() === "other") {
        crop = otherCropElement?.value.trim() || "";
    }

    const state = stateElement.value.trim();
    const district = districtElement.value.trim();
    const market = marketElement.value.trim();

    // Validate form
    if (!crop) {
        result.innerHTML = `<p>${escapeHTML(getText("selectCrop"))}</p>`;
        return;
    }

    if (!state) {
        result.innerHTML = `<p>${escapeHTML(getText("selectState"))}</p>`;
        return;
    }

    if (!district) {
        result.innerHTML = `<p>${escapeHTML(getText("selectDistrict"))}</p>`;
        return;
    }

    if (!market) {
        result.innerHTML = `<p>${escapeHTML(getText("selectMarket"))}</p>`;
        return;
    }

    result.innerHTML = `
        <div class="loading-message">
            <h3>${escapeHTML(getText("loading"))}</h3>
            <p>Crop: ${escapeHTML(crop)}</p>
            <p>Location: ${escapeHTML(district)}, ${escapeHTML(state)}</p>
        </div>
    `;

    try {
        // Send selected details to the local backend.
        // If backend is unavailable, continue with mandi API.
        await sendCropToBackend(
            crop,
            state,
            district,
            market
        );

        // Get commodity names reported in the selected state
        let availableCommodities = [];

        try {
            availableCommodities =
                await getAvailableCommodities(state);
        } catch (error) {
            console.warn(
                "Could not load commodity list:",
                error
            );
        }

        // Match the selected crop to Agmarknet's name
        const commodity = findCommodityName(
            crop,
            availableCommodities
        );

        console.log("Selected crop:", crop);
        console.log("API commodity name:", commodity);
        console.log("Selected state:", state);
        console.log("Selected district:", district);
        console.log("Selected market:", market);

        // Fetch 30-day records
        const history = await fetchHistory(
            commodity,
            state,
            district,
            market
        );

        const matchingRecords = history.matchingRecords;

        if (matchingRecords.length > 0) {
            displayMandiResults(
                matchingRecords,
                crop,
                state,
                district,
                market
            );

            return;
        }

        // If the exact market did not match, show real
        // available market names rather than fake prices.
        if (history.allRecords.length > 0) {
            displayAvailableMarkets(
                history.allRecords,
                district
            );

            return;
        }

        result.innerHTML = `
            <div class="result-message">
                <h3>${escapeHTML(getText("noStateRecords"))}</h3>

                <p>
                    Crop matched: ${escapeHTML(commodity)}
                </p>

                <p>
                    Location: ${escapeHTML(district)}, ${escapeHTML(state)}
                </p>

                <p>
                    The mandi API returned no records for this crop
                    and state in the requested 30-day period.
                </p>

                <p>
                    This does not mean that the crop has no market price.
                    The source may not have reported matching records.
                </p>
            </div>
        `;

    } catch (error) {
        console.error("Bharat CropAI error:", error);

        result.innerHTML = `
            <div class="error-message">
                <h3>${escapeHTML(getText("error"))}</h3>

                <p>${escapeHTML(error.message)}</p>

                <p>
                    Please check your internet connection
                    and try again.
                </p>
            </div>
        `;
    }
}


/* =====================================================
   15. PAGE INITIALIZATION
===================================================== */

document.addEventListener("DOMContentLoaded", () => {
    const languageElement = document.getElementById("language");
    const cropElement = document.getElementById("crop");

    if (languageElement) {
        currentLanguage = languageElement.value || "en";
    }

    if (cropElement) {
        cropElement.addEventListener("change", handleOtherCrop);
        handleOtherCrop();
    }

    console.log("Bharat CropAI script loaded successfully.");
});


/* =====================================================
   16. REDRAW GRAPH WHEN WINDOW RESIZES
===================================================== */

window.addEventListener("resize", () => {
    if (currentChartRecords.length > 0) {
        drawPriceGraph(currentChartRecords);
    }
});
