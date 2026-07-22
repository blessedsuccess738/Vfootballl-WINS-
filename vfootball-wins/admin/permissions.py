from aiogram.types import Message, CallbackQuery
from config import settings
from database.connection import async_session_maker
from database.models import Admin
from sqlalchemy import select

async def is_user_admin(telegram_id: int) -> bool:
    """Checks if a user is authorized as an administrator."""
    # 1. Hardcoded emergency admins from config file (.env)
    if telegram_id in settings.admin_ids_list:
        return True

    # 2. Check if registered in admins table
    async with async_session_maker() as session:
        stmt = select(Admin).where(Admin.telegram_id == telegram_id)
        result = await session.execute(stmt)
        admin = result.scalar_one_or_none()
        return admin is not None
