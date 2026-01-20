#  Roommate Dekho

Roommate Dekho is a web-based intelligent roommate matching system that allows users to find the most compatible roommates based on their preferences, lifestyle, hobbies, budget, dietary habits, and **location** using machine learning and geospatial filtering.

---

##  Features

-  **ML-Based Compatibility Matching**
- 📍 **Google Maps Integration** for location selection
- 🏷️ Store and retrieve user profiles from **MongoDB**
-  Upload profile images
-  Mobile-friendly UI (responsive)
-  Nearest roommates search based on location

---

##  Tech Stack

| Component       | Technology                  |
|----------------|-----------------------------|
| Frontend        | HTML5, CSS3, JavaScript     |
| Backend         | Flask (Python)              |
| Database        | MongoDB (via PyMongo)       |
| ML Matching     | Scikit-learn, FAISS         |
| Maps Integration| Google Maps API             |

---

##  Screenshots

> Add screenshots of:
- The form page with Google Maps
- Results page showing matched roommates

---

##  Folder Structure

Roommate-Dekho/
│
├── static/ # (Optional) CSS, JS, images
├── templates/ # HTML templates (form.html, return.html)
├── images/ # Uploaded profile pictures
├── app.py # Main Flask app
├── inserter.py # MongoDB insertion logic
├── matching.py # ML matching logic
├── nearloc.py # Nearby location filtering
├── requirements.txt # Dependencies
└── README.md # You're here!"# Roommate-Dekho" 
