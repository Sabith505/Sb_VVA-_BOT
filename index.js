require("dotenv").config();

const http = require("http");
const {
  Client, GatewayIntentBits, Partials, PermissionsBitField,
  SlashCommandBuilder, EmbedBuilder, AuditLogEvent, ActivityType
} = require("discord.js");

const PORT = process.env.PORT || 10000;
const BOT_NAME = process.env.BOT_NAME || "VVA";
const COPYRIGHT = process.env.COPYRIGHT || "Developed by YOUR NAME © 2026";
const MOD_ROLE_ID = process.env.MOD_ROLE_ID;
const LOG_CHANNEL_ID = process.env.LOG_CHANNEL_ID;

http.createServer((req,res)=>{
  res.writeHead(200,{"Content-Type":"text/plain"});
  res.end("VVA is online.");
}).listen(PORT,"0.0.0.0",()=>console.log(`HTTP server listening on ${PORT}`));

const client = new Client({
  intents:[
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildPresences
  ],
  partials:[Partials.Message, Partials.Channel, Partials.GuildMember, Partials.User]
});

const commands = [
  new SlashCommandBuilder().setName("vva").setDescription("VVA moderation and server tools")
    .addSubcommand(s=>s.setName("ban").setDescription("Ban a member")
      .addUserOption(o=>o.setName("user").setDescription("Member").setRequired(true))
      .addStringOption(o=>o.setName("reason").setDescription("Reason")))
    .addSubcommand(s=>s.setName("kick").setDescription("Kick a member")
      .addUserOption(o=>o.setName("user").setDescription("Member").setRequired(true))
      .addStringOption(o=>o.setName("reason").setDescription("Reason")))
    .addSubcommand(s=>s.setName("timeout").setDescription("Timeout a member")
      .addUserOption(o=>o.setName("user").setDescription("Member").setRequired(true))
      .addIntegerOption(o=>o.setName("minutes").setDescription("Minutes").setRequired(true).setMinValue(1).setMaxValue(40320))
      .addStringOption(o=>o.setName("reason").setDescription("Reason")))
    .addSubcommand(s=>s.setName("warn").setDescription("Warn a member")
      .addUserOption(o=>o.setName("user").setDescription("Member").setRequired(true))
      .addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true)))
    .addSubcommand(s=>s.setName("clear").setDescription("Delete recent messages")
      .addIntegerOption(o=>o.setName("amount").setDescription("1-100").setRequired(true).setMinValue(1).setMaxValue(100)))
    .addSubcommand(s=>s.setName("unban").setDescription("Unban by user ID")
      .addStringOption(o=>o.setName("userid").setDescription("User ID").setRequired(true)))
    .addSubcommand(s=>s.setName("announce").setDescription("Send an announcement")
      .addStringOption(o=>o.setName("message").setDescription("Announcement").setRequired(true))
      .addChannelOption(o=>o.setName("channel").setDescription("Target channel")))
    .addSubcommand(s=>s.setName("say").setDescription("Send a message as VVA")
      .addStringOption(o=>o.setName("message").setDescription("Message").setRequired(true))
      .addChannelOption(o=>o.setName("channel").setDescription("Target channel")))
    .addSubcommand(s=>s.setName("lock").setDescription("Lock current channel"))
    .addSubcommand(s=>s.setName("unlock").setDescription("Unlock current channel"))
    .addSubcommand(s=>s.setName("slowmode").setDescription("Set slowmode")
      .addIntegerOption(o=>o.setName("seconds").setDescription("0-21600").setRequired(true).setMinValue(0).setMaxValue(21600)))
    .addSubcommand(s=>s.setName("userinfo").setDescription("Show user information")
      .addUserOption(o=>o.setName("user").setDescription("User")))
    .addSubcommand(s=>s.setName("serverinfo").setDescription("Show server information"))
    .addSubcommand(s=>s.setName("credits").setDescription("Show bot credits"))
].map(c=>c.toJSON());

function footer(embed){
  return embed.setFooter({text:`${BOT_NAME} • ${COPYRIGHT}`});
}
function canUse(i){
  if(!MOD_ROLE_ID) return false;
  return i.member?.roles?.cache?.has(MOD_ROLE_ID) || i.memberPermissions?.has(PermissionsBitField.Flags.Administrator);
}
async function log(guild, title, description, color=0x5865F2){
  if(!LOG_CHANNEL_ID) return;
  const ch = guild.channels.cache.get(LOG_CHANNEL_ID);
  if(!ch || !ch.isTextBased()) return;
  const e=footer(new EmbedBuilder().setTitle(title).setDescription(description).setColor(color).setTimestamp());
  await ch.send({embeds:[e]}).catch(()=>{});
}

client.once("ready", async()=>{
  console.log(`Logged in as ${client.user.tag}`);
  client.user.setPresence({status:"idle",activities:[{name:"VVA Moderation",type:ActivityType.Watching}]});
  if(process.env.GUILD_ID){
    const g=client.guilds.cache.get(process.env.GUILD_ID);
    if(g) await g.commands.set(commands);
    else await client.application.commands.set(commands,process.env.GUILD_ID);
  } else await client.application.commands.set(commands);
  console.log("VVA commands registered.");
});

client.on("interactionCreate", async i=>{
  if(!i.isChatInputCommand() || i.commandName!=="vva") return;
  if(!canUse(i)) return i.reply({content:"❌ You do not have permission to use VVA commands.",ephemeral:true});
  const sub=i.options.getSubcommand();
  try{
    if(sub==="credits"){
      const e=footer(new EmbedBuilder().setTitle("🤖 VVA").setDescription(`**${BOT_NAME}**\nModeration & server management bot.\n\n© ${new Date().getFullYear()} — ${COPYRIGHT.replace(/^.*©\s*\d+\s*[-—]?\s*/,"")}`).setColor(0x5865F2));
      return i.reply({embeds:[e]});
    }
    if(sub==="announce"||sub==="say"){
      const msg=i.options.getString("message",true);
      const ch=i.options.getChannel("channel") || i.channel;
      if(!ch.isTextBased()) return i.reply({content:"❌ Invalid channel.",ephemeral:true});
      if(sub==="announce"){
        const e=footer(new EmbedBuilder().setTitle("📢 ANNOUNCEMENT").setDescription(msg).setColor(0xF1C40F).setTimestamp());
        await ch.send({embeds:[e]});
      } else await ch.send(msg);
      await log(i.guild,`📤 ${sub.toUpperCase()}`,`**By:** ${i.user}\n**Channel:** ${ch}\n**Message:** ${msg}`);
      return i.reply({content:"✅ Sent.",ephemeral:true});
    }
    if(sub==="ban"||sub==="kick"||sub==="timeout"||sub==="warn"){
      const user=i.options.getUser("user",true), member=await i.guild.members.fetch(user.id).catch(()=>null);
      const reason=i.options.getString("reason")||"No reason provided.";
      if(!member) return i.reply({content:"❌ Member not found.",ephemeral:true});
      if(!member.manageable) return i.reply({content:"❌ I cannot manage this member. Check my role hierarchy and permissions.",ephemeral:true});
      if(sub==="ban") await member.ban({reason});
      if(sub==="kick") await member.kick(reason);
      if(sub==="timeout") await member.timeout(i.options.getInteger("minutes",true)*60000,reason);
      if(sub==="warn") { /* warning is logged; persistent storage can be added later */ }
      await log(i.guild,`🛡️ ${sub.toUpperCase()}`,`**User:** ${user.tag} (${user.id})\n**Moderator:** ${i.user.tag}\n**Reason:** ${reason}`,0xED4245);
      return i.reply({content:`✅ ${sub} action completed for **${user.tag}**.`,ephemeral:true});
    }
    if(sub==="clear"){
      const n=i.options.getInteger("amount",true);
      const deleted=await i.channel.bulkDelete(n,true);
      await log(i.guild,"🧹 CLEAR",`**Moderator:** ${i.user.tag}\n**Channel:** ${i.channel}\n**Deleted:** ${deleted.size}`);
      return i.reply({content:`✅ Deleted ${deleted.size} messages.`,ephemeral:true});
    }
    if(sub==="unban"){
      const id=i.options.getString("userid",true);
      await i.guild.members.unban(id);
      await log(i.guild,"🔓 UNBAN",`**Moderator:** ${i.user.tag}\n**User ID:** ${id}`,0x57F287);
      return i.reply({content:"✅ User unbanned.",ephemeral:true});
    }
    if(sub==="lock"||sub==="unlock"){
      const everyone=i.guild.roles.everyone;
      await i.channel.permissionOverwrites.edit(everyone,{SendMessages:sub==="unlock"?null:false});
      await log(i.guild,sub==="lock"?"🔒 LOCK":"🔓 UNLOCK",`**Moderator:** ${i.user.tag}\n**Channel:** ${i.channel}`);
      return i.reply({content:`✅ Channel ${sub}ed.`,ephemeral:true});
    }
    if(sub==="slowmode"){
      const s=i.options.getInteger("seconds",true);
      await i.channel.setRateLimitPerUser(s);
      await log(i.guild,"🐌 SLOWMODE",`**Moderator:** ${i.user.tag}\n**Channel:** ${i.channel}\n**Seconds:** ${s}`);
      return i.reply({content:`✅ Slowmode set to ${s}s.`,ephemeral:true});
    }
    if(sub==="userinfo"){
      const u=i.options.getUser("user")||i.user;
      const e=footer(new EmbedBuilder().setTitle(`👤 ${u.tag}`).setThumbnail(u.displayAvatarURL()).addFields(
        {name:"User ID",value:u.id,inline:true},{name:"Created",value:`<t:${Math.floor(u.createdTimestamp/1000)}:F>`,inline:false}
      ).setColor(0x5865F2));
      return i.reply({embeds:[e]});
    }
    if(sub==="serverinfo"){
      const g=i.guild;
      const e=footer(new EmbedBuilder().setTitle(`🏠 ${g.name}`).setThumbnail(g.iconURL()).addFields(
        {name:"Members",value:String(g.memberCount),inline:true},
        {name:"Channels",value:String(g.channels.cache.size),inline:true},
        {name:"Roles",value:String(g.roles.cache.size),inline:true}
      ).setColor(0x5865F2));
      return i.reply({embeds:[e]});
    }
  }catch(e){
    console.error(e);
    if(!i.replied) await i.reply({content:`❌ ${e.message||"Something went wrong."}`,ephemeral:true});
  }
});

// Server-wide event logging
client.on("guildMemberAdd",(m)=>log(m.guild,"📥 MEMBER JOIN",`${m.user.tag} (${m.id}) joined.`));
client.on("guildMemberRemove",(m)=>log(m.guild,"📤 MEMBER LEAVE",`${m.user.tag} (${m.id}) left.`));
client.on("guildMemberUpdate",(oldM,newM)=>{
  const changes=[];
  if(oldM.nickname!==newM.nickname) changes.push(`Nickname: ${oldM.nickname||"none"} → ${newM.nickname||"none"}`);
  if(changes.length) log(newM.guild,"✏️ MEMBER UPDATE",`**User:** ${newM.user.tag}\n${changes.join("\n")}`);
});
client.on("messageDelete",(m)=>{
  if(m.guild && !m.author?.bot) log(m.guild,"🗑️ MESSAGE DELETED",`**Channel:** ${m.channel}\n**Author:** ${m.author?.tag||"Unknown"}\n**Content:** ${m.content||"[no cached content]"}`);
});
client.on("messageUpdate",(oldM,newM)=>{
  if(newM.guild && !newM.author?.bot && oldM.content!==newM.content)
    log(newM.guild,"✏️ MESSAGE EDITED",`**Channel:** ${newM.channel}\n**Author:** ${newM.author?.tag||"Unknown"}\n**Before:** ${oldM.content||"[empty]"}\n**After:** ${newM.content||"[empty]"}`);
});
client.on("channelCreate",c=>log(c.guild,"📁 CHANNEL CREATED",`**Channel:** ${c}\n**Name:** ${c.name}`));
client.on("channelDelete",c=>log(c.guild,"🗑️ CHANNEL DELETED",`**Name:** ${c.name}`));
client.on("channelUpdate",(o,n)=>log(n.guild,"✏️ CHANNEL UPDATED",`**Channel:** ${n.name}`));
client.on("roleCreate",r=>log(r.guild,"🟢 ROLE CREATED",`**Role:** ${r.name}`));
client.on("roleDelete",r=>log(r.guild,"🔴 ROLE DELETED",`**Role:** ${r.name}`));
client.on("roleUpdate",(o,n)=>log(n.guild,"✏️ ROLE UPDATED",`**Role:** ${n.name}`));
client.on("voiceStateUpdate",(oldS,newS)=>{
  if(oldS.channelId!==newS.channelId){
    log(newS.guild,"🎙️ VOICE UPDATE",`**User:** ${newS.member?.user?.tag||newS.id}\n**From:** ${oldS.channel?.name||"None"}\n**To:** ${newS.channel?.name||"None"}`);
  }
});
client.on("guildBanAdd",(ban)=>log(ban.guild,"🔨 MEMBER BANNED",`**User:** ${ban.user.tag} (${ban.user.id})`));
client.on("guildBanRemove",(ban)=>log(ban.guild,"🔓 MEMBER UNBANNED",`**User:** ${ban.user.tag} (${ban.user.id})`));

client.login(process.env.DISCORD_TOKEN);
