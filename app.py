import os
from flask import Flask, render_template
from routes_Part1 import part1_api
from routes_Part3 import part3_api

app = Flask(__name__)

# Separate API namespaces keep the dashboard modules independent.
app.register_blueprint(part1_api)
app.register_blueprint(part3_api)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/health")
def health():
    return "Zewail University Dashboard is running!", 200


if __name__ == "__main__":
    # Render provides PORT. The default keeps local development on port 5000.
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=False)
