import pymongo
from pymongo.mongo_client import MongoClient
import certifi
import json
import os

# Validated connection string from debugging session
url = "mongodb+srv://guptaaryann02_db_user:MkLsi06mWHgb7vzG@cluster0.cwzknrg.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"

class LocalJSONCollection:
    def __init__(self, filepath="db.json"):
        self.filepath = filepath
        self._ensure_seeded()

    def _ensure_seeded(self):
        if not os.path.exists(self.filepath):
            initial_data = [
                {'user': 'user1', 'Name': 'Aarav Mehta', 'location': [23.2599, 77.4126], 'Budget': 5000.0, 'Hobbies': 'Cricket, Coding, Music', 'Is_Vegetarian': 'True', 'mobile': 9876543210, 'image': ''},
                {'user': 'user2', 'Name': 'Priya Sharma', 'location': [23.2625, 77.4140], 'Budget': 6000.0, 'Hobbies': 'Reading, Dancing, Cooking', 'Is_Vegetarian': 'True', 'mobile': 8765432109, 'image': ''},
                {'user': 'user3', 'Name': 'Rohan Das', 'location': [23.2500, 77.4000], 'Budget': 4500.0, 'Hobbies': 'Gaming, Movies, Travel', 'Is_Vegetarian': 'False', 'mobile': 7654321098, 'image': ''},
                {'user': 'user4', 'Name': 'Sneha Patel', 'location': [23.2700, 77.4200], 'Budget': 7000.0, 'Hobbies': 'Music, Painting, Gardening', 'Is_Vegetarian': 'True', 'mobile': 6543210987, 'image': ''},
                {'user': 'user5', 'Name': 'Vikram Singh', 'location': [23.2450, 77.4300], 'Budget': 5500.0, 'Hobbies': 'Gym, Football, Photography', 'Is_Vegetarian': 'False', 'mobile': 5432109876, 'image': ''},
                {'user': 'user6', 'Name': 'Ananya Rao', 'location': [23.2580, 77.4110], 'Budget': 6500.0, 'Hobbies': 'Cooking, Reading, Movies', 'Is_Vegetarian': 'True', 'mobile': 9988776655, 'image': ''},
                {'user': 'user7', 'Name': 'Kabir Kapoor', 'location': [23.2610, 77.4150], 'Budget': 5000.0, 'Hobbies': 'Gym, Coding, Music', 'Is_Vegetarian': 'False', 'mobile': 8877665544, 'image': ''}
            ]
            self._write_data(initial_data)

    def _read_data(self):
        if not os.path.exists(self.filepath):
            self._ensure_seeded()
        try:
            with open(self.filepath, 'r') as f:
                return json.load(f)
        except Exception:
            return []

    def _write_data(self, data):
        try:
            with open(self.filepath, 'w') as f:
                json.dump(data, f, indent=4)
        except Exception as e:
            print(f"Error writing local DB: {e}")

    def count_documents(self, filter_query):
        return len(self._read_data())

    def insert_one(self, document):
        data = self._read_data()
        data.append(document)
        self._write_data(data)
        return True

    def find(self, filter_query, projection=None):
        return self._read_data()

    def delete_one(self, filter_query):
        data = self._read_data()
        for idx, item in enumerate(data):
            match = True
            for k, v in filter_query.items():
                if item.get(k) != v:
                    match = False
                    break
            if match:
                data.pop(idx)
                self._write_data(data)
                return True
        return False

    def delete_many(self, filter_query):
        # basic implementation if needed
        data = self._read_data()
        initial_len = len(data)
        if not filter_query:
            self._write_data([])
            return True
        new_data = []
        for item in data:
            match = True
            for k, v in filter_query.items():
                if item.get(k) != v:
                    match = False
                    break
            if not match:
                new_data.append(item)
        self._write_data(new_data)
        return True

    def drop_indexes(self):
        pass

class mongo_retriever:
    def get_mongo_client(self, url):
        try:
            # Use certifi for SSL context to avoid certificate verification errors
            client = MongoClient(url, tlsCAFile=certifi.where(), serverSelectionTimeoutMS=2000)
            client.admin.command('ping')
            print("Pinged your deployment. You successfully connected to MongoDB!")
            return client
        except Exception as e:
            print(f"MongoDB Connection Error: {e}")
            return None
        
    def mongo_setup(self):
        mongo_client = self.get_mongo_client(url)
        if mongo_client is None:
            print("[WARNING] MongoDB connection failed. Falling back to local JSON database (db.json)...")
            return LocalJSONCollection()
        
        try:
            db = mongo_client["roomy"]
            collection = db["roomdata"]
            return collection
        except Exception as e:
            print(f"Error accessing database/collection: {e}. Falling back to local JSON database...")
            return LocalJSONCollection()
    
if __name__ == "__main__":
    retriever = mongo_retriever()
    collection = retriever.mongo_setup()

    if collection is not None:
        print(f"Collection ready. Stored profiles count: {collection.count_documents({})}")
    else:
        print("Failed to initialize database.")
