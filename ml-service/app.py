from flask import Flask, request, jsonify
import pandas as pd
from sklearn.ensemble import RandomForestClassifier

app = Flask(__name__)

# Dummy training data
# [amount, frequency]
data = pd.DataFrame({
    "amount": [1000,2000,5000,10000,20000,30000],
    "frequency": [1,2,1,5,10,15],
    "age": [25,30,40,50,60,45],
    "previous_claims": [0,1,0,3,5,7],
    "fraud": [0,0,0,1,1,1]
})

X = data.drop("fraud", axis=1)
y = data["fraud"]

model = RandomForestClassifier()
model.fit(X, y)

@app.route("/predict", methods=["POST"])
def predict():
    amount = float(data.get("amount", 0))
    frequency = float(data.get("frequency", 1))
    age = float(data.get("age", 30))
    previous_claims = float(data.get("previous_claims", 0))

    prediction = model.predict([[amount, frequency, age, previous_claims]])[0]
    probability = model.predict_proba([[amount, frequency, age, previous_claims]])[0][1]
    
    return jsonify({
        "fraud": int(prediction),
        "fraud_probability": float(probability)
    })

if __name__ == "__main__":
    app.run(port=5001, debug=True)