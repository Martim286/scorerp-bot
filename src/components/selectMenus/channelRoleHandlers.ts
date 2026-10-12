import {
  StringSelectMenuInteraction,
  RoleSelectMenuInteraction,
  ChannelSelectMenuInteraction,
  ActionRowBuilder,
  RoleSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import { ConfigService } from "../../database/configService";
import { createScoreEmbed, SCORE_COLORS, SCORE_EMOJIS } from "../../utils/theme";

const backButton = new ButtonBuilder()
  .setCustomId("btn_painel_back")
  .setLabel("Voltar ao Menu Principal")
  .setStyle(ButtonStyle.Secondary)
  .setEmoji("⬅️");

const backRow = new ActionRowBuilder<ButtonBuilder>().addComponents(backButton);

/**
 * Quando a Direção escolhe qual cargo quer alterar (ex: fundacaoRoleId, staffRoleId)
 */
export async function handleRoleTargetSelect(interaction: StringSelectMenuInteraction) {
  const roleKey = interaction.values[0];

  const roleLabels: Record<string, string> = {
    fundacaoRoleId: "👑 Fundação",
    direcaoRoleId: "🛡️ Direção",
    staffRoleId: "👔 Staff",
    cidadaoRoleId: "🏙️ Cidadão (Verificado)",
    streamerRoleId: "🟣 Streamer Oficial",
    parceiroRoleId: "🤝 Parceiro Oficial",
  };

  const label = roleLabels[roleKey] || "Cargo";

  const embed = createScoreEmbed(
    `SELECIONAR CARGO • ${label.toUpperCase()}`,
    `Escolhe abaixo qual o cargo do servidor que assumirá a função de **${label}**:`,
    SCORE_COLORS.PRIMARY
  );

  const rolePicker = new RoleSelectMenuBuilder()
    .setCustomId(`save_role_${roleKey}`)
    .setPlaceholder(`Seleciona o cargo para ${label}...`);

  const row = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(rolePicker);
  await interaction.update({ embeds: [embed], components: [row, backRow] });
}

/**
 * Quando a Direção seleciona o cargo final no seletor nativo do Discord
 */
export async function handleRoleSave(interaction: RoleSelectMenuInteraction) {
  const roleKey = interaction.customId.replace("save_role_", "");
  const selectedRole = interaction.roles.first();

  if (!selectedRole) {
    return interaction.reply({
      content: `${SCORE_EMOJIS.CROSS} Nenhum cargo selecionado.`,
      ephemeral: true,
    });
  }

  await ConfigService.updateConfig(interaction.guildId!, {
    [roleKey]: selectedRole.id,
  });

  const embed = createScoreEmbed(
    `${SCORE_EMOJIS.VERIFY} CARGO CONFIGURADO COM SUCESSO`,
    `O cargo <@&${selectedRole.id}> foi associado com sucesso à função selecionada.`,
    SCORE_COLORS.SUCCESS
  );

  await interaction.update({ embeds: [embed], components: [backRow] });
}

/**
 * Quando a Direção escolhe qual tipo de log quer alterar
 */
export async function handleLogTargetSelect(interaction: StringSelectMenuInteraction) {
  const logKey = interaction.values[0];

  const logLabels: Record<string, string> = {
    modLogsChannelId: "Logs de Moderação & Punições",
    ticketLogsChannelId: "Logs de Tickets & Transcrições",
    msgLogsChannelId: "Logs de Mensagens",
    voiceLogsChannelId: "Logs de Canais de Voz",
    memberLogsChannelId: "Logs de Membros",
  };

  const label = logLabels[logKey] || "Logs";

  const embed = createScoreEmbed(
    `DEFINIR CANAL • ${label.toUpperCase()}`,
    `Seleciona abaixo o canal onde serão enviados os registos de **${label}**:`,
    SCORE_COLORS.PRIMARY
  );

  const channelPicker = new ChannelSelectMenuBuilder()
    .setCustomId(`save_channel_${logKey}`)
    .setPlaceholder(`Seleciona o canal para ${label}...`)
    .setChannelTypes(ChannelType.GuildText);

  const row = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(channelPicker);
  await interaction.update({ embeds: [embed], components: [row, backRow] });
}

/**
 * Quando a Direção escolhe e salva qualquer canal (seja log, boas-vindas, tickets, etc.)
 */
export async function handleChannelSave(interaction: ChannelSelectMenuInteraction) {
  let channelKey = interaction.customId;

  if (channelKey.startsWith("save_channel_")) {
    channelKey = channelKey.replace("save_channel_", "");
  } else if (channelKey.startsWith("set_")) {
    // Converte 'set_ticket_category' para 'ticketCategoryId', etc.
    const mapping: Record<string, string> = {
      set_ticket_category: "ticketCategoryId",
      set_ticket_transcript_channel: "ticketTranscriptChannelId",
      set_welcome_channel: "welcomeChannelId",
      set_verify_channel: "verifyChannelId",
      set_duty_channel: "dutyChannelId",
      set_duty_logs_channel: "dutyLogsChannelId",
      set_staff_app_channel: "staffAppChannelId",
      set_suggestions_channel: "suggestionsChannelId",
      set_bugs_channel: "bugsChannelId",
    };
    channelKey = mapping[channelKey] || channelKey;
  }

  const selectedChannel = interaction.channels.first();

  if (!selectedChannel) {
    return interaction.reply({
      content: `${SCORE_EMOJIS.CROSS} Nenhum canal selecionado.`,
      ephemeral: true,
    });
  }

  await ConfigService.updateConfig(interaction.guildId!, {
    [channelKey]: selectedChannel.id,
  });

  const embed = createScoreEmbed(
    `${SCORE_EMOJIS.VERIFY} CANAL CONFIGURADO COM SUCESSO`,
    `O canal <#${selectedChannel.id}> foi guardado e está pronto a ser utilizado.`,
    SCORE_COLORS.SUCCESS
  );

  await interaction.update({ embeds: [embed], components: [backRow] });
}