import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from database.queries import get_or_create_user, update_premium_status
from database.models import User

class TrialManager:
    @staticmethod
    async def grant_free_trial(session: AsyncSession, telegram_id: int, username: str) -> bool:
        """Grants a first-time 1-day free trial to a user."""
        user = await get_or_create_user(session, telegram_id, username)
        
        # Check if they have already claimed predictions or trial
        if user.prediction_count > 0 or user.premium_status:
            return False  # Not eligible for free trial

        # Activate premium trial for 24 hours
        return await update_premium_status(session, telegram_id, True, expiry_days=1)
