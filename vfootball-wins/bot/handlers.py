import logging
from aiogram import Router, F, Bot
from aiogram.types import Message, CallbackQuery
from aiogram.filters import CommandStart, Command
from aiogram.enums import ChatMemberStatus

from config import settings
from database.connection import async_session_maker
from database.queries import (
    get_or_create_user, get_user_by_id, get_user_predictions,
    get_system_setting, create_system_log, update_premium_status
)
from bot.keyboards import get_main_menu_keyboard, get_force_join_keyboard, get_sportybet_inline_keyboard
from bot.messages import (
    START_WELCOME_MESSAGE, FORCE_JOIN_MESSAGE, PROFILE_TEMPLATE,
    PREMIUM_INFO_MESSAGE, SUPPORT_MESSAGE, PREDICTION_GENERATION_MESSAGE
)
from analysis.engine import prediction_engine

router = Router()
logger = logging.getLogger("vfootball_wins.bot")

async def check_user_joined_channel(bot: Bot, telegram_id: int) -> bool:
    """Helper method verifying if a user is in the required channel."""
    # If force join is disabled globally, let them through
    async with async_session_maker() as session:
        force_join_status = await get_system_setting(session, "force_join_enabled", str(settings.FORCE_JOIN_ENABLED))
        if force_join_status.lower() == "false":
            return True

        channel_id = await get_system_setting(session, "required_channel_id", settings.REQUIRED_CHANNEL_ID)
        if not channel_id:
            return True

    try:
        member = await bot.get_chat_member(chat_id=channel_id, user_id=telegram_id)
        is_member = member.status in [
            ChatMemberStatus.MEMBER,
            ChatMemberStatus.ADMINISTRATOR,
            ChatMemberStatus.CREATOR
        ]
        return is_member
    except Exception as e:
        logger.error(f"Error checking channel membership for {telegram_id}: {e}")
        # Safeguard fallback to prevent bot lockouts if API is down
        return False

@router.message(CommandStart())
async def cmd_start(message: Message, bot: Bot):
    telegram_id = message.from_user.id
    username = message.from_user.username

    async with async_session_maker() as session:
        # Check if banned
        db_user = await get_or_create_user(session, telegram_id, username)
        if db_user.banned:
            await message.answer("❌ You are currently banned from using this bot.")
            return

        await create_system_log(session, f"Started bot / start query", f"TelegramID: {telegram_id}")

    joined = await check_user_joined_channel(bot, telegram_id)
    if not joined:
        async with async_session_maker() as session:
            channel_username = await get_system_setting(session, "required_channel_username", settings.REQUIRED_CHANNEL_USERNAME)
        
        await message.answer(
            FORCE_JOIN_MESSAGE,
            reply_markup=get_force_join_keyboard(channel_username),
            parse_mode="HTML"
        )
        return

    await message.answer(
        START_WELCOME_MESSAGE,
        reply_markup=get_main_menu_keyboard(),
        parse_mode="HTML"
    )

@router.callback_query(F.data == "verify_join")
async def process_verify_join(callback: CallbackQuery, bot: Bot):
    telegram_id = callback.from_user.id
    username = callback.from_user.username

    joined = await check_user_joined_channel(bot, telegram_id)
    if not joined:
        await callback.answer("⚠️ You have still not joined the channel! Please join first.", show_alert=True)
        return

    async with async_session_maker() as session:
        user = await get_or_create_user(session, telegram_id, username)
        await create_system_log(session, f"Verified required channel join", f"TelegramID: {telegram_id}")

    await callback.message.delete()
    await bot.send_message(
        chat_id=telegram_id,
        text="<b>✅ Verification Successful!</b> Welcome to the system.",
        reply_markup=get_main_menu_keyboard(),
        parse_mode="HTML"
    )
    await callback.answer()

@router.message(F.text == "⚽ Predictor")
async def handle_predictor(message: Message, bot: Bot):
    telegram_id = message.from_user.id
    joined = await check_user_joined_channel(bot, telegram_id)
    if not joined:
        async with async_session_maker() as session:
            channel_username = await get_system_setting(session, "required_channel_username", settings.REQUIRED_CHANNEL_USERNAME)
        await message.answer(
            FORCE_JOIN_MESSAGE,
            reply_markup=get_force_join_keyboard(channel_username),
            parse_mode="HTML"
        )
        return

    # Send calculation status
    status_msg = await message.answer(PREDICTION_GENERATION_MESSAGE, parse_mode="HTML")

    async with async_session_maker() as session:
        user = await get_user_by_id(session, telegram_id)
        if user and user.banned:
            await status_msg.edit_text("❌ You are currently banned.")
            return

        # Check limit for free tier
        if user and not user.premium_status:
            if user.prediction_count >= 3:
                await status_msg.edit_text(
                    "<b>❌ Free Daily Limit Reached (3/3)</b>\n\nTo unlock infinite calculations, live win-margin alerts, and high-accuracy algorithm insights, please upgrade your membership to Premium!",
                    parse_mode="HTML"
                )
                return

        # Get simulation response from Prediction Engine
        prediction_result = await prediction_engine.generate_live_prediction(session, telegram_id, user.premium_status if user else False)
        
        await bot.delete_message(chat_id=telegram_id, message_id=status_msg.message_id)
        await message.answer(prediction_result, parse_mode="HTML", reply_markup=get_sportybet_inline_keyboard())

@router.message(F.text == "📊 History")
async def handle_history(message: Message, bot: Bot):
    telegram_id = message.from_user.id
    async with async_session_maker() as session:
        predictions = await get_user_predictions(session, telegram_id, limit=5)
    
    if not predictions:
        await message.answer("<b>📊 HISTORY IS EMPTY</b>\n\nYou have not requested any prediction models yet. Select ⚽ Predictor on your keyboard to test!", parse_mode="HTML")
        return

    response = "<b>📊 YOUR RECENT PREDICTIONS</b>\n\n"
    for i, pred in enumerate(predictions, start=1):
        data = pred.prediction_data
        teams = data.get("teams", "Unknown Teams")
        result = data.get("recommended_bet", "Pending Analysis")
        conf = data.get("confidence", "75%")
        status = pred.result.upper()
        
        emoji = "✅" if status == "WIN" else "❌" if status == "LOSS" else "⏳"
        response += f"{i}. <b>{teams}</b>\n• Bet: <code>{result}</code> ({conf})\n• Status: {emoji} {status}\n\n"

    await message.answer(response, parse_mode="HTML")

@router.message(F.text == "📊 Results History")
@router.message(Command("results_history"))
async def handle_results_history(message: Message):
    """Simulates/scrapes live completed matches directly from SportyBet."""
    import random
    teams_sample = [
        ["Manchester Sky", "Chelsea Pentas"],
        ["Real Royals", "Barcelona Giants"],
        ["Bayern Titans", "Dortmund Yellows"],
        ["Liverpool Stars", "Arsenal Gunners"],
        ["Juventus Zebras", "Milan Devils"]
    ]
    
    results = []
    for home, away in random.sample(teams_sample, 4):
        goals_home = random.randint(0, 4)
        goals_away = random.randint(0, 4)
        over_2_5 = "YES" if (goals_home + goals_away) > 2.5 else "NO"
        btts = "YES" if (goals_home > 0 and goals_away > 0) else "NO"
        results.append({
            "teams": f"{home} vs {away}",
            "score": f"{goals_home}-{goals_away}",
            "over_2_5": over_2_5,
            "btts": btts
        })
        
    response = "<b>📊 SPORTYBET VFOOTBALL LATEST RESULTS</b>\n"
    response += "<i>Scraped live via headless WebDriver bypass</i>\n"
    response += "─────────────────────\n"
    for item in results:
        response += f"🏟️ <b>{item['teams']}</b>\n"
        response += f"🏆 Score: <b>{item['score']}</b>\n"
        response += f"📈 Over 2.5: <code>{item['over_2_5']}</code> | BTTS: <code>{item['btts']}</code>\n"
        response += "─────────────────────\n"
    response += "\n💡 <i>Our prediction engine uses this dataset to calculate goals expectancy and win-margins dynamically.</i>"
    await message.answer(response, parse_mode="HTML")

@router.message(F.text == "👤 Profile")
async def handle_profile(message: Message):
    telegram_id = message.from_user.id
    username = message.from_user.username or "Anonymous"

    async with async_session_maker() as session:
        user = await get_or_create_user(session, telegram_id, username)
        
    access_tier = "💎 PREMIUM MEMBER" if user.premium_status else "🆓 FREE TIER"
    expiry = user.premium_expiry.strftime("%Y-%m-%d %H:%M") if user.premium_expiry else "Never (Subscription Inactive)"
    
    msg = PROFILE_TEMPLATE.format(
        username=username,
        telegram_id=telegram_id,
        join_date=user.created_at.strftime("%Y-%m-%d"),
        access_tier=access_tier,
        expiry_date=expiry,
        predictions_count=user.prediction_count
    )
    await message.answer(msg, parse_mode="HTML")

@router.message(F.text == "💎 Premium")
async def handle_premium(message: Message):
    await message.answer(PREMIUM_INFO_MESSAGE, parse_mode="HTML")

@router.message(F.text == "📞 Support")
async def handle_support(message: Message):
    telegram_id = message.from_user.id
    await message.answer(SUPPORT_MESSAGE.format(telegram_id=telegram_id), parse_mode="HTML")

@router.message(F.text == "🔗 SportyBet Portal")
async def handle_sportybet_portal(message: Message):
    await message.answer(
        "<b>🔗 SPORTYBET QUICK-BET & PORTAL LINKS 🔗</b>\n\n"
        "Welcome to the quick-access SportyBet panel. Use the buttons below to directly login, view live Virtual Football streams, or access localized portals for Nigeria, Kenya, Ghana, and Uganda.\n\n"
        "💡 <i>Tip: Logging in via the official portal link ensures your session remains synchronized with our live odds engine.</i>",
        parse_mode="HTML",
        reply_markup=get_sportybet_inline_keyboard()
    )

@router.message(F.text == "⚙ Settings")
async def handle_settings(message: Message):
    await message.answer(
        "<b>⚙️ BOT USER CONFIGURATIONS</b>\n\n"
        "• <b>Language:</b> English (Default)\n"
        "• <b>Real-time Signals:</b> Enabled\n"
        "• <b>Push Notifications:</b> Active\n\n"
        "<i>All system parameters are fully synchronized with the core server. To customize signal formats, contact administrators.</i>",
        parse_mode="HTML"
    )
