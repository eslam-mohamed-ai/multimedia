import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from flask import Flask, request, jsonify
from flask_cors import CORS
import runner

app = Flask(__name__, static_folder=ROOT, static_url_path="")
CORS(app)
FILES = {"04": "session04_digital_images.py", "05": "session05_histogram.py",
         "06": "session06_color_models.py", "07": "session07_image_quantization.py"}

@app.after_request
def pna(r):  # allow https://*.github.io to call localhost
    r.headers["Access-Control-Allow-Private-Network"] = "true"
    return r

@app.route("/")
def index(): return app.send_static_file("index.html")

@app.route("/api/ping")
def ping(): return jsonify(ok=True)

@app.route("/api/run/<sid>", methods=["POST"])
def run(sid):
    if sid not in FILES or "image" not in request.files:
        return jsonify(error="bad request"), 400
    with open(os.path.join(ROOT, "sessions", FILES[sid]), encoding="utf-8") as f:
        code = f.read()
    return jsonify(events=runner.run_original(code, request.files["image"].read()))

if __name__ == "__main__":
    print("Server running on http://localhost:5000")
    app.run(port=5000)
