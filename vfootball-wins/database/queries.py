import datetime
from typing import List, Optional, Dict, Any
from sqlalchemy import select, update, delete, desc
from sqlalchemy.ext.asyncio import AsyncSession
from database.models import User, Admin, SystemSetting, Match, Prediction, SystemLog

async def get_or_create_user(session: AsyncSession, telegram_id: int, username: Optional[str] = None) -> User:
    """Gets a user by Telegram ID, or registers them if they don't exist."""
    stmt = select(User).where(User.telegram_id == telegram_id)
    result = await session.execute(stmt)
    user = result.scalar_one_or_none()

    if not user:
        user = User(
            telegram_id=telegram_id,
            username=username,
            created_at=datetime.datetime.utcnow(),
            last_activity=datetime.datetime.utcnow()
        )
        session.add(user)
        await session.commit()
        await session.refresh(user)
    else:
        # Update username and last activity
        user.last_activity = datetime.datetime.utcnow()
        if username and user.username != username:
            user.username = username
        await session.commit()
    
    return user

async def get_user_by_id(session: AsyncSession, telegram_id: int) -> Optional[User]:
    stmt = select(User).where(User.telegram_id == telegram_id)
    result = await session.execute(stmt)
    return result.scalar_one_or_none()

async def get_all_users(session: AsyncSession, limit: int = 100, offset: int = 0) -> List[User]:
    stmt = select(User).order_by(desc(User.created_at)).limit(limit).offset(offset)
    result = await session.execute(stmt)
    return list(result.scalars().all())

async def ban_user(session: AsyncSession, telegram_id: int, status: bool = True) -> bool:
    stmt = update(User).where(User.telegram_id == telegram_id).values(banned=status)
    await session.execute(stmt)
    await session.commit()
    return True

async def update_premium_status(
    session: AsyncSession, 
    telegram_id: int, 
    premium_status: bool, 
    expiry_days: int = 0
) -> bool:
    expiry_date = None
    if premium_status and expiry_days > 0:
        expiry_date = datetime.datetime.utcnow() + datetime.timedelta(days=expiry_days)
    
    stmt = update(User).where(User.telegram_id == telegram_id).values(
        premium_status=premium_status,
        premium_expiry=expiry_date
    )
    await session.execute(stmt)
    await session.commit()
    return True

async def add_prediction(
    session: AsyncSession, 
    telegram_id: int, 
    prediction_data: Dict[str, Any], 
    result: str = "pending"
) -> Prediction:
    user = await get_or_create_user(session, telegram_id)
    prediction = Prediction(
        user_id=user.id,
        prediction_data=prediction_data,
        result=result
    )
    session.add(prediction)
    # Increment user prediction count
    user.prediction_count += 1
    await session.commit()
    await session.refresh(prediction)
    return prediction

async def get_user_predictions(session: AsyncSession, telegram_id: int, limit: int = 20) -> List[Prediction]:
    stmt = select(Prediction).join(User).where(User.telegram_id == telegram_id).order_by(desc(Prediction.created_at)).limit(limit)
    result = await session.execute(stmt)
    return list(result.scalars().all())

async def get_system_setting(session: AsyncSession, key: str, default: str = "") -> str:
    stmt = select(SystemSetting).where(SystemSetting.key == key)
    result = await session.execute(stmt)
    setting = result.scalar_one_or_none()
    return setting.value if setting else default

async def set_system_setting(session: AsyncSession, key: str, value: str) -> None:
    stmt = select(SystemSetting).where(SystemSetting.key == key)
    result = await session.execute(stmt)
    setting = result.scalar_one_or_none()
    if setting:
        setting.value = value
    else:
        setting = SystemSetting(key=key, value=value)
        session.add(setting)
    await session.commit()

async def create_system_log(session: AsyncSession, action: str, user: Optional[str] = None) -> SystemLog:
    log = SystemLog(action=action, user=user)
    session.add(log)
    await session.commit()
    await session.refresh(log)
    return log

async def get_all_logs(session: AsyncSession, limit: int = 100) -> List[SystemLog]:
    stmt = select(SystemLog).order_by(desc(SystemLog.timestamp)).limit(limit)
    result = await session.execute(stmt)
    return list(result.scalars().all())
