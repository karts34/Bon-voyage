# Demonstration Seed Data

Seed data is automatically initialized on backend startup via `backend/app/database/seed.py` (`seed_database(db)`) when tables are empty.

Includes:
- 11 Indian destinations (`chennai`, `ooty`, `kodaikanal`, `coimbatore`, `madurai`, `salem`, `mysuru`, `bengaluru`, `goa`, `kerala`, `delhi`) with curated attractions & accommodations.
- Section 19 **Salem → Chennai** illustrative transport comparison (`Train ₹180–₹400`, `Bus ₹350–₹800`, `Car/Taxi ₹2,500–₹4,000`, `Flight Varies`) and schematic multimodal routes (`Train + Metro`, `Bus + Auto`, `Train + Taxi`).
- Demo Traveler (`traveler@bonvoyage.in`) and Admin (`admin@bonvoyage.in`) accounts with bcrypt-hashed passwords.
