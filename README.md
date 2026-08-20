# VVA Moderator Bot

Standalone Discord moderation + announcement bot. No FiveM, music, YouTube or Lavalink.

## Commands

/vva ban
/vva kick
/vva timeout
/vva warn
/vva clear
/vva unban
/vva announce
/vva say
/vva lock
/vva unlock
/vva slowmode
/vva userinfo
/vva serverinfo
/vva credits

## Required Render environment variables

DISCORD_TOKEN=your bot token
CLIENT_ID=your application id
GUILD_ID=your Discord server id
MOD_ROLE_ID=the role allowed to use /vva commands
LOG_CHANNEL_ID=channel where all available bot-side server events are logged

Optional:
BOT_NAME=VVA
COPYRIGHT=Developed by YOUR NAME © 2026

## Permissions

Give the bot only what it needs:
View Channels, Send Messages, Manage Messages, Moderate Members,
Kick Members, Ban Members, Manage Channels, Manage Roles as needed.

Put the bot role above members it must moderate.

## Important logging limitation

Discord bots cannot magically receive every historical/server event. This bot logs events that Discord sends to it while it is online and has the required intents/permissions. Some moderation details may require Audit Logs.
