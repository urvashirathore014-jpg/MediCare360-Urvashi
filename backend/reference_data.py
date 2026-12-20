"""
General, public educational healthcare reference data for MediCare360.
IMPORTANT: This file contains NO fake patient records, NO dummy lab results,
and NO fabricated hospital listings — only public medical education guides,
verified national public helplines, and standard reference glossaries.
"""

WOMENS_HEALTH_ARTICLES = [
    {
        "id": "reproductive-basics",
        "category": "Reproductive Health",
        "title": "Understanding the Menstrual Cycle",
        "summary": "A typical menstrual cycle lasts between 21 and 35 days, with bleeding lasting 3 to 7 days. Tracking cycle length helps notice unexpected changes early.",
        "points": [
            "Menstrual phase (days 1–5): shedding of the uterine lining.",
            "Follicular phase: hormones prepare an egg for release.",
            "Ovulation (often mid-cycle): release of an egg from the ovary.",
            "Luteal phase: the body prepares for potential pregnancy; ends if pregnancy does not occur.",
            "Consult a gynecologist for very heavy bleeding, severe pain, or cycles consistently shorter than 21 days or longer than 35 days.",
        ],
    },
    {
        "id": "pcos-pcod",
        "category": "PCOS & PCOD Education",
        "title": "PCOS vs. PCOD: Key Differences & Care",
        "summary": "Both conditions involve hormonal balance and ovarian function, but they differ in severity and metabolic impact.",
        "points": [
            "PCOD (Polycystic Ovarian Disease) involves ovaries releasing immature or partially mature eggs that may form cysts over time; lifestyle habits often play a major supportive role.",
            "PCOS (Polycystic Ovary Syndrome) is an endocrine-metabolic condition that may involve irregular periods, elevated androgens, insulin resistance, acne, or unwanted hair growth.",
            "Neither condition should be self-diagnosed — diagnosis requires evaluation by a qualified doctor using history, blood tests, and ultrasound when appropriate.",
            "Evidence-based pillars often include balanced nutrition, regular physical activity, stress management, quality sleep, and physician-guided treatment.",
        ],
    },
    {
        "id": "pregnancy-wellness",
        "category": "Pregnancy Wellness",
        "title": "Essential Prenatal Wellness Foundations",
        "summary": "Early and consistent antenatal care supports both maternal and fetal health across every trimester.",
        "points": [
            "Schedule regular antenatal check-ups with an obstetrician or trained healthcare worker.",
            "Discuss prenatal vitamins (such as folic acid, iron, and calcium) with your doctor before starting or changing supplements.",
            "Stay hydrated, prioritize balanced iron- and protein-rich meals, and avoid alcohol, tobacco, and unprescribed medications.",
            "Seek immediate medical attention for vaginal bleeding, severe headache, sudden swelling, high fever, fluid leakage, or reduced fetal movement.",
        ],
    },
    {
        "id": "preventive-screening",
        "category": "Preventive Care",
        "title": "Routine Screenings & Self-Care",
        "summary": "Preventive check-ups detect anemia, thyroid disorders, vitamin deficiencies, and reproductive conditions earlier.",
        "points": [
            "Complete blood count (CBC) and ferritin testing help screen for iron-deficiency anemia, which is common in women.",
            "Thyroid-stimulating hormone (TSH) testing can evaluate unexplained fatigue, weight changes, or irregular periods.",
            "Discuss cervical screening (Pap smear / HPV test) and breast health exams with a doctor based on age and risk factors.",
            "Maintain private, organized health records so doctors can review trends over time.",
        ],
    },
]

PUBLIC_HELPLINES = [
    {"name": "National Emergency Response", "number": "112", "desc": "All-in-one emergency number across India (Medical, Police, Fire)."},
    {"name": "Ambulance Services", "number": "108", "desc": "Free emergency medical ambulance response in most Indian states."},
    {"name": "Health Information Helpline", "number": "104", "desc": "24×7 medical advice, primary health info, and complaint support (available in many states)."},
    {"name": "Women Helpline", "number": "181", "desc": "24×7 support and referral services for women across India."},
    {"name": "National Tele-Mental Health (Tele-MANAS)", "number": "14416", "desc": "Free 24×7 mental health counseling and support."},
    {"name": "Childline India", "number": "1098", "desc": "24×7 emergency assistance for children."},
]

RURAL_AWARENESS_GUIDES = [
    {
        "id": "hydration-ors",
        "title": "Clean Water & ORS for Dehydration",
        "en": "Boil or filter drinking water. For mild diarrhea, sip Oral Rehydration Solution (ORS) mixed strictly as written on the packet. Go to a clinic immediately if there is vomiting, blood in stool, very dry mouth, or no urine for 8 hours.",
        "hi": "पीने का पानी उबालकर या छानकर पिएं। हल्के दस्त में पैकेट के निर्देशों के अनुसार ORS घोल धीरे-धीरे पिएं। उल्टी, मल में खून, या 8 घंटे से पेशाब न होने पर तुरंत स्वास्थ्य केंद्र जाएं।",
        "bn": "পানীয় জল ফুটিয়ে বা ছেঁকে পান করুন। হালকা ডায়রিয়ায় প্যাকেটের নিয়ম মেনে ORS পান করুন। বমি, মলে রক্ত বা ৮ ঘণ্টা প্রস্রাব না হলে দ্রুত স্বাস্থ্যকেন্দ্রে যান।",
        "ta": "குடிநீரைக் காய்ச்சி அல்லது வடிகட்டி குடிக்கவும். லேசான வயிற்றுப்போக்கிற்கு பாக்கெட்டில் உள்ளபடி ORS குடிக்கவும். வாந்தி, மலத்தில் ரத்தம் அல்லது 8 மணி நேரம் சிறுநீர் கழிக்காவிட்டால் உடனே மருத்துவமனைக்குச் செல்லவும்.",
    },
    {
        "id": "fever-warning",
        "title": "When Fever Needs a Doctor",
        "en": "Rest, drink fluids, and monitor temperature twice a day. Visit a PHC/hospital if fever lasts more than 3 days, goes above 102°F (38.9°C), or comes with stiff neck, rash, breathing trouble, or confusion.",
        "hi": "आराम करें, पानी पिएं और दिन में दो बार बुखार नापें। यदि बुखार 3 दिन से अधिक रहे, 102°F से ऊपर हो, या गर्दन में अकड़न, चकत्ते या सांस लेने में दिक्कत हो तो तुरंत डॉक्टर को दिखाएं।",
        "bn": "বিশ্রাম নিন, তরল পান করুন এবং দিনে দুবার জ্বর মাপুন। জ্বর ৩ দিনের বেশি থাকলে, ১০২°F-এর বেশি হলে বা শ্বাসকষ্ট ও ঘাড় শক্ত হলে দ্রুত চিকিৎসকের কাছে যান।",
        "ta": "ஓய்வெடுத்து, தண்ணீர் குடித்து, நாளொன்றுக்கு இருமுறை காய்ச்சலைச் சரிபார்க்கவும். 3 நாட்களுக்கு மேல் காய்ச்சல், 102°F-க்கு மேல் அல்லது மூச்சுத்திணறல் இருந்தால் மருத்துவரை அணுகவும்.",
    },
    {
        "id": "maternal-child",
        "title": "Mother & Child Health Check-ups",
        "en": "Pregnant women should attend regular antenatal visits at the nearest PHC, Anganwadi, or CHC. Keep children's immunization cards safe and follow the national vaccination schedule.",
        "hi": "गर्भवती महिलाओं को नजदीकी PHC, आंगनवाड़ी या CHC में नियमित जांच करानी चाहिए। बच्चों का टीकाकरण कार्ड संभालकर रखें और समय पर टीके लगवाएं।",
        "bn": "গর্ভবতী মায়েদের নিকটবর্তী PHC, অঙ্গনওয়াড়ি বা CHC-তে নিয়মিত পরীক্ষা করানো উচিত। শিশুদের টিকাদান কার্ড যত্নে রাখুন ও সময়মতো টিকা দিন।",
        "ta": "கர்ப்பிணிப் பெண்கள் அருகிலுள்ள PHC அல்லது CHC-ல் தொடர்ந்து பரிசோதனை செய்ய வேண்டும். குழந்தைகளின் தடுப்பூசி அட்டையைப் பாதுகாத்து உரிய நேரத்தில் தடுப்பூசி போடவும்.",
    },
    {
        "id": "mosquito-prevention",
        "title": "Preventing Dengue & Malaria",
        "en": "Empty standing water from buckets, coolers, and tyres every week. Sleep under mosquito nets and use window screens to reduce mosquito bites.",
        "hi": "बाल्टी, कूलर और टायर में जमा पानी हर हफ्ते साफ करें। मच्छरों से बचाव के लिए मच्छरदानी और खिड़की की जाली का उपयोग करें।",
        "bn": "বালতি, কুলার বা টায়ারে জমে থাকা জল প্রতি সপ্তাহে পরিষ্কার করুন। মশা থেকে বাঁচতে মশারি ও জানালার জাল ব্যবহার করুন।",
        "ta": "வாளி, கூலர் மற்றும் டயர்களில் தேங்கும் தண்ணீரை வாரந்தோறும் அகற்றவும். கொசுக்கடியைத் தவிர்க்க கொசுவலை பயன்படுத்தவும்.",
    },
]

PUBLIC_HEALTH_SCHEMES = [
    {"name": "eSanjeevani Teleconsultation", "desc": "Government of India's national telemedicine service connecting patients with doctors online.", "tag": "Telemedicine"},
    {"name": "Ayushman Bharat (PM-JAY)", "desc": "Public health assurance scheme providing eligible families coverage for secondary and tertiary hospitalization.", "tag": "Coverage"},
    {"name": "Pradhan Mantri Bhartiya Janaushadhi Pariyojana", "desc": "Public network of pharmacies offering quality-assured generic medicines at affordable prices.", "tag": "Affordable Medicines"},
    {"name": "Primary Health Centres (PHC) & CHC Network", "desc": "First point of rural medical care, maternal services, immunizations, and essential diagnostics.", "tag": "Rural Care"},
]

MEDICINE_REFERENCE = [
    {
        "name": "Paracetamol (Acetaminophen)",
        "category": "Analgesic / Antipyretic (OTC Reference)",
        "uses": "Commonly used for mild-to-moderate pain and fever relief.",
        "safety": "Follow package or doctor's dosing limits carefully. Excess intake can cause serious liver damage; check combined cold medicines to avoid double-dosing.",
        "interactions": "Avoid heavy alcohol use; consult a doctor if you have liver disease.",
    },
    {
        "name": "Oral Rehydration Salts (ORS)",
        "category": "Fluid & Electrolyte Support",
        "uses": "Helps replace water and salts lost due to diarrhea, vomiting, or heat exhaustion.",
        "safety": "Dissolve strictly in the exact volume of clean drinking water stated on the packet. Discard unused prepared solution after 24 hours.",
        "interactions": "Seek urgent care if unable to keep fluids down or if kidney disease is present.",
    },
    {
        "name": "Cetirizine",
        "category": "Antihistamine (Allergy Reference)",
        "uses": "Commonly used to relieve sneezing, runny nose, itchy eyes, and mild hives.",
        "safety": "May cause mild drowsiness in some people; be cautious when driving or operating machinery.",
        "interactions": "Avoid combining with alcohol or sedating medications without medical advice.",
    },
    {
        "name": "Metformin",
        "category": "Prescription Medicine (Reference Info Only)",
        "uses": "Commonly prescribed by doctors to help manage blood glucose in type 2 diabetes.",
        "safety": "Strictly prescription-only. Never start, stop, or adjust dosage without your prescribing doctor's instruction. Usually taken with meals to reduce stomach upset.",
        "interactions": "Inform doctors before contrast imaging tests or if kidney function changes.",
    },
    {
        "name": "Amlodipine",
        "category": "Prescription Medicine (Reference Info Only)",
        "uses": "Commonly prescribed by doctors for high blood pressure and certain heart conditions.",
        "safety": "Strictly prescription-only. Do not abruptly stop blood pressure medication without consulting your physician.",
        "interactions": "May cause mild ankle swelling or dizziness; report persistent symptoms to your doctor.",
    },
    {
        "name": "Levothyroxine",
        "category": "Prescription Medicine (Reference Info Only)",
        "uses": "Commonly prescribed for hypothyroidism (underactive thyroid).",
        "safety": "Strictly prescription-only. Usually taken on an empty stomach as instructed by a doctor; consistent timing helps steady absorption.",
        "interactions": "Calcium, iron supplements, and some antacids can interfere with absorption when taken at the same time.",
    },
    {
        "name": "Omeprazole / Pantoprazole",
        "category": "Proton Pump Inhibitor (Reference Info Only)",
        "uses": "Helps reduce stomach acid for acid reflux, GERD, or prescribed stomach protection.",
        "safety": "Long-term use should be guided by a doctor. Report black stools, swallowing pain, or persistent heartburn promptly.",
        "interactions": "Can interact with certain blood thinners and absorption of some vitamins/minerals.",
    },
    {
        "name": "Iron & Folic Acid Supplements",
        "category": "Nutritional Supplement",
        "uses": "Often advised by doctors to prevent or treat iron-deficiency anemia and during prenatal care.",
        "safety": "Take only as recommended by a healthcare provider — excess iron can be harmful. Keep out of reach of children.",
        "interactions": "Tea, coffee, and calcium can reduce iron absorption; vitamin C foods may help absorption.",
    },
]

SYMPTOM_CATALOG = [
    {
        "name": "Fever",
        "body_area": "General",
        "possible_causes": ["Viral infections (common cold, flu)", "Bacterial infections", "Heat exhaustion", "Inflammatory conditions"],
        "when_to_see_doctor": "Fever lasting more than 3 days, above 102°F (38.9°C), or paired with stiff neck, confusion, rash, or difficulty breathing.",
    },
    {
        "name": "Headache",
        "body_area": "Head",
        "possible_causes": ["Tension or stress", "Dehydration or skipped meals", "Migraine", "Eye strain", "Poor sleep", "Sinus congestion"],
        "when_to_see_doctor": "Sudden severe 'thunderclap' headache, headache after head injury, or headache with fever, vision loss, weakness, or stiff neck.",
    },
    {
        "name": "Cough",
        "body_area": "Respiratory",
        "possible_causes": ["Common viral respiratory infection", "Allergies or dust irritation", "Asthma", "Acid reflux", "Post-nasal drip"],
        "when_to_see_doctor": "Cough lasting over 2–3 weeks, coughing up blood, chest pain, high fever, or shortness of breath.",
    },
    {
        "name": "Fatigue",
        "body_area": "General",
        "possible_causes": ["Insufficient sleep", "Iron or vitamin B12/D deficiency", "Thyroid imbalance", "Dehydration", "Stress or recovery from illness"],
        "when_to_see_doctor": "Persistent fatigue lasting more than 2 weeks that affects daily life, or accompanied by unexplained weight loss, fever, or shortness of breath.",
    },
    {
        "name": "Shortness of Breath",
        "body_area": "Respiratory",
        "possible_causes": ["Physical exertion", "Asthma flare", "Respiratory infection", "Allergic reaction", "Anemia or heart-related causes"],
        "when_to_see_doctor": "Seek URGENT medical care immediately if sudden, severe, occurring at rest, or accompanied by chest pain, blue lips, or fainting.",
    },
    {
        "name": "Chest Discomfort",
        "body_area": "Chest",
        "possible_causes": ["Muscle strain", "Acid reflux/indigestion", "Anxiety", "Respiratory infection", "Heart-related conditions"],
        "when_to_see_doctor": "Seek EMERGENCY care immediately (call 108/112) for chest pressure, tightness, or pain spreading to the arm, jaw, or back, or with sweating/nausea.",
    },
    {
        "name": "Stomach Pain",
        "body_area": "Digestive",
        "possible_causes": ["Indigestion or gas", "Gastroenteritis", "Food intolerance", "Constipation", "Menstrual cramps"],
        "when_to_see_doctor": "Severe or worsening pain, rigid abdomen, persistent vomiting, blood in stool/vomit, high fever, or yellowing of eyes.",
    },
    {
        "name": "Dizziness",
        "body_area": "Head",
        "possible_causes": ["Dehydration", "Standing up too quickly", "Low blood sugar", "Inner ear issues", "Anemia"],
        "when_to_see_doctor": "Fainting, chest pain, slurred speech, facial drooping, weakness on one side, or frequent recurring episodes.",
    },
    {
        "name": "Joint Pain",
        "body_area": "Musculoskeletal",
        "possible_causes": ["Overuse or minor sprain", "Viral body aches", "Osteoarthritis", "Inflammatory arthritis"],
        "when_to_see_doctor": "Significant swelling, redness, warmth over a joint, inability to bear weight, fever, or pain lasting over 2 weeks.",
    },
    {
        "name": "Nausea",
        "body_area": "Digestive",
        "possible_causes": ["Stomach virus", "Motion sickness", "Food-related upset", "Migraine", "Medication side effect", "Early pregnancy"],
        "when_to_see_doctor": "Unable to keep fluids down for 24 hours, signs of severe dehydration, severe abdominal pain, or blood in vomit.",
    },
    {
        "name": "Sore Throat",
        "body_area": "ENT",
        "possible_causes": ["Viral cold or flu", "Dry air or voice strain", "Allergies", "Bacterial throat infection"],
        "when_to_see_doctor": "Trouble swallowing or breathing, drooling, high fever, severe one-sided pain, or symptoms lasting beyond 7 days.",
    },
    {
        "name": "Skin Rash",
        "body_area": "Skin",
        "possible_causes": ["Contact irritation or eczema", "Allergic reaction", "Heat rash", "Fungal or viral skin condition"],
        "when_to_see_doctor": "Rapidly spreading rash, facial/lip swelling or breathing trouble (emergency), fever, blisters, or painful purple spots.",
    },
    {
        "name": "Back Pain",
        "body_area": "Musculoskeletal",
        "possible_causes": ["Posture or muscle strain", "Prolonged sitting", "Heavy lifting", "Spinal disc irritation"],
        "when_to_see_doctor": "Pain with leg numbness/weakness, loss of bladder or bowel control (emergency), fever, or after a fall/injury.",
    },
    {
        "name": "Irregular Periods",
        "body_area": "Women's Health",
        "possible_causes": ["Stress or major weight change", "Thyroid imbalance", "PCOS/PCOD", "Perimenopause", "Pregnancy"],
        "when_to_see_doctor": "Missed periods (when pregnancy is possible), cycles regularly shorter than 21 or longer than 35 days, or very heavy bleeding.",
    },
    {
        "name": "Sleep Disturbance",
        "body_area": "General",
        "possible_causes": ["Stress or anxiety", "Irregular sleep schedule", "Late caffeine/screen use", "Pain or breathing issues"],
        "when_to_see_doctor": "Persistent insomnia lasting over a month, loud snoring with gasping pauses, or severe daytime sleepiness.",
    },
]

LAB_TEST_GLOSSARY = {
    "hemoglobin": "Protein in red blood cells that carries oxygen throughout the body. Low values may suggest anemia; high values can occur with dehydration or smoking.",
    "hgb": "Protein in red blood cells that carries oxygen throughout the body.",
    "hb": "Protein in red blood cells that carries oxygen throughout the body.",
    "wbc": "White blood cells — part of the immune system. Elevations often accompany infection or inflammation, though stress and medications can affect levels too.",
    "rbc": "Red blood cells transport oxygen from the lungs to tissues across the body.",
    "platelets": "Cell fragments that help blood clot after an injury. Very low or very high counts need prompt physician review.",
    "hematocrit": "Percentage of blood volume made up of red blood cells.",
    "glucose": "Blood sugar level, a primary energy source for the body. Interpretation depends heavily on whether the sample was fasting or post-meal.",
    "fasting blood sugar": "Blood sugar measured after 8–12 hours without food. Discuss elevated values with a doctor for confirmation testing.",
    "hba1c": "Reflects average blood sugar levels over roughly the past 2–3 months.",
    "cholesterol": "A waxy fat-like substance used by the body. High LDL ('bad') cholesterol over time can affect heart health.",
    "hdl": "High-density lipoprotein ('good' cholesterol), which helps clear excess cholesterol from the bloodstream.",
    "ldl": "Low-density lipoprotein ('bad' cholesterol). Lower target levels are often advised depending on personal cardiovascular risk.",
    "triglycerides": "A type of fat in the blood influenced by diet, blood sugar, and metabolism.",
    "creatinine": "A waste product filtered by the kidneys; commonly used to evaluate kidney function.",
    "urea": "A waste product formed from protein breakdown and cleared by the kidneys.",
    "bun": "Blood Urea Nitrogen — measures nitrogen from urea to help assess kidney function and hydration.",
    "tsh": "Thyroid-Stimulating Hormone, produced by the pituitary gland to regulate thyroid hormone output.",
    "t3": "Triiodothyronine — an active thyroid hormone influencing metabolism.",
    "t4": "Thyroxine — a primary thyroid hormone controlling energy use.",
    "vitamin d": "Supports bone strength, muscle function, and immune health.",
    "vitamin b12": "Important for nerve health, DNA production, and making red blood cells.",
    "ferritin": "Reflects the body's stored iron reserves.",
    "sgpt": "ALT (Alanine Aminotransferase) — a liver enzyme checked to evaluate liver health.",
    "alt": "Alanine Aminotransferase — a liver enzyme checked to evaluate liver health.",
    "sgot": "AST (Aspartate Aminotransferase) — an enzyme found in the liver, heart, and muscles.",
    "ast": "Aspartate Aminotransferase — an enzyme found in the liver, heart, and muscles.",
    "bilirubin": "A yellowish substance formed during red blood cell breakdown; cleared by the liver.",
    "sodium": "An essential electrolyte that balances fluids and supports nerve and muscle signals.",
    "potassium": "An electrolyte vital for normal heart rhythm, muscles, and nerves.",
    "calcium": "A mineral important for bones, teeth, muscle contraction, and nerve function.",
    "uric acid": "A natural waste product; high levels are sometimes associated with gout or kidney stones.",
    "esr": "Erythrocyte Sedimentation Rate — a non-specific marker that can rise with inflammation.",
    "crp": "C-Reactive Protein — a general blood marker of inflammation in the body.",
}
