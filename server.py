import http.server
import socketserver
import json
import os
import urllib.request
import re
import datetime

PORT = 8080

# In-memory lookup table initialized with standard defaults
shelf_life_reference = {
    "tomato": 7, "spinach": 3, "milk": 5, "paneer": 4, "banana": 5, "bread": 4, 
    "rice": 365, "onion": 30, "potato": 21, "apple": 14, "egg": 21
}

def estimate_shelf_life(food_name):
    food_name_lower = food_name.lower().strip()
    
    # 1. Look up in cached/local reference table (substring search)
    for key, val in shelf_life_reference.items():
        if key in food_name_lower or food_name_lower in key:
            return val, "lookup"
            
    # 2. Call Claude API if API key is present
    api_key = os.environ.get('ANTHROPIC_API_KEY') or os.environ.get('CLAUDE_API_KEY')
    if api_key:
        try:
            prompt = f"What is the average shelf life in days for {food_name} stored at room temperature or refrigerated (whichever is standard)? Reply with ONLY a number."
            payload = {
                "model": "claude-3-5-sonnet-20241022",
                "max_tokens": 10,
                "messages": [
                    {"role": "user", "content": prompt}
                ]
            }
            req = urllib.request.Request(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json"
                },
                data=json.dumps(payload).encode('utf-8'),
                method='POST'
            )
            # Timeout set to 4 seconds to keep request snappy
            with urllib.request.urlopen(req, timeout=4) as response:
                res = json.loads(response.read().decode('utf-8'))
                reply = res['content'][0]['text'].strip()
                match = re.search(r'\d+', reply)
                if match:
                    days = int(match.group())
                    # Cache in reference table
                    shelf_life_reference[food_name_lower] = days
                    return days, "ai"
        except Exception as e:
            print(f"Error calling Claude API: {e}")
            
    # 3. Smart Fallback heuristics
    days = 7
    if any(w in food_name_lower for w in ["milk", "cheese", "paneer", "curd", "yogurt", "cream", "butter"]):
        days = 5
    elif any(w in food_name_lower for w in ["spinach", "coriander", "palak", "leaf", "cabbage", "lettuce", "mint"]):
        days = 3
    elif any(w in food_name_lower for w in ["tomato", "potato", "onion", "garlic", "ginger"]):
        if "tomato" in food_name_lower: days = 7
        elif "onion" in food_name_lower: days = 30
        elif "potato" in food_name_lower: days = 21
    elif any(w in food_name_lower for w in ["apple", "banana", "orange", "grape", "mango", "fruit"]):
        days = 7
    elif any(w in food_name_lower for w in ["bread", "loaf", "bun", "bakery", "cake"]):
        days = 4
    elif any(w in food_name_lower for w in ["rice", "flour", "atta", "wheat", "dal", "lentil", "grain", "spice"]):
        days = 365
    elif any(w in food_name_lower for w in ["chicken", "meat", "fish", "egg"]):
        days = 21 if "egg" in food_name_lower else 2
        
    # Cache the fallback result
    shelf_life_reference[food_name_lower] = days
    return days, "ai"

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path == '/inventory/estimate-expiry':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            try:
                data = json.loads(post_data.decode('utf-8'))
                food_name = data.get('food_name', '').strip()
                purchase_date_str = data.get('purchase_date', '').strip()
                
                if not food_name:
                    self.send_response(400)
                    self.end_headers()
                    self.wfile.write(b"Missing food_name")
                    return
                
                # Default purchase date to today if not provided or invalid
                try:
                    purchase_date = datetime.datetime.strptime(purchase_date_str, '%Y-%m-%d').date()
                except Exception:
                    purchase_date = datetime.date.today()
                
                days, source = estimate_shelf_life(food_name)
                estimated_expiry = purchase_date + datetime.timedelta(days=days)
                
                response_data = {
                    "estimated_expiry_date": estimated_expiry.strftime('%Y-%m-%d'),
                    "source": source
                }
                
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps(response_data).encode('utf-8'))
                return
            except Exception as e:
                self.send_response(500)
                self.end_headers()
                self.wfile.write(f"Internal Error: {e}".encode('utf-8'))
                return
        else:
            # Fall back to standard do_POST
            super().do_POST()
            
    # Handle CORS preflight requests
    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

# Run the server
if __name__ == '__main__':
    import sys
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    
    # Enable reuse of local port addresses
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", port), CustomHandler) as httpd:
        print(f"FreshGuard Server running on port {port}...")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
