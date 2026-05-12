from flask import Flask, render_template, request, send_from_directory, jsonify
from inserter import mongo_retriever
from matching import model
from nearloc import nnear

import os
from werkzeug.utils import secure_filename

app = Flask(__name__)

UPLOAD_FOLDER = "images"
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Ensure 'images' folder exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Add standard CORS support without extra packages
@app.after_request
def add_cors_headers(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type,Authorization')
    response.headers.add('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,OPTIONS')
    return response

# Handle pre-flight OPTIONS requests globally
@app.route('/', defaults={'path': ''}, methods=['OPTIONS'])
@app.route('/<path:path>', methods=['OPTIONS'])
def options_handler(path):
    return '', 200

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/images/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

@app.route('/predict', methods=['GET', 'POST'])
def predict_datapoint():
    if request.method == 'GET':
        return render_template('form.html')

    try:
        # Retrieve form inputs
        Name = request.form.get('Name')
        latitude = request.form.get('latitude', '').strip()
        longitude = request.form.get('longitude', '').strip()

        if not latitude or not longitude:
            # Default coordinates for Bhopal/assigned location
            latitude = "23.2599"
            longitude = "77.4126"

        location = (float(latitude), float(longitude))

        Budget = request.form.get('Budget', '').strip()
        if not Budget:
            return "⚠️ Error: Budget is required."
        Budget = float(Budget)

        Hobbies = request.form.get('Hobbies', '').strip()
        Is_Vegetarian = request.form.get('Is_Vegetarian')
        mobile = request.form.get('mobile', '').strip()
        if not mobile.isdigit():
            return "⚠️ Error: Invalid mobile number."
        mobile = int(mobile)

        # Handle image upload
        image_data = ""
        if 'image' in request.files:
            image = request.files['image']
            if image and allowed_file(image.filename):
                # Read file and encode to base64
                import base64
                image_bytes = image.read()
                image_b64 = base64.b64encode(image_bytes).decode('utf-8')
                image_data = image_b64

        # Store data in MongoDB
        mret = mongo_retriever()
        collection = mret.mongo_setup()
        if collection is None:
            return "❌ MongoDB connection failed!"

        user_count = collection.count_documents({})
        user_number = f"user{user_count + 1}"

        user_data = {
            'user': user_number,
            'Name': Name,
            'location': location,
            'Budget': Budget,
            'Hobbies': Hobbies,
            'Is_Vegetarian': Is_Vegetarian,
            'mobile': mobile,
            'image': image_data
        }
        collection.insert_one(user_data)

        # Find nearest roommates
        near = nnear()
        collection.drop_indexes()  # clean for fresh distance check
        all_users = list(collection.find({}, {'_id': 0}))
        nearby_users = near.find_nearest_by_location(all_users, user_number)

        # ML model prediction
        ml = model()
        result = ml.fit_it(user_number, nearby=nearby_users)

        return render_template('return.html', results=result)

    except Exception as e:
        return f"🚨 An error occurred: {str(e)}"

# ==========================================
# REST API ENDPOINTS FOR CROSS-PLATFORM DEV
# ==========================================

@app.route('/api/status', methods=['GET'])
def api_status():
    mret = mongo_retriever()
    collection = mret.mongo_setup()
    if collection is None:
        return jsonify({"status": "error", "message": "Database disconnected"}), 500
    is_local = hasattr(collection, 'filepath')
    user_count = collection.count_documents({})
    return jsonify({
        "status": "healthy",
        "db_type": "Local JSON (db.json)" if is_local else "MongoDB Atlas",
        "user_count": user_count
    })

@app.route('/api/users', methods=['GET'])
def api_users():
    mret = mongo_retriever()
    collection = mret.mongo_setup()
    if collection is None:
        return jsonify({"error": "Database disconnected"}), 500
    users = list(collection.find({}, {'_id': 0}))
    return jsonify(users)

@app.route('/api/predict', methods=['POST'])
def api_predict():
    try:
        if request.is_json:
            data = request.get_json() or {}
        else:
            data = request.form or {}

        Name = data.get('Name')
        latitude = str(data.get('latitude', '')).strip()
        longitude = str(data.get('longitude', '')).strip()
        Budget = str(data.get('Budget', '')).strip()
        Hobbies = str(data.get('Hobbies', '')).strip()
        Is_Vegetarian = str(data.get('Is_Vegetarian', '')).strip()
        mobile = str(data.get('mobile', '')).strip()

        if not Name or not Budget or not mobile:
            return jsonify({"error": "Name, Budget, and mobile are required fields"}), 400

        if not latitude or not longitude:
            latitude = "23.2599"
            longitude = "77.4126"

        location = [float(latitude), float(longitude)]
        Budget = float(Budget)
        if not mobile.isdigit():
            return jsonify({"error": "Invalid mobile number"}), 400
        mobile = int(mobile)

        # Handle base64 image or file upload
        image_data = data.get('image', '')
        if not image_data and 'image' in request.files:
            image = request.files['image']
            if image and allowed_file(image.filename):
                import base64
                image_bytes = image.read()
                image_data = base64.b64encode(image_bytes).decode('utf-8')

        mret = mongo_retriever()
        collection = mret.mongo_setup()
        if collection is None:
            return jsonify({"error": "Database connection failed"}), 500

        user_count = collection.count_documents({})
        user_number = f"user{user_count + 1}"

        user_data = {
            'user': user_number,
            'Name': Name,
            'location': location,
            'Budget': Budget,
            'Hobbies': Hobbies,
            'Is_Vegetarian': Is_Vegetarian,
            'mobile': mobile,
            'image': image_data
        }
        collection.insert_one(user_data)

        # Find nearest roommates
        near = nnear()
        collection.drop_indexes()
        all_users = list(collection.find({}, {'_id': 0}))
        nearby_users = near.find_nearest_by_location(all_users, user_number)

        # ML model prediction
        ml = model()
        result = ml.fit_it(user_number, nearby=nearby_users)

        return jsonify({
            "user_id": user_number,
            "profile": user_data,
            "matches": result
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/reset', methods=['POST'])
def api_reset():
    try:
        mret = mongo_retriever()
        collection = mret.mongo_setup()
        if collection is None:
            return jsonify({"error": "Database connection failed"}), 500
        
        if hasattr(collection, 'filepath'):
            import os
            if os.path.exists(collection.filepath):
                os.remove(collection.filepath)
            collection._ensure_seeded()
        else:
            collection.delete_many({})
            initial_data = [
                {'user': 'user1', 'Name': 'Aarav Mehta', 'location': [23.2599, 77.4126], 'Budget': 5000.0, 'Hobbies': 'Cricket, Coding, Music', 'Is_Vegetarian': 'True', 'mobile': 9876543210, 'image': ''},
                {'user': 'user2', 'Name': 'Priya Sharma', 'location': [23.2625, 77.4140], 'Budget': 6000.0, 'Hobbies': 'Reading, Dancing, Cooking', 'Is_Vegetarian': 'True', 'mobile': 8765432109, 'image': ''},
                {'user': 'user3', 'Name': 'Rohan Das', 'location': [23.2500, 77.4000], 'Budget': 4500.0, 'Hobbies': 'Gaming, Movies, Travel', 'Is_Vegetarian': 'False', 'mobile': 7654321098, 'image': ''},
                {'user': 'user4', 'Name': 'Sneha Patel', 'location': [23.2700, 77.4200], 'Budget': 7000.0, 'Hobbies': 'Music, Painting, Gardening', 'Is_Vegetarian': 'True', 'mobile': 6543210987, 'image': ''},
                {'user': 'user5', 'Name': 'Vikram Singh', 'location': [23.2450, 77.4300], 'Budget': 5500.0, 'Hobbies': 'Gym, Football, Photography', 'Is_Vegetarian': 'False', 'mobile': 5432109876, 'image': ''},
                {'user': 'user6', 'Name': 'Ananya Rao', 'location': [23.2580, 77.4110], 'Budget': 6500.0, 'Hobbies': 'Cooking, Reading, Movies', 'Is_Vegetarian': 'True', 'mobile': 9988776655, 'image': ''},
                {'user': 'user7', 'Name': 'Kabir Kapoor', 'location': [23.2610, 77.4150], 'Budget': 5000.0, 'Hobbies': 'Gym, Coding, Music', 'Is_Vegetarian': 'False', 'mobile': 8877665544, 'image': ''}
            ]
            collection.insert_many(initial_data)
            
        return jsonify({"message": "Database reset to initial seed values successfully!"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(host='0.0.0.0', debug=True)
