
const {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
  REST,
  Routes,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionsBitField
} = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const commands = [
  new SlashCommandBuilder()
    .setName("ticket-setup")
    .setDescription("Setup LifeMC ticket panel")
];

client.once("ready", async () => {
  console.log(`LifeMC Online: ${client.user.tag}`);

  const rest = new REST({ version: "10" })
    .setToken(process.env.TOKEN);

  await rest.put(
    Routes.applicationGuildCommands(
      process.env.CLIENT_ID,
      process.env.GUILD_ID
    ),
    { body: commands.map(c => c.toJSON()) }
  );

  console.log("Ticket command registered!");
});

client.on("interactionCreate", async interaction => {
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === "ticket-setup") {
      if (!interaction.memberPermissions.has(
        PermissionsBitField.Flags.ManageGuild
      )) {
        return interaction.reply({
          content: "Admins only!",
          ephemeral: true
        });
      }

      const embed = new EmbedBuilder()
        .setTitle("🎫 LIFEMC SUPPORT")
        .setDescription(
          "Need help? Click Create Ticket below!\n\nOur staff will assist you."
        )
        .setColor("#D4AF37");

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("create_ticket")
          .setLabel("Create Ticket")
          .setEmoji("🎫")
          .setStyle(ButtonStyle.Primary)
      );

      return interaction.reply({
        embeds: [embed],
        components: [row]
      });
    }
  }

  if (interaction.isButton()) {
    if (interaction.customId === "create_ticket") {
      const guild = interaction.guild;
      const name = `ticket-${interaction.user.id}`;

      const existing = guild.channels.cache.find(
        c => c.name === name
      );

      if (existing) {
        return interaction.reply({
          content: `You already have a ticket: ${existing}`,
          ephemeral: true
        });
      }

      const channel = await guild.channels.create({
        name,
        type: ChannelType.GuildText,
        permissionOverwrites: [
          {
            id: guild.roles.everyone.id,
            deny: [PermissionsBitField.Flags.ViewChannel]
          },
          {
            id: interaction.user.id,
            allow: [
              PermissionsBitField.Flags.ViewChannel,
              PermissionsBitField.Flags.SendMessages,
              PermissionsBitField.Flags.ReadMessageHistory
            ]
          }
        ]
      });

      const close = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("close_ticket")
          .setLabel("Close Ticket")
          .setStyle(ButtonStyle.Danger)
      );

      await channel.send({
        content: `Welcome ${interaction.user}! LifeMC staff will help you.`,
        components: [close]
      });

      return interaction.reply({
        content: `Your ticket: ${channel}`,
        ephemeral: true
      });
    }

    if (interaction.customId === "close_ticket") {
      if (!interaction.memberPermissions.has(
        PermissionsBitField.Flags.ManageChannels
      )) {
        return interaction.reply({
          content: "Staff only!",
          ephemeral: true
        });
      }

      await interaction.reply("Closing ticket...");
      await interaction.channel.delete();
    }
  }
});

client.login(process.env.TOKEN);
    
