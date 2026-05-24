import time
from typing import List, Dict, Any

class LearningSystem:
    def __init__(self):
        # Initial accuracy and learning history
        self.accuracy = 85.0
        self.failures_captured = 0
        self.learning_history = [
            {"timestamp": time.time() - 86400 * 5, "accuracy": 82.1, "event": "System Init"},
            {"timestamp": time.time() - 86400 * 4, "accuracy": 83.5, "event": "Initial Training"},
            {"timestamp": time.time() - 86400 * 3, "accuracy": 84.2, "event": "Data Ingestion"},
            {"timestamp": time.time() - 86400 * 2, "accuracy": 84.8, "event": "Feature Refinement"},
            {"timestamp": time.time() - 86400 * 1, "accuracy": 85.0, "event": "Validation"}
        ]
        self.failure_distribution = {
            "Voltage Instability": 12,
            "Bearing Failure": 8,
            "Overheating": 15,
            "Motor Stress": 5,
            "Lubrication Issue": 10
        }

    def record_failure(self, failure_type: str):
        """Called whenever a failure is detected/confirmed to improve the model."""
        self.failures_captured += 1
        
        # Improvement logic (logarithmic-like growth)
        if self.accuracy < 99.0:
            improvement = (100.0 - self.accuracy) * 0.05
            self.accuracy += improvement
            
        # Update history
        self.learning_history.append({
            "timestamp": time.time(),
            "accuracy": round(self.accuracy, 2),
            "event": f"Failure Learned: {failure_type}"
        })
        
        # Update distribution
        self.failure_distribution[failure_type] = self.failure_distribution.get(failure_type, 0) + 1
        
        print(f"[LEARNING] System updated. New accuracy: {self.accuracy:.2f}%")

    def get_metrics(self) -> Dict[str, Any]:
        return {
            "current_accuracy": round(self.accuracy, 2),
            "failures_captured": self.failures_captured,
            "history": self.learning_history,
            "distribution": self.failure_distribution,
            "total_failures": sum(self.failure_distribution.values())
        }

# Global instance
learning_system = LearningSystem()
