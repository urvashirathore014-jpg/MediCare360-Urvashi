"""
MediCare360 Medical AI Assistant Engine.
- Built-in pure-Python TF-IDF + cosine similarity knowledge retrieval (no heavy C dependencies).
- Strict safety guardrails: NEVER claims to diagnose diseases or prescribe medicines/dosages.
- Emergency keyword detection with immediate 108 / 112 guidance.
- Multilingual response support (English, Hindi, Bengali, Tamil).
- Optional Gemini API enhancement when GEMINI_API_KEY is configured in backend/.env.
"""

import math
import re
from collections import Counter
from typing import Any, Dict, List, Tuple
import requests
from config import Config

EMERGENCY_KEYWORDS = [
    "chest pain", "heart attack", "can't breathe", "cannot breathe", "trouble breathing",
    "shortness of breath at rest", "severe bleeding", "unconscious", "fainted", "seizure",
    "stroke", "facial droop", "slurred speech", "suicidal", "suicide", "kill myself",
    "overdose", "poisoning", "anaphylaxis", "throat swelling", "choking",
    "सीने में दर्द", "सांस नहीं", "बेहोश", "খুব রক্তক্ষরণ", "বুকে ব্যথা", "நெஞ்சு வலி", "மூச்சு விட முடியவில்லை",
]

KNOWLEDGE_BASE: List[Dict[str, Any]] = [
    {
        "topic": "fever",
        "keywords": "fever temperature high chills hot infection viral flu paracetamol",
        "en": (
            "A fever is commonly your body's natural response to an infection. General self-care includes resting, "
            "drinking plenty of fluids (water, ORS, clear soups), wearing light clothing, and monitoring your temperature.\n\n"
            "• **When to see a doctor:** If fever persists beyond 3 days, exceeds 102°F (38.9°C), or occurs in infants, elderly adults, "
            "or with a stiff neck, rash, severe headache, or breathing difficulty.\n"
            "• **Safety note:** Check with a doctor or pharmacist before taking any fever-reducing medicine, especially if you have liver/kidney issues or take other medications."
        ),
        "hi": (
            "बुखार आमतौर पर किसी संक्रमण के प्रति शरीर की प्रतिक्रिया होती है। आराम करें, पर्याप्त पानी/ORS पिएं, हल्के कपड़े पहनें और तापमान की निगरानी रखें।\n\n"
            "• **डॉक्टर को कब दिखाएं:** यदि बुखार 3 दिन से अधिक रहे, 102°F से ऊपर जाए, या गर्दन में अकड़न, चकत्ते या सांस की दिक्कत हो।\n"
            "• **सुरक्षा सूचना:** कोई भी दवा बिना डॉक्टर या फार्मासिस्ट की सलाह के न लें।"
        ),
        "bn": (
            "জ্বর সাধারণত সংক্রমণের বিরুদ্ধে শরীরের স্বাভাবিক প্রতিক্রিয়া। বিশ্রাম নিন, পর্যাপ্ত জল/ORS পান করুন এবং তাপমাত্রা লক্ষ্য করুন।\n\n"
            "• **কখন চিকিৎসক দেখাবেন:** জ্বর ৩ দিনের বেশি থাকলে, ১০২°F-এর বেশি হলে বা শ্বাসকষ্ট ও র‍্যাশ দেখা দিলে।\n"
            "• **সতর্কতা:** চিকিৎসক বা ফার্মাসিস্টের পরামর্শ ছাড়া ওষুধ খাবেন না।"
        ),
        "ta": (
            "காய்ச்சல் பொதுவாக தொற்றுக்கு எதிரான உடலின் எதிர்வினை. ஓய்வு எடுத்து, போதுமான தண்ணீர்/ORS குடித்து, வெப்பநிலையைக் கண்காணிக்கவும்.\n\n"
            "• **மருத்துவரை எப்போது பார்க்க வேண்டும்:** 3 நாட்களுக்கு மேல் காய்ச்சல், 102°F-க்கு மேல் அல்லது மூச்சுத்திணறல் இருந்தால்.\n"
            "• **பாதுகாப்புக் குறிப்பு:** மருத்துவர் ஆலோசனையின்றி மருந்துகளை எடுக்க வேண்டாம்."
        ),
    },
    {
        "topic": "headache_migraine",
        "keywords": "headache migraine head pain tension sinus dehydration stress eyes",
        "en": (
            "Everyday headaches are often linked to dehydration, eye strain, poor sleep, stress, skipped meals, or sinus congestion. "
            "Resting in a quiet dimly lit room, drinking water, and applying a cool cloth may help mild headaches.\n\n"
            "• **When to see a doctor urgently:** A sudden severe headache, headache after head injury, or headache paired with fever, "
            "stiff neck, confusion, weakness, or vision changes.\n"
            "• Frequent recurring headaches deserve medical evaluation rather than relying repeatedly on pain relievers."
        ),
        "hi": (
            "सामान्य सिरदर्द अक्सर पानी की कमी, तनाव, कम नींद, आंखों की थकान या भूख के कारण होता है। शांत कमरे में आराम करें और पानी पिएं।\n\n"
            "• **तुरंत डॉक्टर को दिखाएं:** अचानक बहुत तेज सिरदर्द, सिर में चोट के बाद दर्द, या बुखार, गर्दन अकड़न, धुंधली दृष्टि या कमजोरी के साथ सिरदर्द।"
        ),
        "bn": (
            "সাধারণ মাথাব্যথা প্রায়ই জলশূন্যতা, মানসিক চাপ, ঘুমের অভাব বা চোখের ক্লান্তি থেকে হয়। শান্ত ঘরে বিশ্রাম নিন ও জল পান করুন।\n\n"
            "• **জরুরি সতর্কতা:** হঠাৎ তীব্র মাথাব্যথা, মাথায় আঘাতের পর ব্যথা বা জ্বর ও দৃষ্টিশক্তির পরিবর্তন হলে দ্রুত চিকিৎসকের কাছে যান।"
        ),
        "ta": (
            "சாதாரண தலைவலி நீரிழப்பு, மன அழுத்தம், தூக்கமின்மை அல்லது கண் சோர்வால் ஏற்படலாம். அமைதியான இடத்தில் ஓய்வு எடுத்து தண்ணீர் குடிக்கவும்.\n\n"
            "• **மருத்துவரை அணுகவும்:** திடீர் கடுமையான தலைவலி, காய்ச்சல், கழுத்து விறைப்பு அல்லது பார்வை மாற்றம் இருந்தால் உடனே செல்லவும்."
        ),
    },
    {
        "topic": "pcos_womens_health",
        "keywords": "period menstrual pcos pcod irregular cycle cramps pregnancy ovulation women health",
        "en": (
            "A typical menstrual cycle ranges from 21 to 35 days. Stress, weight shifts, thyroid changes, PCOS/PCOD, and pregnancy can all affect cycle regularity.\n\n"
            "• **Supportive habits:** Track cycle start dates in the Women's Healthcare module, eat balanced iron- and fiber-rich meals, stay active, and prioritize sleep.\n"
            "• **When to consult a gynecologist:** Missed periods, cycles consistently shorter than 21 or longer than 35 days, severe pelvic pain, or unusually heavy bleeding."
        ),
        "hi": (
            "सामान्य मासिक धर्म चक्र 21 से 35 दिनों का होता है। तनाव, थायरॉइड, PCOS/PCOD या गर्भावस्था से चक्र अनियमित हो सकता है।\n\n"
            "• **कब स्त्री रोग विशेषज्ञ से मिलें:** लगातार अनियमित पीरियड्स, बहुत अधिक रक्तस्राव, या तेज दर्द होने पर डॉक्टर से जांच कराएं।"
        ),
        "bn": (
            "স্বাভাবিক মাসিক চক্র ২১ থেকে ৩৫ দিনের মধ্যে থাকে। মানসিক চাপ, থাইরয়েড বা PCOS/PCOD-এর কারণে অনিয়ম হতে পারে।\n\n"
            "• **কখন চিকিৎসক দেখাবেন:** দীর্ঘদিন অনিয়মিত পিরিয়ড, অতিরিক্ত রক্তপাত বা তীব্র ব্যথা হলে গাইনোকোলজিস্টের পরামর্শ নিন।"
        ),
        "ta": (
            "சாதாரண மாதவிடாய் சுழற்சி 21 முதல் 35 நாட்கள் வரை இருக்கும். மன அழுத்தம், தைராய்டு அல்லது PCOS/PCOD காரணமாக மாற்றங்கள் ஏற்படலாம்.\n\n"
            "• **மருத்துவரை அணுகவும்:** தொடர்ந்து ஒழுங்கற்ற மாதவிடாய், அதிக இரத்தப்போக்கு அல்லது கடுமையான வலி இருந்தால்."
        ),
    },
    {
        "topic": "cold_cough",
        "keywords": "cough cold sore throat sneezing runny nose flu congestion respiratory allergy",
        "en": (
            "Mild coughs and sore throats are frequently caused by viral respiratory infections or allergies. Warm liquids, hydration, humidified air, "
            "and rest can provide comfort.\n\n"
            "• **When to see a doctor:** If symptoms worsen after 7 days, cough lasts beyond 2–3 weeks, or you develop high fever, chest pain, wheezing, or shortness of breath."
        ),
        "hi": (
            "हल्की खांसी और गले की खराश अक्सर वायरल संक्रमण या एलर्जी से होती है। गुनगुने तरल पदार्थ लें और आराम करें।\n\n"
            "• **डॉक्टर को दिखाएं:** यदि 7 दिन बाद भी आराम न हो, खांसी 2-3 हफ्ते से रहे, या तेज बुखार/सांस फूलना हो।"
        ),
        "bn": (
            "হালকা কাশি ও গলাব্যথা প্রায়ই ভাইরাল সংক্রমণ বা অ্যালার্জি থেকে হয়। উষ্ণ তরল পান করুন ও বিশ্রাম নিন।\n\n"
            "• **চিকিৎসক দেখান:** ৭ দিন পরও উন্নতি না হলে, কাশি ২–৩ সপ্তাহের বেশি থাকলে বা শ্বাসকষ্ট হলে।"
        ),
        "ta": (
            "லேசான இருமல் மற்றும் தொண்டை வலி பொதுவாக வைரஸ் அல்லது ஒவ்வாமையால் ஏற்படுகிறது. வெதுவெதுப்பான திரவங்கள் குடித்து ஓய்வு எடுக்கவும்.\n\n"
            "• **மருத்துவரை அணுகவும்:** 7 நாட்களுக்குப் பிறகும் சரியாகவில்லை அல்லது மூச்சுத்திணறல் இருந்தால்."
        ),
    },
    {
        "topic": "stomach_dehydration",
        "keywords": "stomach pain diarrhea loose motion vomiting nausea acidity gas dehydration ors",
        "en": (
            "Mild stomach upset or loose motions can quickly lead to dehydration. Small, frequent sips of clean water or properly mixed Oral Rehydration Solution (ORS) help replace lost fluids.\n\n"
            "• **When to seek care:** Severe or localized abdominal pain, persistent vomiting, blood in stool/vomit, high fever, yellowing of eyes, or very little urination."
        ),
        "hi": (
            "दस्त या उल्टी में शरीर में पानी की कमी हो सकती है। थोड़ी-थोड़ी देर में साफ पानी या सही अनुपात में बना ORS घोल पिएं।\n\n"
            "• **कब डॉक्टर को दिखाएं:** बहुत तेज पेट दर्द, लगातार उल्टी, मल में खून, या पेशाब बहुत कम होने पर।"
        ),
        "bn": (
            "ডায়রিয়া বা বমির কারণে দ্রুত জলশূন্যতা হতে পারে। অল্প অল্প করে পরিষ্কার জল বা সঠিকভাবে তৈরি ORS পান করুন।\n\n"
            "• **চিকিৎসক দেখান:** তীব্র পেটব্যথা, ক্রমাগত বমি, মলে রক্ত বা প্রস্রাব কমে গেলে।"
        ),
        "ta": (
            "வயிற்றுப்போக்கு அல்லது வாந்தியால் நீரிழப்பு ஏற்படலாம். அடிக்கடி சிறிதளவு சுத்தமான தண்ணீர் அல்லது ORS குடிக்கவும்.\n\n"
            "• **மருத்துவரை அணுகவும்:** கடுமையான வயிற்றுவலி, தொடர் வாந்தி, மலத்தில் ரத்தம் இருந்தால்."
        ),
    },
    {
        "topic": "blood_pressure_diabetes",
        "keywords": "blood pressure bp hypertension diabetes sugar glucose insulin cholesterol elderly",
        "en": (
            "Managing blood pressure and blood sugar works best with regular monitoring, balanced nutrition (limiting excess salt and refined sugars), "
            "daily physical activity approved by your doctor, stress reduction, and taking prescribed medicines consistently.\n\n"
            "• **Important:** Never change or stop blood pressure or diabetes medication doses on your own — discuss readings with your physician."
        ),
        "hi": (
            "ब्लड प्रेशर और शुगर नियंत्रण के लिए नियमित जांच, संतुलित आहार (कम नमक और कम शक्कर), डॉक्टर की सलाह से व्यायाम और नियमित दवा लेना जरूरी है।\n\n"
            "• **महत्वपूर्ण:** अपनी BP या शुगर की दवा की खुराक खुद न बदलें और न ही बंद करें।"
        ),
        "bn": (
            "রক্তচাপ ও রক্তে শর্করা নিয়ন্ত্রণে নিয়মিত পরীক্ষা, সুষম খাবার (কম লবণ ও চিনি), ব্যায়াম এবং চিকিৎসকের পরামর্শ অনুযায়ী ওষুধ চালিয়ে যাওয়া জরুরি।\n\n"
            "• **গুরুত্বপূর্ণ:** নিজে থেকে ওষুধের মাত্রা পরিবর্তন বা বন্ধ করবেন না।"
        ),
        "ta": (
            "இரத்த அழுத்தம் மற்றும் சர்க்கரையைக் கட்டுப்படுத்த வழக்கமான பரிசோதனை, சமச்சீர் உணவு, உடற்பயிற்சி மற்றும் பரிந்துரைக்கப்பட்ட மருந்துகளைத் தொடர்ந்து எடுப்பது அவசியம்.\n\n"
            "• **முக்கியம்:** மருத்துவர் ஆலோசனையின்றி மருந்து அளவை மாற்ற வேண்டாம்."
        ),
    },
    {
        "topic": "sleep_fatigue_stress",
        "keywords": "tired fatigue weak sleep insomnia stress anxiety mental health energy vitamin",
        "en": (
            "Ongoing fatigue can stem from poor sleep, high stress, dehydration, thyroid imbalance, or iron/vitamin B12/D deficiency.\n\n"
            "• **Helpful steps:** Keep a consistent sleep schedule, limit late-night screens/caffeine, stay hydrated, and consider discussing a routine check-up "
            "(such as CBC, TSH, or vitamin levels) with your doctor if fatigue persists over 2 weeks.\n"
            "• For emotional distress or anxiety, India's free 24×7 Tele-MANAS helpline is available at **14416**."
        ),
        "hi": (
            "लगातार थकान कम नींद, तनाव, पानी की कमी, थायरॉइड या आयरन/विटामिन की कमी से हो सकती है। नियमित नींद लें और यदि थकान 2 हफ्ते से ज्यादा रहे तो डॉक्टर से जांच कराएं।\n\n"
            "• मानसिक स्वास्थ्य सहायता के लिए नि:शुल्क **14416 (Tele-MANAS)** हेल्पलाइन उपलब्ध है।"
        ),
        "bn": (
            "ক্রমাগত ক্লান্তি ঘুমের অভাব, চাপ, থাইরয়েড বা আয়রন/ভিটামিনের ঘাটতি থেকে হতে পারে। ২ সপ্তাহের বেশি চললে চিকিৎসকের পরামর্শ নিন।\n\n"
            "• মানসিক সহায়তার জন্য **14416 (Tele-MANAS)** হেল্পলাইন ২৪×৭ উপলব্ধ।"
        ),
        "ta": (
            "தொடர் சோர்வு தூக்கமின்மை, மன அழுத்தம், தைராய்டு அல்லது வைட்டமின் குறைபாட்டால் ஏற்படலாம். 2 வாரங்களுக்கு மேல் இருந்தால் மருத்துவரை அணுகவும்.\n\n"
            "• மனநல உதவிக்கு **14416 (Tele-MANAS)** உதவி எண் கிடைக்கிறது."
        ),
    },
    {
        "topic": "medicine_safety",
        "keywords": "medicine tablet dosage prescription side effect pharmacy refill expiry drug interaction",
        "en": (
            "General medicine safety practices:\n"
            "• Take prescription medicines strictly as instructed by your doctor.\n"
            "• Check expiry dates, store medicines in a cool dry place away from children, and never share prescriptions.\n"
            "• Keep an updated list of your current medicines and allergies to show every doctor or pharmacist.\n\n"
            "MediCare360 cannot prescribe medicines or recommend changing dosages. Please contact your doctor or pharmacist for dosing decisions."
        ),
        "hi": (
            "दवाओं के सुरक्षित उपयोग के नियम:\n"
            "• दवा केवल डॉक्टर के बताए अनुसार ही लें।\n"
            "• एक्सपायरी डेट जांचें और दवाएं बच्चों की पहुंच से दूर रखें।\n"
            "• MediCare360 दवा लिखने या खुराक बदलने की सलाह नहीं देता।"
        ),
        "bn": (
            "ওষুধ ব্যবহারের নিরাপত্তা নিয়ম:\n"
            "• চিকিৎসকের নির্দেশ মতোই ওষুধ গ্রহণ করুন।\n"
            "• মেয়াদোত্তীর্ণের তারিখ দেখে নিন এবং শিশুদের নাগালের বাইরে রাখুন।\n"
            "• MediCare360 কোনো ওষুধ প্রেসক্রাইব বা ডোজ পরিবর্তন করে না।"
        ),
        "ta": (
            "மருந்து பாதுகாப்பு விதிகள்:\n"
            "• மருத்துவர் கூறியபடியே மருந்துகளை எடுக்கவும்.\n"
            "• காலாவதி தேதியைச் சரிபார்த்து குழந்தைகளுக்கு எட்டாத இடத்தில் வைக்கவும்.\n"
            "• MediCare360 மருந்துகளைப் பரிந்துரைக்காது."
        ),
    },
    {
        "topic": "lab_report_help",
        "keywords": "lab report blood test ocr hemoglobin cholesterol hba1c tsh range normal abnormal",
        "en": (
            "You can upload PDF, JPG, or PNG lab reports in the **Lab Report Scanner** module. It extracts text via OCR, compares printed values against the lab's reference range, "
            "and highlights items outside that range with plain-language explanations.\n\n"
            "• Remember that reference ranges vary by lab, age, and sex — a single flagged number does not confirm a disease. Always review results with your healthcare provider."
        ),
        "hi": (
            "आप **Lab Report Scanner** में अपनी PDF, JPG या PNG रिपोर्ट अपलोड करके सरल भाषा में जानकारी देख सकते हैं। लेकिन अंतिम निष्कर्ष के लिए हमेशा डॉक्टर से सलाह लें।"
        ),
        "bn": (
            "**Lab Report Scanner** মডিউলে PDF, JPG বা PNG রিপোর্ট আপলোড করে সহজ ভাষায় ব্যাখ্যা দেখতে পারেন। চূড়ান্ত সিদ্ধান্তের জন্য সর্বদা চিকিৎসকের পরামর্শ নিন।"
        ),
        "ta": (
            "**Lab Report Scanner** பகுதியில் PDF, JPG அல்லது PNG அறிக்கையை பதிவேற்றி எளிய விளக்கம் பெறலாம். இறுதி முடிவிற்கு எப்போதும் மருத்துவரை அணுகவும்."
        ),
    },
]

EMERGENCY_MESSAGES = {
    "en": (
        "⚠️ **Potential Medical Emergency Detected**\n\n"
        "The symptoms you mentioned may require **immediate emergency medical attention**. "
        "Please do not wait for an online response:\n"
        "• Call **108** (Ambulance) or **112** (National Emergency) immediately, or go to the nearest hospital emergency room.\n"
        "• Ask a family member or someone nearby to stay with you.\n"
        "• Do not drive yourself if you feel dizzy, faint, short of breath, or have chest pain."
    ),
    "hi": (
        "⚠️ **संभावित आपातकालीन स्थिति**\n\n"
        "आपके बताए गए लक्षणों के लिए **तुरंत आपातकालीन चिकित्सा सहायता** की आवश्यकता हो सकती है:\n"
        "• तुरंत **108** (एम्बुलेंस) या **112** (राष्ट्रीय आपातकालीन नंबर) पर कॉल करें या नजदीकी अस्पताल जाएं।\n"
        "• किसी परिजन या पास के व्यक्ति को अपने साथ रखें।"
    ),
    "bn": (
        "⚠️ **সম্ভাব্য জরুরি চিকিৎসা পরিস্থিতি**\n\n"
        "আপনার উল্লিখিত লক্ষণগুলির জন্য **তাৎক্ষণিক জরুরি চিকিৎসা** প্রয়োজন হতে পারে:\n"
        "• এখনই **108** বা **112** নম্বরে কল করুন অথবা নিকটতম হাসপাতালের জরুরি বিভাগে যান।"
    ),
    "ta": (
        "⚠️ **அவசர மருத்துவ நிலை இருக்கலாம்**\n\n"
        "நீங்கள் குறிப்பிட்ட அறிகுறிகளுக்கு **உடனடி அவசர சிகிச்சை** தேவைப்படலாம்:\n"
        "• உடனே **108** அல்லது **112** எண்ணிற்கு அழைத்து அருகிலுள்ள மருத்துவமனைக்குச் செல்லவும்."
    ),
}

DISCLAIMER_BY_LANG = {
    "en": "\n\n_Disclaimer: MediCare360 provides general health education only and does not diagnose diseases or prescribe treatments._",
    "hi": "\n\n_अस्वीकरण: MediCare360 केवल सामान्य स्वास्थ्य जानकारी प्रदान करता है; यह रोग का निदान या उपचार निर्धारित नहीं करता।_",
    "bn": "\n\n_দাবিত্যাগ: MediCare360 শুধুমাত্র সাধারণ স্বাস্থ্য তথ্য দেয়; এটি রোগ নির্ণয় বা চিকিৎসা নির্ধারণ করে না।_",
    "ta": "\n\n_பொறுப்புத்துறப்பு: MediCare360 பொது சுகாதாரத் தகவலை மட்டுமே வழங்குகிறது; இது நோயைக் கண்டறியவோ சிகிச்சையைப் பரிந்துரைக்கவோ இல்லை._",
}

FALLBACK_BY_LANG = {
    "en": (
        "Thank you for your question. I can share general health education on topics like fever, headaches, cough/cold, stomach care, "
        "women's reproductive health, blood pressure & diabetes self-care, sleep/fatigue, medicine safety, and lab report terms.\n\n"
        "For specific symptoms, personal diagnosis, or prescription decisions, please consult a qualified doctor (or call **104** for health information / **108** or **112** for emergencies)."
    ),
    "hi": (
        "आपके प्रश्न के लिए धन्यवाद। मैं बुखार, सिरदर्द, खांसी-जुकाम, पेट स्वास्थ्य, महिला स्वास्थ्य, BP/शुगर, थकान, दवा सुरक्षा और लैब रिपोर्ट पर सामान्य जानकारी दे सकता हूं।\n\n"
        "व्यक्तिगत जांच या इलाज के लिए कृपया किसी योग्य डॉक्टर से सलाह लें (आपातकाल में **108 / 112** या स्वास्थ्य जानकारी के लिए **104** पर कॉल करें)।"
    ),
    "bn": (
        "আপনার প্রশ্নের জন্য ধন্যবাদ। আমি জ্বর, মাথাব্যথা, সর্দি-কাশি, পেটের সমস্যা, নারী স্বাস্থ্য, রক্তচাপ/ডায়াবেটিস, ক্লান্তি এবং ওষুধের নিরাপত্তা বিষয়ে সাধারণ তথ্য দিতে পারি।\n\n"
        "নির্দিষ্ট রোগ নির্ণয়ের জন্য অনুগ্রহ করে চিকিৎসকের পরামর্শ নিন (জরুরি প্রয়োজনে **108 / 112**)।"
    ),
    "ta": (
        "உங்கள் கேள்விக்கு நன்றி. காய்ச்சல், தலைவலி, சளி/இருமல், வயிறு நலம், பெண்கள் நலம், இரத்த அழுத்தம்/சர்க்கரை, சோர்வு மற்றும் மருந்து பாதுகாப்பு குறித்து பொது தகவல்களைப் பகிர முடியும்.\n\n"
        "நேரடி பரிசோதனைக்கு மருத்துவரை அணுகவும் (அவசரத்திற்கு **108 / 112**)."
    ),
}


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-zA-Z0-9]+", text.lower())


def _build_idf() -> Dict[str, float]:
    docs = [_tokenize(item["keywords"] + " " + item["en"]) for item in KNOWLEDGE_BASE]
    n = len(docs)
    df: Dict[str, int] = Counter()
    for tokens in docs:
        for t in set(tokens):
            df[t] += 1
    return {t: math.log((n + 1) / (count + 1)) + 1.0 for t, count in df.items()}


IDF_MAP = _build_idf()


def _tfidf_vector(tokens: List[str]) -> Dict[str, float]:
    counts = Counter(tokens)
    total = max(len(tokens), 1)
    return {t: (c / total) * IDF_MAP.get(t, 1.0) for t, c in counts.items()}


def _cosine_sim(v1: Dict[str, float], v2: Dict[str, float]) -> float:
    common = set(v1.keys()) & set(v2.keys())
    if not common:
        return 0.0
    dot = sum(v1[k] * v2[k] for k in common)
    norm1 = math.sqrt(sum(v * v for v in v1.values()))
    norm2 = math.sqrt(sum(v * v for v in v2.values()))
    if norm1 == 0 or norm2 == 0:
        return 0.0
    return dot / (norm1 * norm2)


def detect_emergency(message: str) -> bool:
    lower = message.lower()
    return any(kw in lower for kw in EMERGENCY_KEYWORDS)


def _try_gemini(message: str, language: str) -> Tuple[str, str]:
    lang_names = {"en": "English", "hi": "Hindi", "bn": "Bengali", "ta": "Tamil"}
    system_prompt = (
        f"You are MediCare360, a calm, sober healthcare education assistant. "
        f"Reply concisely in {lang_names.get(language, 'English')}. "
        "Provide general health education and guidance on when to consult a healthcare professional. "
        "NEVER claim to diagnose diseases, NEVER prescribe medicines, and NEVER recommend changing prescribed dosages. "
        "Always remind the user to consult a qualified doctor for medical decisions."
    )
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={Config.GEMINI_API_KEY}"
    resp = requests.post(
        url,
        json={
            "contents": [{"parts": [{"text": f"{system_prompt}\n\nUser question: {message}"}]}],
            "generationConfig": {"temperature": 0.3, "maxOutputTokens": 450},
        },
        timeout=15,
    )
    resp.raise_for_status()
    data = resp.json()
    text = (
        data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [{}])[0]
        .get("text", "")
        .strip()
    )
    if not text:
        raise ValueError("Empty Gemini response")
    return text, "gemini-llm"


def generate_medical_response(message: str, language: str = "en") -> Dict[str, Any]:
    lang = language if language in {"en", "hi", "bn", "ta"} else "en"

    # 1. Safety-first emergency check
    if detect_emergency(message):
        return {
            "reply": EMERGENCY_MESSAGES[lang] + DISCLAIMER_BY_LANG[lang],
            "is_emergency": True,
            "topic": "emergency",
            "engine": "safety-rule-engine",
            "confidence": 1.0,
        }

    # 2. Optional external LLM when key is configured
    if Config.GEMINI_API_KEY:
        try:
            text, engine_name = _try_gemini(message, lang)
            return {
                "reply": text + DISCLAIMER_BY_LANG[lang],
                "is_emergency": False,
                "topic": "general",
                "engine": engine_name,
                "confidence": None,
            }
        except Exception:
            pass

    # 3. Local TF-IDF + cosine similarity retrieval engine
    query_vec = _tfidf_vector(_tokenize(message))
    best_item = None
    best_score = 0.0
    for item in KNOWLEDGE_BASE:
        doc_vec = _tfidf_vector(_tokenize(item["keywords"] + " " + item["keywords"] + " " + item["en"]))
        score = _cosine_sim(query_vec, doc_vec)
        if score > best_score:
            best_score = score
            best_item = item

    if best_item and best_score >= 0.08:
        body = best_item.get(lang) or best_item["en"]
        return {
            "reply": body + DISCLAIMER_BY_LANG[lang],
            "is_emergency": False,
            "topic": best_item["topic"],
            "engine": "python-tfidf-nlp",
            "confidence": round(best_score, 3),
        }

    return {
        "reply": FALLBACK_BY_LANG[lang] + DISCLAIMER_BY_LANG[lang],
        "is_emergency": False,
        "topic": "fallback",
        "engine": "python-tfidf-nlp",
        "confidence": round(best_score, 3),
    }
