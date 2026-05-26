from fastapi import APIRouter

router = APIRouter()

@router.get("/translations")
async def get_translations(lang: str = "en"):
    translations = {
        "en": {
            "welcome": "Welcome to CrowdSafe Sentinel",
            "tagline": "Safeguarding Bharat's roads together",
            "report_hazard": "Report Road Hazard",
            "leaderboard": "Leaderboard",
            "quiz": "Road Rules Quiz"
        },
        "ml": {
            "welcome": "ക്രൗഡ്സേഫ് സെന്റിനലിലേക്ക് സ്വാഗതം",
            "tagline": "ഭാരതത്തിലെ റോഡുകൾ ഒന്നിച്ച് സുരക്ഷിതമാക്കാം",
            "report_hazard": "റോഡ് അപകടസാധ്യത റിപ്പോർട്ട് ചെയ്യുക",
            "leaderboard": "ലീഡർബോർഡ്",
            "quiz": "റോഡ് നിയമ ക്വിസ്"
        }
    }
    return translations.get(lang, translations["en"])

@router.get("/quiz")
async def get_road_quiz(lang: str = "en"):
    questions = {
        "en": [
            {
                "q": "What is the maximum speed limit for cars on National Highways in Bharat?",
                "options": ["70 km/h", "90 km/h", "110 km/h", "80 km/h"],
                "correct": 1
            },
            {
                "q": "What does a double continuous yellow line in the center of the road mean?",
                "options": ["Overtaking allowed", "No overtaking or crossing allowed", "One-way traffic", "Parking allowed"],
                "correct": 1
            },
            {
                "q": "Which side of the road should a slow-moving vehicle keep to?",
                "options": ["Left", "Right", "Middle", "Any"],
                "correct": 0
            }
        ],
        "ml": [
            {
                "q": "ഭാരതത്തിലെ ദേശീയ പാതകളിൽ കാറുകളുടെ പരമാവധി വേഗത എത്രയാണ്?",
                "options": ["70 കി.മീ/മണിക്കൂർ", "90 കി.മീ/മണിക്കൂർ", "110 കി.മീ/മണിക്കൂർ", "80 കി.മീ/മണിക്കൂർ"],
                "correct": 1
            },
            {
                "q": "റോഡിന് നടുവിലെ ഇരട്ട മഞ്ഞ വരകൾ എന്തിനെ സൂചിപ്പിക്കുന്നു?",
                "options": ["മറികടക്കാം", "മറികടക്കാനോ ലൈൻ മുറിച്ചു കടക്കാനോ പാടില്ല", "വൺ-വേ", "പാർക്കിംഗ് അനുവദനീയം"],
                "correct": 1
            },
            {
                "q": "വേഗത കുറഞ്ഞ വാഹനങ്ങൾ റോഡിന്റെ ഏതു വശത്തു ചേർന്ന് പോകണം?",
                "options": ["ഇടത്", "വലത്", "നടുവിൽ", "ഏതു വശവും"],
                "correct": 0
            }
        ]
    }
    return questions.get(lang, questions["en"])
