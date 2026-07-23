from aiogram.types import ReplyKeyboardMarkup, KeyboardButton, InlineKeyboardMarkup, InlineKeyboardButton

def get_main_menu_keyboard() -> ReplyKeyboardMarkup:
    """Returns the main, permanent keyboard menu for users."""
    keyboard = [
        [KeyboardButton(text="⚽ Predictor"), KeyboardButton(text="📊 History")],
        [KeyboardButton(text="📊 Results History"), KeyboardButton(text="💎 Premium")],
        [KeyboardButton(text="👤 Profile"), KeyboardButton(text="⚙ Settings")],
        [KeyboardButton(text="🔗 SportyBet Portal"), KeyboardButton(text="📞 Support")]
    ]
    return ReplyKeyboardMarkup(
        keyboard=keyboard,
        resize_keyboard=True,
        persistent=True,
        input_field_placeholder="Choose an option..."
    )

def get_sportybet_inline_keyboard() -> InlineKeyboardMarkup:
    """Returns inline buttons for quick SportyBet navigation, login, and Virtuals."""
    keyboard = [
        [
            InlineKeyboardButton(text="🔑 SportyBet Login", url="https://www.sportybet.com/ng/m/my_profile/login"),
            InlineKeyboardButton(text="⚽ SportyBet Virtuals", url="https://www.sportybet.com/ng/sport/football/virtuals")
        ],
        [
            InlineKeyboardButton(text="🇳🇬 SportyBet Nigeria", url="https://www.sportybet.com/ng/"),
            InlineKeyboardButton(text="🇰🇪 SportyBet Kenya", url="https://www.sportybet.com/ke/")
        ],
        [
            InlineKeyboardButton(text="🇬🇭 SportyBet Ghana", url="https://www.sportybet.com/gh/"),
            InlineKeyboardButton(text="🇺🇬 SportyBet Uganda", url="https://www.sportybet.com/ug/")
        ]
    ]
    return InlineKeyboardMarkup(inline_keyboard=keyboard)

def get_force_join_keyboard(channel_username: str) -> InlineKeyboardMarkup:
    """Returns the inline keyboard forcing user to join the required channel."""
    # Clean username if prefix is missing
    clean_username = channel_username.replace("@", "")
    url = f"https://t.me/{clean_username}"
    
    keyboard = [
        [InlineKeyboardButton(text="📢 Join Official Channel", url=url)],
        [InlineKeyboardButton(text="✅ Verify & Continue", callback_data="verify_join")]
    ]
    return InlineKeyboardMarkup(inline_keyboard=keyboard)

def get_admin_main_keyboard() -> InlineKeyboardMarkup:
    """Returns the main interactive panel for admins."""
    keyboard = [
        [
            InlineKeyboardButton(text="👥 Users", callback_data="admin_users"),
            InlineKeyboardButton(text="📊 Stats", callback_data="admin_stats")
        ],
        [
            InlineKeyboardButton(text="💎 Subscriptions", callback_data="admin_premium"),
            InlineKeyboardButton(text="📢 Broadcast", callback_data="admin_broadcast")
        ],
        [
            InlineKeyboardButton(text="📡 Force Join Config", callback_data="admin_forcejoin"),
            InlineKeyboardButton(text="💾 Backup", callback_data="admin_backup")
        ],
        [
            InlineKeyboardButton(text="📜 Logs", callback_data="admin_logs"),
            InlineKeyboardButton(text="❌ Close Panel", callback_data="admin_close")
        ]
    ]
    return InlineKeyboardMarkup(inline_keyboard=keyboard)
