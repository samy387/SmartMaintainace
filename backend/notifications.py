import os
import time
from typing import List, Optional
from pydantic import BaseModel

class Notification(BaseModel):
    id: int
    timestamp: float
    type: str  # SMS, Email, Push
    recipient: str
    message: str
    severity: str
    status: str # Sent, Failed, Pending

class NotificationService:
    def __init__(self):
        self.notifications: List[Notification] = []
        self.counter = 0

    def send_alert(self, recipient: str, message: str, severity: str = "WARNING", channels: Optional[List[str]] = None):
        if not channels:
            channels = ["Email", "Push"]
            
        timestamp = time.time()
        for channel in channels:
            self.counter += 1
            notif = Notification(
                id=self.counter,
                timestamp=timestamp,
                type=channel,
                recipient=recipient,
                message=message,
                severity=severity,
                status="Sent" # In a real app, this would be Pending until confirmed
            )
            self.notifications.append(notif)
            print(f"[ALERT] Sent {channel} to {recipient}: {message} [{severity}]")
            
        return self.notifications[-len(channels):]

    def get_history(self):
        return [n.model_dump() for n in self.notifications]

# Global instance
notification_service = NotificationService()
