from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.entities import (
    AccommodationRecord,
    AdminAuditLog,
    Location,
    Notification,
    ProviderHealth,
    Route,
    RouteSegment,
    SavedTrip,
    SystemLog,
    TouristAttraction,
    TouristDestination,
    TransportMode,
    TransportProvider,
    TransportSchedule,
    TripSegment,
    User,
    UserPreference,
    UserProfile,
    UserRole,
)
from app.security.auth import hash_password


def seed_database(db: Session, include_demo_accounts: bool = True) -> None:
    if db.query(UserRole).count() > 0:
        return

    # 1. Roles
    roles = [
        UserRole(name="traveler", description="Standard authenticated traveler"),
        UserRole(name="admin", description="Platform administrator with full oversight"),
        UserRole(name="moderator", description="Content & route data reviewer"),
    ]
    db.add_all(roles)
    db.flush()

    # 2. Demo Users (passwords hashed with bcrypt; never plaintext)
    traveler = None
    admin = None
    if include_demo_accounts:
        traveler = User(
            email="traveler@bonvoyage.in",
            hashed_password=hash_password("Traveler@BonVoyage2026!"),
            role_name="traveler",
            is_active=True,
            is_verified=True,
        )
        admin = User(
            email="admin@bonvoyage.in",
            hashed_password=hash_password("Admin@BonVoyage2026!"),
            role_name="admin",
            is_active=True,
            is_verified=True,
        )
        db.add_all([traveler, admin])
        db.flush()

        db.add_all([
            UserProfile(
                user_id=traveler.id,
                full_name="Arjun Krishnan",
                home_city="Salem",
                preferred_language="en",
                onboarding_completed=True,
            ),
            UserPreference(
                user_id=traveler.id,
                favourite_modes=["train", "metro", "bus"],
                saved_locations=["salem", "chennai", "ooty"],
                travel_style="balanced",
            ),
            UserProfile(
                user_id=admin.id,
                full_name="BON VOYAGE Operations Admin",
                home_city="Chennai",
                preferred_language="en",
                onboarding_completed=True,
            ),
            UserPreference(
                user_id=admin.id,
                favourite_modes=["train", "flight"],
                saved_locations=["chennai", "bengaluru"],
                travel_style="fast",
            ),
        ])

    # 3. Transport Modes
    modes = [
        TransportMode(code="train", display_name="Train", category="intercity", avg_speed_kmh=62, base_rate_per_km=0.8, image_path="/images/transport/train.jpg"),
        TransportMode(code="bus", display_name="Bus", category="intercity", avg_speed_kmh=50, base_rate_per_km=1.4, image_path="/images/transport/bus.jpg"),
        TransportMode(code="flight", display_name="Flight", category="air", avg_speed_kmh=650, base_rate_per_km=5.5, image_path="/images/transport/flight.jpg"),
        TransportMode(code="metro", display_name="Metro", category="urban", avg_speed_kmh=36, base_rate_per_km=2.5, image_path="/images/transport/metro.svg"),
        TransportMode(code="taxi", display_name="Taxi / Cab", category="road", avg_speed_kmh=58, base_rate_per_km=10.5, image_path="/images/transport/car.svg"),
        TransportMode(code="auto", display_name="Auto-rickshaw", category="first_last_mile", avg_speed_kmh=24, base_rate_per_km=14.0, image_path="/images/transport/car.svg"),
        TransportMode(code="car", display_name="Personal Car", category="road", avg_speed_kmh=64, base_rate_per_km=7.5, image_path="/images/transport/car.svg"),
        TransportMode(code="bike", display_name="Bike", category="road", avg_speed_kmh=50, base_rate_per_km=2.6, image_path="/images/transport/bike.svg"),
        TransportMode(code="ferry", display_name="Ferry", category="water", avg_speed_kmh=22, base_rate_per_km=3.0, image_path="/images/destinations/kerala.svg"),
        TransportMode(code="walking", display_name="Walking", category="first_last_mile", avg_speed_kmh=4.5, base_rate_per_km=0.0, image_path="/images/illustrations/walk.svg"),
    ]
    db.add_all(modes)
    db.flush()

    # 4. Transport Providers
    providers = [
        TransportProvider(
            code="southern_railway",
            name="Indian Railways / IRCTC (Demo Slot)",
            mode_code="train",
            booking_base_url="https://www.irctc.co.in",
            integration_status="demonstration_seeded",
            is_authorized=False,
            notes="Official railway partner API slot; redirects externally to IRCTC.",
        ),
        TransportProvider(
            code="tnstc_bus",
            name="TNSTC / Intercity Bus Operators (Demo Slot)",
            mode_code="bus",
            booking_base_url="https://www.tnstc.in",
            integration_status="demonstration_seeded",
            is_authorized=False,
            notes="State & private bus operator integration slot.",
        ),
        TransportProvider(
            code="redbus_slot",
            name="redBus / AbhiBus Partner Slot",
            mode_code="bus",
            booking_base_url="https://www.redbus.in",
            integration_status="demonstration_seeded",
            is_authorized=False,
            notes="External coach aggregation slot.",
        ),
        TransportProvider(
            code="airline_partner",
            name="Domestic Airline Aggregator Slot",
            mode_code="flight",
            booking_base_url="https://www.goindigo.in",
            integration_status="unavailable",
            is_authorized=False,
            notes="Connect authorized GDS/NDC flight API for live schedules.",
        ),
        TransportProvider(
            code="chennai_metro",
            name="CMRL / Metro Rail Transit",
            mode_code="metro",
            booking_base_url="https://chennaimetrorail.org",
            integration_status="demonstration_seeded",
            is_authorized=False,
            notes="Urban metro GTFS integration slot.",
        ),
        TransportProvider(
            code="cab_partner",
            name="Intercity Cab / Taxi Partner Slot",
            mode_code="taxi",
            booking_base_url="https://www.olacabs.com",
            integration_status="demonstration_seeded",
            is_authorized=False,
            notes="On-demand cab/auto estimation & external partner redirect.",
        ),
        TransportProvider(
            code="self_bike",
            name="Personal / Rental Two-Wheeler",
            mode_code="bike",
            booking_base_url="https://www.royalbrothers.com",
            integration_status="demonstration_seeded",
            is_authorized=False,
            notes="Fuel and rental estimation.",
        ),
    ]
    db.add_all(providers)
    db.flush()

    db.add_all([
        ProviderHealth(provider_code="irctc_rail", status="UNAVAILABLE", latency_ms=0, last_message="Live railway API credentials not configured; demonstration catalog active."),
        ProviderHealth(provider_code="intercity_bus", status="UNAVAILABLE", latency_ms=0, last_message="Live bus API credentials not configured; demonstration catalog active."),
        ProviderHealth(provider_code="airline_partner", status="UNAVAILABLE", latency_ms=0, last_message="Live airline feed unconfigured."),
        ProviderHealth(provider_code="metro_gtfs", status="UNAVAILABLE", latency_ms=0, last_message="GTFS feed URL not configured."),
    ])

    # 5. Locations (All 11 required India destinations + hubs)
    locations_data = [
        ("salem", "Salem", "Tamil Nadu", 11.6643, 78.1460, True, True, True, False, False, 82),
        ("chennai", "Chennai", "Tamil Nadu", 13.0827, 80.2707, True, True, True, True, False, 98),
        ("ooty", "Ooty", "Tamil Nadu", 11.4102, 76.6950, True, True, False, False, False, 95),
        ("kodaikanal", "Kodaikanal", "Tamil Nadu", 10.2381, 77.4892, False, True, False, False, False, 91),
        ("coimbatore", "Coimbatore", "Tamil Nadu", 11.0168, 76.9558, True, True, True, False, False, 87),
        ("madurai", "Madurai", "Tamil Nadu", 9.9252, 78.1198, True, True, True, False, False, 90),
        ("mysuru", "Mysuru", "Karnataka", 12.2958, 76.6394, True, True, True, False, False, 92),
        ("bengaluru", "Bengaluru", "Karnataka", 12.9716, 77.5946, True, True, True, True, False, 99),
        ("goa", "Goa", "Goa", 15.2993, 74.1240, True, True, True, False, True, 96),
        ("kerala", "Kerala (Kochi)", "Kerala", 9.9312, 76.2673, True, True, True, True, True, 95),
        ("delhi", "Delhi", "Delhi NCR", 28.6139, 77.2090, True, True, True, True, False, 97),
    ]
    loc_objs = {}
    for slug, name, state, lat, lng, rail, bus, air, metro, ferry, pop in locations_data:
        loc = Location(
            slug=slug,
            name=name,
            state=state,
            country="India",
            latitude=lat,
            longitude=lng,
            has_rail_hub=rail,
            has_bus_hub=bus,
            has_airport=air,
            has_metro=metro,
            has_ferry=ferry,
            popularity_score=pop,
        )
        db.add(loc)
        loc_objs[slug] = loc
    db.flush()

    # 6. Tourist Destinations & Attractions
    destinations_seed = [
        {
            "slug": "chennai",
            "title": "Chennai",
            "tagline": "Coastal Heritage, Metro Connectivity & Cultural Capital",
            "description": "Tamil Nadu's vibrant coastal capital blends historic temples, sweeping Marina Beach promenades, modern metro transit, and thriving South Indian culinary neighborhoods.",
            "category": "Coastal City",
            "best_season": "November – February",
            "avg_daily_budget_inr": 2400,
            "image_path": "/images/destinations/chennai.webp",
            "local_foods": ["Filter Coffee & Pongal", "Mylapore Dosai", "Marina Sundal", "Chettinad Meals"],
            "travel_tips": ["Use Chennai Metro (CMRL) between Central, Egmore, Guindy, and Airport to bypass peak road traffic.", "Carry sun protection for daytime coastal walks."],
            "attractions": [
                ("Marina Beach", "Nature", "Expansive urban shoreline ideal for sunrise and twilight strolls along the Bay of Bengal.", None, "Free public beach access", 90, 13.0500, 80.2824, 3.8, "Paved promenade along main stretch", "MRTS Thiruvallikeni / Bus / Auto", "/images/attractions/marina-beach.webp"),
                ("Kapaleeshwarar Temple", "Historical", "Iconic Dravidian gopuram architecture in historic Mylapore.", None, "Free entry; special darshan fees may apply", 75, 13.0338, 80.2699, 5.2, "Footwear removal required; check ramp entry", "Mylapore MRTS / Metro Thirumayilai", "/images/attractions/kapaleeshwarar.webp"),
                ("Fort St. George", "Historical", "17th-century coastal fortress and museum complex showcasing Chennai's colonial and legislative heritage.", None, "Museum entry nominal; verify counter rates", 90, 13.0796, 80.2870, 2.1, "Ground courtyard accessible; ID check at gate", "Chennai Fort MRTS / High Court Metro", "/images/attractions/fort-st-george.webp"),
                ("Government Museum Egmore", "Cultural", "Historic museum complex featuring Chola bronzes and heritage galleries.", 50, "Illustrative fee ~₹50; verify counter rates", 120, 13.0725, 80.2564, 2.4, "Ground-floor galleries accessible", "Egmore Railway & Metro", "/images/attractions/government-museum.webp"),
            ],
        },
        {
            "slug": "ooty",
            "title": "Ooty (Udhagamandalam)",
            "tagline": "Misty Nilgiri Tea Gardens & Heritage Mountain Rail",
            "description": "Nestled in the Nilgiri Biosphere, Ooty charms visitors with terraced tea estates, botanical gardens, cool mountain air, and the scenic Nilgiri Mountain Railway.",
            "category": "Hill Station",
            "best_season": "October – June",
            "avg_daily_budget_inr": 2600,
            "image_path": "/images/destinations/ooty.webp",
            "local_foods": ["Homemade Nilgiri Chocolates", "Fresh Varkey & Masala Tea", "Eucalyptus Honey"],
            "travel_tips": ["Book Nilgiri Mountain Railway seats early on IRCTC during peak months.", "Carry a light jacket even in summer evenings."],
            "attractions": [
                ("Government Botanical Garden", "Nature", "Terraced 55-acre hillside gardens showcasing rare flora and a fossilized tree trunk.", 50, "Illustrative entry ~₹50; camera fees extra", 105, 11.4184, 76.7113, 1.8, "Sloped pathways; wheelchairs available near gate", "Ooty Bus Stand / Auto"),
                ("Doddabetta Peak", "Nature", "Highest viewpoint in the Nilgiris offering sweeping misty valley vistas.", 20, "Illustrative viewpoint fee ~₹20", 90, 11.4009, 76.7358, 8.5, "Steep approach road; taxi recommended", "Local cab / Tour bus"),
            ],
        },
        {
            "slug": "kodaikanal",
            "title": "Kodaikanal",
            "tagline": "Pine-Clad Ridges, Star-Shaped Lake & Shola Forests",
            "description": "High in the Palani Hills, Kodaikanal offers tranquil lakeside cycling, misty cliff walks at Coaker's Walk, and fragrant eucalyptus groves.",
            "category": "Hill Station",
            "best_season": "September – May",
            "avg_daily_budget_inr": 2500,
            "image_path": "/images/destinations/kodaikanal.webp",
            "local_foods": ["Artisanal Cheese", "Spiced Corn & Hot Chocolate", "Hill Banana"],
            "travel_tips": ["Nearest major railhead is Kodai Road (~80 km uphill by bus or taxi).", "Morning walks before 9 AM offer the clearest valley views."],
            "attractions": [
                ("Kodaikanal Lake", "Nature", "Scenic 60-acre star-shaped lake ideal for cycling and quiet twilight walks.", None, "Free lakeside path; boating charges vary", 90, 10.2345, 77.4859, 0.8, "Level lakeside walkway", "Town center walking / Cycle rental"),
                ("Coaker's Walk", "Nature", "1-km paved mountain ridge promenade overlooking the southern plains.", 20, "Illustrative entry ~₹20", 60, 10.2308, 77.4926, 1.2, "Paved ridge path", "Walkable from Kodaikanal Lake"),
            ],
        },
        {
            "slug": "salem",
            "title": "Salem",
            "tagline": "Gateway to Yercaud Hills & Western Tamil Nadu Transit Hub",
            "description": "Surrounded by the Shevaroy and Nagaramalai hills, Salem is a key rail and highway hub known for mangoes, steel, textiles, and quick access to Yercaud.",
            "category": "Transit & Hills",
            "best_season": "October – March",
            "avg_daily_budget_inr": 1700,
            "image_path": "/images/destinations/salem.webp",
            "local_foods": ["Salem Thattuvadai Set", "Malgova Mangoes (Seasonal)", "Kambu Koozh"],
            "travel_tips": ["Salem Junction offers frequent rail links to Chennai, Bengaluru, and Coimbatore.", "Yercaud is just ~32 km uphill via 20 hairpin bends."],
            "attractions": [
                ("Yercaud Shevaroy Overlook", "Nature", "Cool hill station getaway perched at 1,515m overlooking Salem valley.", None, "Free viewpoints; park fees vary", 180, 11.7753, 78.2093, 31.0, "Mountain road; bus or cab from Salem", "TNSTC Hill Bus / Taxi"),
                ("Mettur Dam Park", "Landmark", "Historic engineering landmark on the Cauvery river with landscaped gardens.", 15, "Illustrative park fee ~₹15", 90, 11.7976, 77.8007, 52.0, "Flat park walkways", "Intercity bus / Cab"),
            ],
        },
        {
            "slug": "coimbatore",
            "title": "Coimbatore",
            "tagline": "Western Ghats Foothills, Heritage Mills & Clean Hill Access",
            "description": "A dynamic industrial and educational center framed by the Western Ghats, serving as the primary rail and air gateway to Ooty, Valparai, and Isha Yoga Center.",
            "category": "City & Foothills",
            "best_season": "October – March",
            "avg_daily_budget_inr": 2100,
            "image_path": "/images/destinations/coimbatore.webp",
            "local_foods": ["Kongu Arisi Paruppu Sadam", "Kalan Pepper Fry", "Annapoorna Filter Coffee"],
            "travel_tips": ["Coimbatore Junction connects seamlessly to Mettupalayam for the Nilgiri Mountain Railway."],
            "attractions": [
                ("Marudhamalai Hill Temple", "Historical", "Peaceful hillock temple set against lush Western Ghats forest slopes.", None, "Free entry; hill shuttle optional", 90, 11.0467, 76.8520, 14.0, "Temple steps & hill road shuttle available", "City bus / Auto / Cab"),
                ("VOC Park & Race Course Promenade", "Nature", "Tree-lined urban walking boulevard and family park in central Coimbatore.", None, "Free public promenade", 60, 11.0018, 76.9708, 2.0, "Level pedestrian tracks", "Town bus / Auto"),
            ],
        },
        {
            "slug": "madurai",
            "title": "Madurai",
            "tagline": "Ancient Temple Architecture & Culinary Night Markets",
            "description": "One of South Asia's oldest continuously inhabited cities, celebrated for the towering Meenakshi Amman Temple and iconic midnight street food.",
            "category": "Heritage",
            "best_season": "October – March",
            "avg_daily_budget_inr": 1900,
            "image_path": "/images/destinations/madurai.webp",
            "local_foods": ["Jigarthanda", "Madurai Bun Parotta", "Kari Dosai"],
            "travel_tips": ["Dress modestly when visiting temple complexes; mobile phones may require locker storage."],
            "attractions": [
                ("Meenakshi Amman Temple", "Historical", "Monumental Dravidian complex with 14 intricately sculpted gopurams.", None, "Free general entry; special darshan varies", 120, 9.9195, 78.1193, 1.0, "Flat courtyard; inner sanctum has steps", "Walkable from Madurai Junction / Auto"),
                ("Thirumalai Nayakkar Mahal", "Historical", "17th-century Indo-Saracenic palace famed for massive stucco pillars.", 50, "Illustrative fee ~₹50 (Indian citizens); verify counter", 75, 9.9151, 78.1237, 1.8, "Ground courtyard accessible", "Auto / Walk from Temple"),
            ],
        },
        {
            "slug": "mysuru",
            "title": "Mysuru",
            "tagline": "Royal Palaces, Sandalwood Heritage & Chamundi Views",
            "description": "Karnataka's cultural capital blends regal palace architecture, wide boulevards, yoga studios, and serene evening views from Chamundi Hill.",
            "category": "Heritage",
            "best_season": "October – February",
            "avg_daily_budget_inr": 2300,
            "image_path": "/images/destinations/mysuru.webp",
            "local_foods": ["Mysore Pak", "Mysore Masala Dosa", "Nanjangud Rasabale"],
            "travel_tips": ["Mysore Palace illumination typically occurs on Sunday evenings and festive days—verify locally."],
            "attractions": [
                ("Mysore Palace (Amba Vilas)", "Historical", "Grand Indo-Saracenic royal residence with stained-glass halls and courtyards.", 100, "Illustrative adult entry ~₹100; verify official counter", 120, 12.3051, 76.6551, 0.5, "Wheelchair ramps available on grounds", "City bus / Auto / Walk"),
                ("Chamundi Hill Viewpoint", "Nature", "Sacred hilltop overlooking Mysuru's illuminated city grid.", None, "Free hill viewpoint access", 90, 12.2725, 76.6708, 12.0, "Road access via bus or taxi", "KSRTC Hill Bus / Cab"),
            ],
        },
        {
            "slug": "bengaluru",
            "title": "Bengaluru",
            "tagline": "Garden Boulevards, Tech Hub & Seamless Metro Grid",
            "description": "India's innovation capital pairs lush urban parks like Cubbon Park and Lalbagh with Namma Metro connectivity and diverse dining districts.",
            "category": "Tech Hub",
            "best_season": "Year-round (Peak Oct – Feb)",
            "avg_daily_budget_inr": 3000,
            "image_path": "/images/destinations/bengaluru.webp",
            "local_foods": ["Benne Masala Dosa", "Bisi Bele Bath", "Craft Coffee in Indiranagar"],
            "travel_tips": ["Use Namma Metro Purple & Green lines to avoid peak outer-ring traffic."],
            "attractions": [
                ("Cubbon Park", "Nature", "300-acre emerald green lung in the heart of Bengaluru beside Vidhana Soudha.", None, "Free public park entry", 90, 12.9764, 77.5929, 1.2, "Paved walking avenues", "Cubbon Park Metro Station"),
                ("Lalbagh Botanical Garden", "Nature", "Historic 240-acre garden featuring a Victorian glasshouse and lakeside trails.", 30, "Illustrative entry ~₹30; free early morning walks", 105, 12.9507, 77.5848, 4.0, "Accessible paved loops", "Lalbagh Metro Station"),
            ],
        },
        {
            "slug": "goa",
            "title": "Goa",
            "tagline": "Twilight Coves, Portuguese Heritage & Coastal Rhythms",
            "description": "From quiet South Goa beaches and spice plantations to Fontainhas Latin Quarter lanes, Goa offers relaxed coastal exploration.",
            "category": "Beach",
            "best_season": "November – February",
            "avg_daily_budget_inr": 3200,
            "image_path": "/images/destinations/goa.webp",
            "local_foods": ["Goan Fish Curry & Rice", "Bebinca", "Poi Bread & Ros Omelette"],
            "travel_tips": ["Renting a licensed two-wheeler or pre-booking metered GoaMiles cabs helps manage coastal distances."],
            "attractions": [
                ("Fontainhas Latin Quarter", "Heritage", "Pastel-hued Portuguese-era heritage lanes in Panaji.", None, "Free walking exploration", 75, 15.4979, 73.8303, 1.5, "Narrow cobbled alleys", "Panaji Bus Stand / Cab"),
                ("Palolem & Agonda Coves", "Nature", "Crescent-shaped southern beaches framed by swaying palms.", None, "Free public beach access", 150, 15.0100, 74.0232, 65.0, "Direct coastal road access", "Canacona Rail / Cab"),
            ],
        },
        {
            "slug": "kerala",
            "title": "Kerala (Kochi & Backwaters)",
            "tagline": "Tranquil Backwaters, Water Metro & Spice Coast Heritage",
            "description": "Experience Fort Kochi's historic waterfront, India's pioneering Kochi Water Metro, and serene Alleppey backwater canals.",
            "category": "Backwaters",
            "best_season": "September – March",
            "avg_daily_budget_inr": 2800,
            "image_path": "/images/destinations/kerala.webp",
            "local_foods": ["Appam & Vegetable/Malabar Stew", "Karimeen Pollichathu", "Pazham Pori"],
            "travel_tips": ["Try the Kochi Water Metro for scenic, eco-friendly island transfers."],
            "attractions": [
                ("Fort Kochi & Chinese Fishing Nets", "Historical", "Atmospheric waterfront blending maritime history, art cafes, and sunset promenades.", None, "Free waterfront access", 120, 9.9658, 76.2421, 8.0, "Flat paved promenade", "Kochi Water Metro / Ferry / Auto"),
                ("Alleppey Backwater Canals", "Nature", "Palm-fringed lagoons navigated by ferry or houseboat.", 100, "Public ferry ~₹20–₹100; private houseboats vary", 180, 9.4981, 76.3388, 55.0, "Jetty boarding assistance varies", "Alappuzha Rail / KSRTC / Ferry"),
            ],
        },
        {
            "slug": "delhi",
            "title": "Delhi",
            "tagline": "Monumental Heritage, Express Metro & Cultural Boulevard",
            "description": "India's capital unites centuries of Mughal and colonial monuments with one of the world's most extensive urban metro networks.",
            "category": "Heritage & Capital",
            "best_season": "October – March",
            "avg_daily_budget_inr": 2900,
            "image_path": "/images/destinations/delhi.webp",
            "local_foods": ["Chandni Chowk Chole Bhature", "Paranthe Wali Gali", "Dilli Chaat"],
            "travel_tips": ["Delhi Metro Airport Express & Yellow/Violet lines connect New Delhi Rail, IGI Airport, and major monuments efficiently."],
            "attractions": [
                ("India Gate & Kartavya Path", "Landmark", "Illuminated ceremonial war memorial and landscaped evening promenade.", None, "Free public access", 90, 28.6129, 77.2295, 2.5, "Wide paved pedestrian lawns", "Central Secretariat / Khan Market Metro"),
                ("Humayun's Tomb", "Historical", "UNESCO World Heritage Mughal garden-tomb with symmetrical sandstone domes.", 40, "Illustrative fee ~₹40 (Indian citizens); verify ASI counter", 105, 28.5933, 77.2507, 6.0, "Ramps on main garden paths", "JLN Stadium Metro / Auto"),
            ],
        },
    ]

    for d_data in destinations_seed:
        loc = loc_objs[d_data["slug"]]
        dest = TouristDestination(
            location_id=loc.id,
            slug=d_data["slug"],
            title=d_data["title"],
            tagline=d_data["tagline"],
            description=d_data["description"],
            category=d_data["category"],
            best_season=d_data["best_season"],
            avg_daily_budget_inr=d_data["avg_daily_budget_inr"],
            image_path=d_data["image_path"],
            local_foods=d_data["local_foods"],
            travel_tips=d_data["travel_tips"],
            data_status="DEMONSTRATION",
        )
        db.add(dest)
        db.flush()
        for row in d_data["attractions"]:
            name, cat, desc, fee, fee_note, dur, lat, lng, dist, access, near_tr = row[:11]
            attr_img = row[11] if len(row) > 11 else d_data["image_path"]
            db.add(
                TouristAttraction(
                    destination_id=dest.id,
                    name=name,
                    category=cat,
                    description=desc,
                    entry_fee_inr=fee,
                    entry_fee_note=fee_note,
                    suggested_duration_mins=dur,
                    latitude=lat,
                    longitude=lng,
                    distance_from_center_km=dist,
                    accessibility_note=access,
                    nearby_transport=near_tr,
                    image_path=attr_img,
                    data_status="ESTIMATED",
                )
            )

    # 7. Accommodation Records (clearly labelled DEMONSTRATION)
    stays = [
        ("chennai", "Marina Horizon Suites", "Hotel", "mid_range", 2800, 2.1, ["Wi-Fi", "Metro Access", "Breakfast Option"], "/images/hotels/hotel-standard.webp"),
        ("chennai", "Central Railside Backpacker Inn", "Hostel", "budget", 950, 0.8, ["Wi-Fi", "24h Check-in", "Lockers"], "/images/hotels/hotel-budget.webp"),
        ("chennai", "Coromandel Aurora Rooftop", "Hotel", "luxury", 6800, 4.5, ["Rooftop Pool", "Airport Shuttle", "Spa"], "/images/hotels/hotel-premium.webp"),
        ("ooty", "Nilgiri Mist Tea Cottage", "Boutique", "mid_range", 2600, 1.9, ["Mountain View", "Tea Estate Walk", "Wi-Fi"], "/images/hotels/hotel-standard.webp"),
        ("ooty", "Charing Cross Traveler Stay", "Hotel", "budget", 1100, 0.6, ["Hot Water", "Heater", "Bus Stand Nearby"], "/images/hotels/hotel-budget.webp"),
        ("kodaikanal", "Pine Crest Lakeside Retreat", "Resort", "mid_range", 2900, 1.4, ["Lake Proximity", "Bonfire", "Wi-Fi"], "/images/hotels/resort.webp"),
        ("bengaluru", "Cubbon Skyline Executive Stay", "Hotel", "luxury", 5900, 1.5, ["Metro Access", "Gym", "Workspace"], "/images/hotels/hotel-premium.webp"),
        ("bengaluru", "Indiranagar Metro Pod Stay", "Hostel", "budget", 1050, 3.2, ["Metro 300m", "Coworking", "Wi-Fi"], "/images/hotels/hotel-budget.webp"),
        ("mysuru", "Palace Courtyard Heritage Inn", "Boutique", "mid_range", 2400, 1.1, ["Heritage Decor", "Breakfast", "Parking"], "/images/hotels/hotel-reception.webp"),
        ("goa", "Palolem Twilight Cove Villa", "Resort", "mid_range", 3400, 0.5, ["Beach Access", "Wi-Fi", "Scooter Rental Desk"], "/images/hotels/resort.webp"),
        ("kerala", "Fort Kochi Harbor House", "Homestay", "mid_range", 2500, 0.9, ["Waterfront", "Local Breakfast", "Ferry Access"], "/images/hotels/hotel-dining.webp"),
        ("delhi", "Connaught Central Express Hotel", "Hotel", "mid_range", 3100, 1.2, ["Metro Access", "24h Desk", "Wi-Fi"], "/images/hotels/hotel-reception.webp"),
        ("salem", "Shevaroy Transit Residency", "Hotel", "budget", 1200, 1.3, ["Near Salem Jn", "Parking", "Wi-Fi"], "/images/hotels/hotel-budget.webp"),
        ("madurai", "Vaigai Heritage Courtyard", "Hotel", "mid_range", 1950, 1.5, ["Temple View", "Vegetarian Dining", "Wi-Fi"], "/images/hotels/hotel-dining.webp"),
        ("coimbatore", "Nilgiri Foothill Residency", "Hotel", "mid_range", 2100, 2.0, ["Station Transfer", "Wi-Fi", "Gym"], "/images/hotels/hotel-standard.webp"),
    ]
    for slug, name, atype, tier, price, dist, amenities, img in stays:
        db.add(
            AccommodationRecord(
                location_slug=slug,
                name=name,
                accommodation_type=atype,
                tier=tier,
                estimated_price_per_night_inr=price,
                distance_to_center_km=dist,
                amenities=amenities,
                provider_name="Partner Accommodation Slot (Demo)",
                booking_redirect_url="https://www.makemytrip.com/hotels/",
                image_path=img,
                data_status="DEMONSTRATION",
            )
        )

    # 8. Salem -> Chennai EXACT Section 19 Demonstration Schedules + Key Corridors
    schedules_seed = [
        # SALEM -> CHENNAI (Exact Section 19 ranges)
        ("salem", "chennai", "train", "southern_railway", "Salem–Chennai Express (Demo)", "06:15", "11:45", 330, 340.0, 180, 400, 0, 0, "Illustrative Estimate — Verify IRCTC", "Budget Friendly", 0.84, "DEMONSTRATION"),
        ("salem", "chennai", "train", "southern_railway", "Yercaud Overnight SF Express (Demo)", "21:20", "03:05", 345, 340.0, 210, 400, 0, 0, "Illustrative Estimate — Verify IRCTC", "Overnight Sleeper", 0.80, "DEMONSTRATION"),
        ("salem", "chennai", "bus", "tnstc_bus", "SETC / Multi-Axle Express Coach (Demo)", "07:30", "13:30", 360, 345.0, 350, 800, 0, 0, "Illustrative Estimate — Verify Operator", "Flexible Options", 0.75, "DEMONSTRATION"),
        ("salem", "chennai", "bus", "redbus_slot", "Overnight AC Sleeper Coach (Demo)", "22:30", "04:45", 375, 345.0, 520, 800, 0, 0, "Illustrative Estimate — Verify Operator", "Sleeper Comfort", 0.77, "DEMONSTRATION"),
        ("salem", "chennai", "car", "cab_partner", "NH48 Intercity Taxi / Personal Car (Demo)", "Flexible", "+4h 30m", 270, 342.0, 2500, 4000, 0, 0, "Illustrative Estimate — Door-to-Door", "More Flexibility", 0.92, "DEMONSTRATION"),
        ("salem", "chennai", "flight", "airline_partner", "Air Corridor (Check Connections & Total Time)", "Varies", "Depends on Connections", 210, 340.0, 0, 0, 0, 1, "Varies — Connect Airline API", "Check Total Journey Time", 0.52, "DEMONSTRATION"),

        # CHENNAI -> SALEM reverse
        ("chennai", "salem", "train", "southern_railway", "Chennai Central–Salem SF Express (Demo)", "07:05", "12:25", 320, 340.0, 180, 400, 0, 0, "Illustrative Estimate — Verify IRCTC", "Budget Friendly", 0.85, "DEMONSTRATION"),
        ("chennai", "salem", "bus", "tnstc_bus", "Koyambedu/Kilambakkam Express Bus (Demo)", "09:00", "15:15", 375, 345.0, 350, 800, 0, 0, "Illustrative Estimate — Verify Operator", "Flexible Options", 0.74, "DEMONSTRATION"),
        ("chennai", "salem", "car", "cab_partner", "Highway Sedan Taxi / Drive (Demo)", "Flexible", "+4h 40m", 280, 342.0, 2500, 4000, 0, 0, "Illustrative Estimate — Door-to-Door", "More Flexibility", 0.91, "DEMONSTRATION"),

        # CHENNAI -> BENGALURU
        ("chennai", "bengaluru", "train", "southern_railway", "Shatabdi / Double Decker Rail (Demo)", "06:00", "11:00", 300, 362.0, 220, 1150, 0, 0, "Illustrative Estimate — Verify IRCTC", "Fast & Reliable", 0.88, "DEMONSTRATION"),
        ("chennai", "bengaluru", "bus", "redbus_slot", "Express Highway Volvo Coach (Demo)", "08:30", "15:00", 390, 350.0, 480, 1100, 0, 0, "Illustrative Estimate — Verify Operator", "Flexible Departures", 0.76, "DEMONSTRATION"),
        ("chennai", "bengaluru", "flight", "airline_partner", "MAA → BLR Regional Hop (Demo Advisory)", "Varies", "Approx 1h + Airport Time", 180, 290.0, 2600, 5400, 0, 0, "Check Live Airline Fare", "Fastest Air Leg", 0.81, "DEMONSTRATION"),
        ("chennai", "bengaluru", "car", "cab_partner", "Bengaluru Expressway Cab / Car (Demo)", "Flexible", "+5h 45m", 345, 348.0, 3400, 4800, 0, 0, "Illustrative Estimate", "Door-to-Door", 0.87, "DEMONSTRATION"),

        # BENGALURU -> MYSURU
        ("bengaluru", "mysuru", "train", "southern_railway", "Mysuru Express Rail (Demo)", "07:15", "09:45", 150, 139.0, 95, 380, 0, 0, "Illustrative Estimate — Verify IRCTC", "Best Budget", 0.89, "DEMONSTRATION"),
        ("bengaluru", "mysuru", "bus", "tnstc_bus", "KSRTC Airavat / Express Coach (Demo)", "08:00", "11:15", 195, 145.0, 220, 490, 0, 0, "Illustrative Estimate", "Frequent Service", 0.78, "DEMONSTRATION"),
        ("bengaluru", "mysuru", "car", "cab_partner", "Mysuru Expressway Cab (Demo)", "Flexible", "+2h 15m", 135, 143.0, 1750, 2500, 0, 0, "Illustrative Estimate", "Direct Comfort", 0.92, "DEMONSTRATION"),

        # CHENNAI -> OOTY
        ("chennai", "ooty", "train", "southern_railway", "Nilgiri Rail Connection via Mettupalayam (Demo)", "21:00", "10:15", 795, 535.0, 390, 1250, 0, 1, "Illustrative Estimate — 1 Transfer", "Scenic Heritage", 0.82, "DEMONSTRATION"),
        ("chennai", "ooty", "bus", "tnstc_bus", "Overnight Sleeper Coach to Ooty (Demo)", "20:30", "08:00", 690, 550.0, 750, 1650, 0, 0, "Illustrative Estimate", "Direct Hill Bus", 0.74, "DEMONSTRATION"),
        ("chennai", "ooty", "car", "cab_partner", "Intercity SUV / Car via Salem-Mettupalayam (Demo)", "Flexible", "+9h 30m", 570, 540.0, 6200, 8800, 0, 0, "Illustrative Estimate", "Private Scenic Drive", 0.88, "DEMONSTRATION"),
    ]
    for (orig, dest, mode, prov, svc, dep, arr, dur, dist, pmin, pmax, fees, trans, avail, tag, conv, status) in schedules_seed:
        db.add(
            TransportSchedule(
                origin_slug=orig,
                destination_slug=dest,
                mode_code=mode,
                provider_code=prov,
                service_name=svc,
                departure_time=dep,
                arrival_time=arr,
                duration_mins=dur,
                distance_km=dist,
                price_min_inr=pmin,
                price_max_inr=pmax,
                additional_fees_inr=fees,
                transfers_count=trans,
                availability_status=avail,
                highlight_tag=tag,
                convenience_score=conv,
                data_status=status,
            )
        )

    # 9. Seeded Schematic Multimodal Routes for Salem -> Chennai
    r1 = Route(
        origin_slug="salem",
        destination_slug="chennai",
        title="Train + Chennai Metro (Schematic Multimodal)",
        is_multimodal=True,
        distance_km=352.0,
        total_duration_mins=385,
        estimated_total_cost_inr=360,
        transfers_count=2,
        is_schematic_demo=True,
        feasibility_verified=True,
        data_status="DEMONSTRATION",
    )
    db.add(r1)
    db.flush()
    db.add_all([
        RouteSegment(route_id=r1.id, sequence_order=1, mode_code="auto", from_label="Salem City Center", to_label="Salem Junction (SA)", from_lat=11.6643, from_lng=78.1460, to_lat=11.6710, to_lng=78.1170, duration_mins=15, distance_km=4.5, estimated_cost_inr=90, transfer_wait_mins=0, notes="First-mile auto transfer"),
        RouteSegment(route_id=r1.id, sequence_order=2, mode_code="train", from_label="Salem Junction (SA)", to_label="MGR Chennai Central (MAS)", from_lat=11.6710, from_lng=78.1170, to_lat=13.0827, to_lng=80.2750, duration_mins=330, distance_km=340.0, estimated_cost_inr=230, transfer_wait_mins=15, notes="Express Rail corridor (illustrative ₹180–₹400)"),
        RouteSegment(route_id=r1.id, sequence_order=3, mode_code="metro", from_label="Puratchi Thalaivar Central Metro", to_label="T. Nagar / Guindy / Anna Nagar", from_lat=13.0827, from_lng=80.2750, to_lat=13.0418, to_lng=80.2341, duration_mins=25, distance_km=7.5, estimated_cost_inr=40, transfer_wait_mins=15, notes="CMRL Last-mile Metro connection"),
    ])

    r2 = Route(
        origin_slug="salem",
        destination_slug="chennai",
        title="Bus + Auto-rickshaw (Schematic Multimodal)",
        is_multimodal=True,
        distance_km=350.0,
        total_duration_mins=395,
        estimated_total_cost_inr=590,
        transfers_count=1,
        is_schematic_demo=True,
        feasibility_verified=True,
        data_status="DEMONSTRATION",
    )
    db.add(r2)
    db.flush()
    db.add_all([
        RouteSegment(route_id=r2.id, sequence_order=1, mode_code="bus", from_label="Salem New Bus Stand", to_label="Kilambakkam / Koyambedu Terminus", from_lat=11.6750, from_lng=78.1410, to_lat=13.0694, to_lng=80.2055, duration_mins=360, distance_km=345.0, estimated_cost_inr=480, transfer_wait_mins=0, notes="Intercity Coach (illustrative ₹350–₹800)"),
        RouteSegment(route_id=r2.id, sequence_order=2, mode_code="auto", from_label="Chennai Bus Terminus", to_label="Destination Neighborhood", from_lat=13.0694, from_lng=80.2055, to_lat=13.0827, to_lng=80.2707, duration_mins=22, distance_km=5.0, estimated_cost_inr=110, transfer_wait_mins=13, notes="Last-mile auto-rickshaw"),
    ])

    r3 = Route(
        origin_slug="salem",
        destination_slug="chennai",
        title="Train + Taxi (Schematic Door-to-Door)",
        is_multimodal=True,
        distance_km=351.0,
        total_duration_mins=375,
        estimated_total_cost_inr=540,
        transfers_count=1,
        is_schematic_demo=True,
        feasibility_verified=True,
        data_status="DEMONSTRATION",
    )
    db.add(r3)
    db.flush()
    db.add_all([
        RouteSegment(route_id=r3.id, sequence_order=1, mode_code="train", from_label="Salem Junction (SA)", to_label="Chennai Egmore / Central", from_lat=11.6710, from_lng=78.1170, to_lat=13.0827, to_lng=80.2750, duration_mins=330, distance_km=340.0, estimated_cost_inr=290, transfer_wait_mins=0, notes="Express Rail corridor"),
        RouteSegment(route_id=r3.id, sequence_order=2, mode_code="taxi", from_label="Chennai Railway Station", to_label="Hotel / Destination", from_lat=13.0827, from_lng=80.2750, to_lat=13.0500, to_lng=80.2824, duration_mins=30, distance_km=11.0, estimated_cost_inr=250, transfer_wait_mins=15, notes="Station taxi cab transfer"),
    ])

    if include_demo_accounts:
        # 10. Sample Saved Trip & Notifications for Demo Traveler
        trip = SavedTrip(
            user_id=traveler.id,
            title="Weekend Escape: Salem → Chennai",
            origin_slug="salem",
            destination_slug="chennai",
            departure_date="2026-12-18",
            return_date="2026-12-20",
            passengers=2,
            status="upcoming",
            estimated_total_inr=4850,
            selected_mode="train",
            notes="Train + Metro multimodal plan saved from comparison.",
        )
        db.add(trip)
        db.flush()
        db.add(
            TripSegment(
                trip_id=trip.id,
                sequence_order=1,
                mode_code="train",
                provider_name="Indian Railways / IRCTC (Demo Slot)",
                from_location="Salem Junction",
                to_location="MGR Chennai Central",
                departure_time="06:15",
                arrival_time="11:45",
                estimated_cost_inr=560,
                data_status="DEMONSTRATION",
            )
        )

        db.add_all([
            Notification(
                user_id=traveler.id,
                title="Salem → Chennai Demonstration Plan Saved",
                message="Your multimodal Train + Metro itinerary estimate is saved in My Trips. Verify live IRCTC availability before departure.",
                category="reminder",
            ),
            Notification(
                user_id=traveler.id,
                title="Live Provider Status Notice",
                message="Live railway and airline APIs are running in demonstration-estimate mode until partner keys are configured.",
                category="info",
            ),
            AdminAuditLog(
                admin_user_id=admin.id,
                action="INITIAL_DEMO_SEED",
                target_type="database",
                target_id="seed_v1",
                metadata_json={"destinations": 11, "schedules": len(schedules_seed)},
            ),
            SystemLog(
                level="INFO",
                component="seed",
                message="Initialized BON VOYAGE demonstration catalog.",
            ),
        ])

    db.commit()
