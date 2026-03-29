import os
import sys

# Current script is in backend dir
backend_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.append(backend_dir)

from app.services.predict_service_v2 import parkinson_secondary_rule

def test_parkinson_rules():
    test_cases = [
        {"motor": 20.0, "mmse": 28.0, "expected": "Normal (No Dementia)"},
        {"motor": 35.0, "mmse": 25.0, "expected": "Parkinson (No Dementia)"},
        {"motor": 50.0, "mmse": 22.0, "expected": "Parkinson with Cognitive Decline (Dementia Risk)"},
        {"motor": 70.0, "mmse": 15.0, "expected": "High Dementia Risk (Dementia)"},
        {"motor": 10.0, "mmse": 20.0, "expected": "Moderate Risk (Possible Dementia Risk)"}
    ]

    print("Running Parkinson Numerical Rule Tests...")
    for tc in test_cases:
        decision, prob = parkinson_secondary_rule(tc["motor"], tc["mmse"])
        print(f"Motor: {tc['motor']}, MMSE: {tc['mmse']} -> Decision: {decision} (Prob: {prob})")
        assert decision == tc["expected"], f"Failed: Expected {tc['expected']}, got {decision}"
    
    print("All tests passed!")

if __name__ == "__main__":
    try:
        test_parkinson_rules()
    except Exception as e:
        print(f"Verification failed: {e}")
        sys.exit(1)
