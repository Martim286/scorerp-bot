import {
  ModalSubmitInteraction,
  StringSelectMenuInteraction,
  ButtonInteraction,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  TextChannel,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import prisma from "../../database/prisma";
import { ConfigService } from "../../database/configService";
import { createScoreEmbed, SCORE_COLORS, SCORE_EMOJIS } from "../../utils/theme";
import { PresenceService } from "../../services/presenceService";

/**
 * Abre o Modal para a Direção personalizar o título e descrição de um painel público
 */
export async function showEditTextModal(interaction: StringSelectMenuInteraction) {
  const target = interaction.values[0];
  const panelKey = target.replace("edit_text_", "");
  const guildId = interaction.guildId!;
  const config = (await ConfigService.getConfig(guildId, interaction.guild ?? undefined)) as any;

  const panelNames: Record<
    string,
    { name: string; titleField: string; descField: string; defaultTitle: string }
  > = {
    verify: {
      name: "Verificação",
      titleField: "verifyEmbedTitle",
      descField: "verifyEmbedDesc",
      defaultTitle: "🛡️ BEM-VINDO AO SCORE RP • VERIFICAÇÃO OFICIAL",
    },
    ticket: {
      name: "Tickets",
      titleField: "ticketEmbedTitle",
      descField: "ticketEmbedDesc",
      defaultTitle: "🎫 CENTRAL DE ATENDIMENTO • SCORE RP",
    },
    duty: {
      name: "Ponto de Staff",
      titleField: "dutyEmbedTitle",
      descField: "dutyEmbedDesc",
      defaultTitle: "⏱️ PAINEL DE PONTO • EQUIPA SCORE RP",
    },
    apps: {
      name: "Candidaturas",
      titleField: "appsEmbedTitle",
      descField: "appsEmbedDesc",
      defaultTitle: "📝 RECRUTAMENTO DE STAFF • SCORE RP",
    },
    suggestions: {
      name: "Sugestões",
      titleField: "sugEmbedTitle",
      descField: "sugEmbedDesc",
      defaultTitle: "💡 CENTRAL DE SUGESTÕES • SCORE RP",
    },
    bugs: {
      name: "Bug Tracker",
      titleField: "bugsEmbedTitle",
      descField: "bugsEmbedDesc",
      defaultTitle: "🛠️ REPORTAR BUGS • SCORE RP",
    },
  };

  const meta = panelNames[panelKey] || {
    name: "Painel",
    titleField: `${panelKey}EmbedTitle`,
    descField: `${panelKey}EmbedDesc`,
    defaultTitle: "Score RP",
  };

  const currentTitle = config[meta.titleField] || meta.defaultTitle;
  const currentDesc = config[meta.descField] || "";

  const modal = new ModalBuilder()
    .setCustomId(`modal_edit_text_${panelKey}`)
    .setTitle(`Editar Texto: ${meta.name}`);

  const titleInput = new TextInputBuilder()
    .setCustomId("custom_title")
    .setLabel("Título da Embed")
    .setValue(currentTitle.slice(0, 100))
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(100);

  const descInput = new TextInputBuilder()
    .setCustomId("custom_desc")
    .setLabel("Descrição da Embed")
    .setValue(currentDesc.slice(0, 2000))
    .setPlaceholder("Deixa em branco para usar o texto padrão oficial da cidade.")
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(false)
    .setMaxLength(2000);

  modal.addComponents(
    new ActionRowBuilder<TextInputBuilder>().addComponents(titleInput),
    new ActionRowBuilder<TextInputBuilder>().addComponents(descInput)
  );

  return await interaction.showModal(modal);
}

/**
 * Abre o Modal para a Direção personalizar a mensagem de Boas-Vindas
 */
export async function showEditWelcomeModal(interaction: ButtonInteraction) {
  const guildId = interaction.guildId!;
  const config = (await ConfigService.getConfig(guildId, interaction.guild ?? undefined)) as any;

  const modal = new ModalBuilder()
    .setCustomId("modal_edit_welcome_msg")
    .setTitle("Configurar Mensagem de Entrada");

  const titleInput = new TextInputBuilder()
    .setCustomId("welcome_title")
    .setLabel("Título da Embed de Boas-Vindas")
    .setValue((config.welcomeTitle || "👋 BEM-VINDO AO SCORE RP!").slice(0, 100))
    .setStyle(TextInputStyle.Short)
    .setRequired(true);

  const descInput = new TextInputBuilder()
    .setCustomId("welcome_desc")
    .setLabel("Descrição ({user}, {count}, {server})")
    .setValue(
      (
        config.welcomeMessage ||
        "Olá {user}, bem-vindo à nossa cidade!\n\n• Vai até ao canal de regras para te verificares.\n\n> 👥 Agora somos **{count}** cidadãos registados!"
      ).slice(0, 2000)
    )
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true);

  modal.addComponents(
    new ActionRowBuilder<TextInputBuilder>().addComponents(titleInput),
    new ActionRowBuilder<TextInputBuilder>().addComponents(descInput)
  );

  return await interaction.showModal(modal);
}

/**
 * Abre o Modal para a Direção personalizar a mensagem de Saída/Despedida
 */
export async function showEditLeaveModal(interaction: ButtonInteraction) {
  const guildId = interaction.guildId!;
  const config = (await ConfigService.getConfig(guildId, interaction.guild ?? undefined)) as any;

  const modal = new ModalBuilder()
    .setCustomId("modal_edit_leave_msg")
    .setTitle("Configurar Mensagem de Saída");

  const titleInput = new TextInputBuilder()
    .setCustomId("leave_title")
    .setLabel("Título da Embed de Saída")
    .setValue((config.leaveTitle || "🚪 SAÍDA DE MEMBRO").slice(0, 100))
    .setStyle(TextInputStyle.Short)
    .setRequired(true);

  const descInput = new TextInputBuilder()
    .setCustomId("leave_desc")
    .setLabel("Descrição ({user}, {count}, {server})")
    .setValue(
      (
        config.leaveMessage ||
        "O utilizador **{user}** (<@{userId}>) abandonou o Discord do Score RP.\n> 👥 Membros restantes na cidade: **{count}**"
      ).slice(0, 2000)
    )
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true);

  modal.addComponents(
    new ActionRowBuilder<TextInputBuilder>().addComponents(titleInput),
    new ActionRowBuilder<TextInputBuilder>().addComponents(descInput)
  );

  return await interaction.showModal(modal);
}

/**
 * Abre o Modal para adicionar uma nova frase à Presença Dinâmica
 */
export async function showAddPresenceModal(interaction: ButtonInteraction) {
  const modal = new ModalBuilder()
    .setCustomId("modal_add_presence_text")
    .setTitle("Nova Frase para o Bot");

  const textInput = new TextInputBuilder()
    .setCustomId("presence_text")
    .setLabel("Frase ({members}, {server})")
    .setPlaceholder("Ex: Score RP • {members} Cidadãos")
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(100);

  modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(textInput));

  return await interaction.showModal(modal);
}

export async function handleModalSubmit(interaction: ModalSubmitInteraction) {
  const customId = interaction.customId;
  const user = interaction.user;
  const guild = interaction.guild!;
  const guildId = guild.id;
  const config = (await ConfigService.getConfig(guildId, guild)) as any;

  // ------------------------------------------------------------------
  // 1. GRAVAR MENSAGEM DE BOAS-VINDAS
  // ------------------------------------------------------------------
  if (customId === "modal_edit_welcome_msg") {
    const title = interaction.fields.getTextInputValue("welcome_title");
    const desc = interaction.fields.getTextInputValue("welcome_desc");

    await ConfigService.updateConfig(guildId, {
      welcomeTitle: title,
      welcomeMessage: desc,
    });

    return interaction.reply({
      content: `${SCORE_EMOJIS.VERIFY} Mensagem de Boas-Vindas atualizada com sucesso!`,
      ephemeral: true,
    });
  }

  // ------------------------------------------------------------------
  // 2. GRAVAR MENSAGEM DE SAÍDA
  // ------------------------------------------------------------------
  if (customId === "modal_edit_leave_msg") {
    const title = interaction.fields.getTextInputValue("leave_title");
    const desc = interaction.fields.getTextInputValue("leave_desc");

    await ConfigService.updateConfig(guildId, {
      leaveTitle: title,
      leaveMessage: desc,
    });

    return interaction.reply({
      content: `${SCORE_EMOJIS.VERIFY} Mensagem de Saída/Despedida atualizada com sucesso!`,
      ephemeral: true,
    });
  }

  // ------------------------------------------------------------------
  // 3. ADICIONAR FRASE À PRESENÇA DINÂMICA
  // ------------------------------------------------------------------
  if (customId === "modal_add_presence_text") {
    const newText = interaction.fields.getTextInputValue("presence_text");
    const currentTexts = Array.isArray(config.presenceTexts) ? config.presenceTexts : [];

    const updatedTexts = [...currentTexts, newText];
    await ConfigService.updateConfig(guildId, {
      presenceTexts: updatedTexts,
    });

    // Atualiza a presença do bot de imediato
    await PresenceService.updatePresenceNow(interaction.client);

    return interaction.reply({
      content: `${SCORE_EMOJIS.VERIFY} Nova frase adicionada à rotação de presença: \`${newText}\`!`,
      ephemeral: true,
    });
  }

  // ------------------------------------------------------------------
  // 4. GRAVAR TEXTO PERSONALIZADO DE PAINEL PÚBLICO
  // ------------------------------------------------------------------
  if (customId.startsWith("modal_edit_text_")) {
    const panelKey = customId.replace("modal_edit_text_", "");
    const title = interaction.fields.getTextInputValue("custom_title");
    const desc = interaction.fields.getTextInputValue("custom_desc");

    const mapping: Record<string, { titleField: string; descField: string }> = {
      verify: { titleField: "verifyEmbedTitle", descField: "verifyEmbedDesc" },
      ticket: { titleField: "ticketEmbedTitle", descField: "ticketEmbedDesc" },
      duty: { titleField: "dutyEmbedTitle", descField: "dutyEmbedDesc" },
      apps: { titleField: "appsEmbedTitle", descField: "appsEmbedDesc" },
      suggestions: { titleField: "sugEmbedTitle", descField: "sugEmbedDesc" },
      bugs: { titleField: "bugsEmbedTitle", descField: "bugsEmbedDesc" },
    };

    const target = mapping[panelKey];
    if (target) {
      await ConfigService.updateConfig(guildId, {
        [target.titleField]: title,
        [target.descField]: desc.trim() === "" ? null : desc,
      });

      return interaction.reply({
        content:
          `${SCORE_EMOJIS.VERIFY} **Texto atualizado com sucesso!**\n` +
          `O novo título e descrição para o painel de **${panelKey.toUpperCase()}** foram gravados no banco de dados.`,
        ephemeral: true,
      });
    }
  }

  // ------------------------------------------------------------------
  // 5. FECHO DE TICKET COM MOTIVO
  // ------------------------------------------------------------------
  if (customId.startsWith("modal_close_ticket_")) {
    const ticketId = parseInt(customId.replace("modal_close_ticket_", ""), 10);
    const reason = interaction.fields.getTextInputValue("close_reason");

    await interaction.deferReply();

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      return interaction.editReply({ content: "Ticket não encontrado." });
    }

    const now = new Date();
    await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: "CLOSED",
        closedById: user.id,
        closedAt: now,
        closeReason: reason,
      },
    });

    if (config.ticketTranscriptChannelId) {
      const transcriptChannel = (await guild.channels.fetch(
        config.ticketTranscriptChannelId
      )) as TextChannel;

      if (transcriptChannel) {
        const transcriptEmbed = createScoreEmbed(
          `📄 TICKET FECHADO • #${ticket.id}`,
          `> 👤 **Autor:** <@${ticket.userId}> (${ticket.userId})\n` +
            `> 🔒 **Fechado Por:** <@${user.id}>\n` +
            `> 📂 **Categoria:** \`${ticket.category}\`\n` +
            `> 📝 **Motivo:** ${reason}\n` +
            `> ⏱️ **Abertura:** <t:${Math.floor(ticket.createdAt.getTime() / 1000)}:R>\n` +
            `> ⏰ **Fecho:** <t:${Math.floor(now.getTime() / 1000)}:R>`,
          SCORE_COLORS.DANGER
        );

        await transcriptChannel.send({ embeds: [transcriptEmbed] });
      }
    }

    try {
      const targetUser = await guild.client.users.fetch(ticket.userId);
      if (targetUser) {
        const dmEmbed = createScoreEmbed(
          `🎫 O TEU TICKET FOI FECHADO • SCORE RP`,
          `O teu ticket de suporte no **Score RP** foi finalizado.\n\n` +
            `> 🔒 **Fechado por:** <@${user.id}>\n` +
            `> 📝 **Motivo:** ${reason}\n\n` +
            `Agradecemos o teu contacto e colaboração!`,
          SCORE_COLORS.PRIMARY
        );
        await targetUser.send({ embeds: [dmEmbed] });
      }
    } catch (_) {}

    await interaction.editReply({
      content: `${SCORE_EMOJIS.LOCK} Este canal será apagado em 5 segundos...`,
    });

    setTimeout(async () => {
      try {
        await interaction.channel?.delete();
      } catch (_) {}
    }, 5000);

    return;
  }

  // ------------------------------------------------------------------
  // 6. CANDIDATURA DE STAFF SUBMETIDA
  // ------------------------------------------------------------------
  if (customId === "modal_apply_staff") {
    const name = interaction.fields.getTextInputValue("app_name");
    const time = interaction.fields.getTextInputValue("app_time");
    const motivation = interaction.fields.getTextInputValue("app_motivation");
    const mic = interaction.fields.getTextInputValue("app_mic");

    await interaction.deferReply({ ephemeral: true });

    const newApp = await prisma.staffApplication.create({
      data: {
        guildId,
        userId: user.id,
        nameRp: name,
        age: 18,
        timeInCity: time,
        motivation,
        micQuality: mic,
        status: "PENDING",
      },
    });

    if (config.staffAppChannelId) {
      const appChannel = (await guild.channels.fetch(config.staffAppChannelId)) as TextChannel;
      if (appChannel) {
        const appEmbed = createScoreEmbed(
          `📥 NOVA CANDIDATURA DE STAFF • #${newApp.id}`,
          `Um membro submeteu a sua candidatura para integrar a equipa de Staff:\n\n` +
            `> 👤 **Candidato:** <@${user.id}> (${user.id})\n` +
            `> 📝 **Nome RP / Idade:** ${name}\n` +
            `> ⏳ **Experiência / Horas FiveM:** ${time}\n` +
            `> 🎙️ **Microfone / Horários:** ${mic}\n\n` +
            `**Motivação:**\n\`\`\`${motivation}\`\`\``,
          SCORE_COLORS.PRIMARY
        );

        const reviewRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`app_approve_${newApp.id}`)
            .setLabel("Aprovar Candidatura")
            .setStyle(ButtonStyle.Success)
            .setEmoji("✅"),
          new ButtonBuilder()
            .setCustomId(`app_reject_${newApp.id}`)
            .setLabel("Recusar Candidatura")
            .setStyle(ButtonStyle.Danger)
            .setEmoji("❌")
        );

        await appChannel.send({ embeds: [appEmbed], components: [reviewRow] });
      }
    }

    return await interaction.editReply({
      content: `${SCORE_EMOJIS.VERIFY} A tua candidatura foi enviada com sucesso à Direção do **Score RP**! Aguarda uma resposta.`,
    });
  }

  // ------------------------------------------------------------------
  // 7. SUGESTÃO ENVIADA
  // ------------------------------------------------------------------
  if (customId === "modal_create_suggestion") {
    const title = interaction.fields.getTextInputValue("sug_title");
    const desc = interaction.fields.getTextInputValue("sug_desc");

    await interaction.deferReply({ ephemeral: true });

    if (!config.suggestionsChannelId) {
      return interaction.editReply({
        content: `${SCORE_EMOJIS.CROSS} O canal de sugestões ainda não foi configurado pela Direção.`,
      });
    }

    const sugChannel = (await guild.channels.fetch(config.suggestionsChannelId)) as TextChannel;
    if (!sugChannel) {
      return interaction.editReply({ content: "Canal de sugestões não encontrado." });
    }

    const sugEmbed = createScoreEmbed(
      `💡 SUGESTÃO: ${title.toUpperCase()}`,
      `> 👤 **Autor:** <@${user.id}>\n\n` +
        `**Proposta:**\n${desc}\n\n` +
        `*Vota abaixo com a tua opinião:*`,
      SCORE_COLORS.PRIMARY
    );

    const initialRecord = await prisma.suggestion.create({
      data: {
        guildId,
        messageId: "temp_" + Date.now(),
        userId: user.id,
        title,
        description: desc,
      },
    });

    const voteRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`vote_sug_up_${initialRecord.id}`)
        .setLabel("Apoio (0)")
        .setStyle(ButtonStyle.Success)
        .setEmoji("👍"),
      new ButtonBuilder()
        .setCustomId(`vote_sug_down_${initialRecord.id}`)
        .setLabel("Não Apoio (0)")
        .setStyle(ButtonStyle.Danger)
        .setEmoji("👎")
    );

    const sentMessage = await sugChannel.send({ embeds: [sugEmbed], components: [voteRow] });

    await prisma.suggestion.update({
      where: { id: initialRecord.id },
      data: { messageId: sentMessage.id },
    });

    return await interaction.editReply({
      content: `${SCORE_EMOJIS.VERIFY} A tua sugestão foi enviada com sucesso em <#${sugChannel.id}>!`,
    });
  }

  // ------------------------------------------------------------------
  // 8. BUG REPORT ENVIADO
  // ------------------------------------------------------------------
  if (customId === "modal_create_bug") {
    const desc = interaction.fields.getTextInputValue("bug_desc");
    const proof = interaction.fields.getTextInputValue("bug_proof");

    await interaction.deferReply({ ephemeral: true });

    if (!config.bugsChannelId) {
      return interaction.editReply({
        content: `${SCORE_EMOJIS.CROSS} O canal de reporte de bugs ainda não foi configurado.`,
      });
    }

    const bugChannel = (await guild.channels.fetch(config.bugsChannelId)) as TextChannel;
    if (!bugChannel) {
      return interaction.editReply({ content: "Canal de bugs não encontrado." });
    }

    const bugEmbed = createScoreEmbed(
      `🐛 NOVO REPORTE DE BUG`,
      `> 👤 **Reportado Por:** <@${user.id}> (${user.id})\n` +
        `> 🔍 **Status:** \`SUBMETIDO\`\n\n` +
        `**Descrição:**\n${desc}\n\n` +
        `**Provas:** ${proof ? `[Clica para ver prova](${proof})` : "*Nenhuma prova anexada*"}`,
      SCORE_COLORS.WARNING
    );

    const initialBug = await prisma.bugReport.create({
      data: {
        guildId,
        messageId: "temp_" + Date.now(),
        userId: user.id,
        description: desc,
        proofUrl: proof || null,
        status: "SUBMITTED",
      },
    });

    const sentBug = await bugChannel.send({ embeds: [bugEmbed] });

    await prisma.bugReport.update({
      where: { id: initialBug.id },
      data: { messageId: sentBug.id },
    });

    return await interaction.editReply({
      content: `${SCORE_EMOJIS.VERIFY} O teu reporte de bug foi enviado com sucesso aos Developers em <#${bugChannel.id}>!`,
    });
  }
}