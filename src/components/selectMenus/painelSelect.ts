import {
  StringSelectMenuInteraction,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
} from "discord.js";
import { ConfigService } from "../../database/configService";
import { createScoreEmbed, SCORE_COLORS, SCORE_EMOJIS } from "../../utils/theme";
import { buildMainPanel } from "../../commands/painel";

export async function handlePainelSelect(interaction: StringSelectMenuInteraction) {
  const selected = interaction.values[0];
  const guild = interaction.guild!;
  const guildId = guild.id;
  const config = (await ConfigService.getConfig(guildId, guild)) as any;

  // Botão padrão para voltar ao menu inicial
  const backButton = new ButtonBuilder()
    .setCustomId("btn_painel_back")
    .setLabel("Voltar ao Menu Principal")
    .setStyle(ButtonStyle.Secondary)
    .setEmoji("⬅️");

  const backRow = new ActionRowBuilder<ButtonBuilder>().addComponents(backButton);

  switch (selected) {
    // ------------------------------------------------------------------
    // 1. GESTÃO DE CARGOS
    // ------------------------------------------------------------------
    case "cfg_roles": {
      const getRoleMention = (roleId?: string | null) =>
        roleId ? `<@&${roleId}>` : "`Não Configurado`";

      const embed = createScoreEmbed(
        `👑 GESTÃO DE CARGOS • HIERARQUIA SCORE RP`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Associe os cargos do Discord às funções administrativas do bot.\n` +
          `*(O bot preenche automaticamente se encontrar cargos com nomes correspondentes)*\n\n` +
          `> 👑 **Fundação:** ${getRoleMention(config.fundacaoRoleId)}\n` +
          `> 🛡️ **Direção:** ${getRoleMention(config.direcaoRoleId)}\n` +
          `> 👔 **Staff:** ${getRoleMention(config.staffRoleId)}\n` +
          `> 🏙️ **Cidadão (Verificado):** ${getRoleMention(config.cidadaoRoleId)}\n` +
          `> 🟣 **Streamer Oficial:** ${getRoleMention(config.streamerRoleId)}\n` +
          `> 🤝 **Parceiro Oficial:** ${getRoleMention(config.parceiroRoleId)}\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `*Escolhe no menu abaixo qual o cargo que desejas atualizar:*`,
        SCORE_COLORS.PRIMARY
      );

      const menu = new StringSelectMenuBuilder()
        .setCustomId("select_role_target")
        .setPlaceholder("Seleciona o cargo que desejas configurar...")
        .addOptions(
          { label: "Cargo de Fundação", value: "fundacaoRoleId", emoji: "👑" },
          { label: "Cargo de Direção", value: "direcaoRoleId", emoji: "🛡️" },
          { label: "Cargo de Staff", value: "staffRoleId", emoji: "👔" },
          { label: "Cargo de Cidadão", value: "cidadaoRoleId", emoji: "🏙️" },
          { label: "Cargo de Streamer", value: "streamerRoleId", emoji: "🟣" },
          { label: "Cargo de Parceiro", value: "parceiroRoleId", emoji: "🤝" }
        );

      const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
      await interaction.update({ embeds: [embed], components: [row, backRow] });
      break;
    }

    // ------------------------------------------------------------------
    // 2. BOAS-VINDAS & DESPEDIDAS (NOVO)
    // ------------------------------------------------------------------
    case "cfg_welcome_leave": {
      const getCh = (id?: string | null) => (id ? `<#${id}>` : "`Não Configurado`");

      const embed = createScoreEmbed(
        `👋 GESTÃO DE BOAS-VINDAS & DESPEDIDAS`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Configura os canais e as mensagens que o bot envia quando os jogadores entram ou saem da cidade:\n\n` +
          `**Canais Atuais:**\n` +
          `> 👋 **Canal de Boas-Vindas:** ${getCh(config.welcomeChannelId)}\n` +
          `> 🚪 **Canal de Despedidas / Saídas:** ${getCh(config.leaveChannelId || config.memberLogsChannelId)}\n` +
          `> ✅ **Canal de Verificação / Entrada:** ${getCh(config.verifyChannelId)}\n\n` +
          `**Textos Atuais:**\n` +
          `> 👋 **Título Entrada:** ${config.welcomeTitle || "`Padrão Oficial`"}\n` +
          `> 🚪 **Título Saída:** ${config.leaveTitle || "`Padrão Oficial`"}\n\n` +
          `💡 *Variáveis suportadas nos textos:* \`{user}\` (menção), \`{username}\` (nome), \`{count}\` (total membros), \`{server}\` (servidor).\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        SCORE_COLORS.PRIMARY
      );

      const selectWelcomeCh = new ChannelSelectMenuBuilder()
        .setCustomId("set_welcome_channel")
        .setPlaceholder("Seleciona o Canal de Boas-Vindas...")
        .setChannelTypes(ChannelType.GuildText);

      const selectLeaveCh = new ChannelSelectMenuBuilder()
        .setCustomId("set_leave_channel")
        .setPlaceholder("Seleciona o Canal de Despedidas / Saídas...")
        .setChannelTypes(ChannelType.GuildText);

      const buttonsRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("btn_edit_welcome_msg")
          .setLabel("Editar Mensagem Entrada")
          .setStyle(ButtonStyle.Primary)
          .setEmoji("✏️"),
        new ButtonBuilder()
          .setCustomId("btn_edit_leave_msg")
          .setLabel("Editar Mensagem Saída")
          .setStyle(ButtonStyle.Primary)
          .setEmoji("✏️"),
        new ButtonBuilder()
          .setCustomId("btn_test_welcome")
          .setLabel("Testar Boas-Vindas")
          .setStyle(ButtonStyle.Secondary)
          .setEmoji("🧪"),
        new ButtonBuilder()
          .setCustomId("btn_test_leave")
          .setLabel("Testar Saída")
          .setStyle(ButtonStyle.Secondary)
          .setEmoji("🧪")
      );

      await interaction.update({
        embeds: [embed],
        components: [
          new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(selectWelcomeCh),
          new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(selectLeaveCh),
          buttonsRow,
          backRow,
        ],
      });
      break;
    }

    // ------------------------------------------------------------------
    // 3. PRESENÇA DINÂMICA DO BOT (NOVO)
    // ------------------------------------------------------------------
    case "cfg_presence": {
      const textsList =
        Array.isArray(config.presenceTexts) && config.presenceTexts.length > 0
          ? config.presenceTexts.map((t: string, i: number) => `> ${i + 1}. \`${t}\``).join("\n")
          : "> *Nenhuma frase personalizada definida (A usar rotação padrão oficial)*";

      const embed = createScoreEmbed(
        `🌐 GESTÃO DA PRESENÇA DINÂMICA • SCORE RP`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Configura como o bot aparece no Discord para todos os jogadores:\n\n` +
          `> 🟢 **Status Atual:** \`${(config.presenceStatus || "online").toUpperCase()}\`\n` +
          `> 🎮 **Tipo de Atividade:** \`${config.presenceType || "Watching"}\`\n` +
          `> ⏱️ **Intervalo de Rotação:** \`${config.presenceInterval || 20} segundos\`\n\n` +
          `**Frases em Rotação:**\n${textsList}\n\n` +
          `💡 *Variáveis suportadas:* \`{members}\` (contagem de cidadãos), \`{server}\` (nome do servidor).\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        SCORE_COLORS.PRIMARY
      );

      const statusMenu = new StringSelectMenuBuilder()
        .setCustomId("menu_presence_status")
        .setPlaceholder("Mudar Status (Online / Ausente / DND)...")
        .addOptions(
          { label: "Online", value: "online", emoji: "🟢", description: "Bot disponível normalmente" },
          { label: "Ausente (Idle)", value: "idle", emoji: "🟡", description: "Status ausente" },
          { label: "Não Incomodar (DND)", value: "dnd", emoji: "🔴", description: "Status de manutenção/foco" }
        );

      const typeMenu = new StringSelectMenuBuilder()
        .setCustomId("menu_presence_type")
        .setPlaceholder("Mudar Tipo de Atividade...")
        .addOptions(
          { label: "A ver... (Watching)", value: "Watching", emoji: "👁️" },
          { label: "A jogar... (Playing)", value: "Playing", emoji: "🎮" },
          { label: "A ouvir... (Listening)", value: "Listening", emoji: "🎧" },
          { label: "A competir... (Competing)", value: "Competing", emoji: "🏆" }
        );

      const presenceBtnRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("btn_add_presence_text")
          .setLabel("Adicionar Frase")
          .setStyle(ButtonStyle.Success)
          .setEmoji("➕"),
        new ButtonBuilder()
          .setCustomId("btn_clear_presence_texts")
          .setLabel("Limpar Frases")
          .setStyle(ButtonStyle.Danger)
          .setEmoji("🗑️"),
        new ButtonBuilder()
          .setCustomId("btn_refresh_presence")
          .setLabel("Atualizar Agora")
          .setStyle(ButtonStyle.Primary)
          .setEmoji("🔄")
      );

      await interaction.update({
        embeds: [embed],
        components: [
          new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(statusMenu),
          new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(typeMenu),
          presenceBtnRow,
          backRow,
        ],
      });
      break;
    }

    // ------------------------------------------------------------------
    // 4. CANAIS DE LOGS & TESTES
    // ------------------------------------------------------------------
    case "cfg_logs": {
      const getChannelMention = (chId?: string | null) =>
        chId ? `<#${chId}>` : "`Não Configurado`";

      const embed = createScoreEmbed(
        `📜 AUDITORIA & CANAIS DE LOGS`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Define os canais dedicados para registo de auditoria interna da equipa:\n\n` +
          `> 🛡️ **Logs de Moderação:** ${getChannelMention(config.modLogsChannelId)}\n` +
          `> 🎫 **Logs de Tickets:** ${getChannelMention(config.ticketLogsChannelId)}\n` +
          `> 💬 **Logs de Mensagens:** ${getChannelMention(config.msgLogsChannelId)}\n` +
          `> 🔊 **Logs de Canais de Voz:** ${getChannelMention(config.voiceLogsChannelId)}\n` +
          `> 🚪 **Logs de Membros:** ${getChannelMention(config.memberLogsChannelId)}\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `🧪 **Disparar Mensagens de Teste:**\n` +
          `Podes clicar nos botões abaixo para enviar uma mensagem de teste real e verificar as permissões.`,
        SCORE_COLORS.PRIMARY
      );

      const menu = new StringSelectMenuBuilder()
        .setCustomId("select_log_target")
        .setPlaceholder("Escolhe qual canal de log desejas definir...")
        .addOptions(
          { label: "Logs de Moderação", value: "modLogsChannelId", emoji: "🛡️" },
          { label: "Logs de Tickets", value: "ticketLogsChannelId", emoji: "🎫" },
          { label: "Logs de Mensagens", value: "msgLogsChannelId", emoji: "💬" },
          { label: "Logs de Voz", value: "voiceLogsChannelId", emoji: "🔊" },
          { label: "Logs de Membros", value: "memberLogsChannelId", emoji: "🚪" }
        );

      const testButtonsRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("test_log_mod")
          .setLabel("Testar Moderação")
          .setStyle(ButtonStyle.Secondary)
          .setEmoji("🧪"),
        new ButtonBuilder()
          .setCustomId("test_log_ticket")
          .setLabel("Testar Tickets")
          .setStyle(ButtonStyle.Secondary)
          .setEmoji("🧪"),
        new ButtonBuilder()
          .setCustomId("test_log_msg")
          .setLabel("Testar Mensagens")
          .setStyle(ButtonStyle.Secondary)
          .setEmoji("🧪"),
        new ButtonBuilder()
          .setCustomId("test_log_voice")
          .setLabel("Testar Voz")
          .setStyle(ButtonStyle.Secondary)
          .setEmoji("🧪"),
        new ButtonBuilder()
          .setCustomId("test_log_member")
          .setLabel("Testar Membros")
          .setStyle(ButtonStyle.Secondary)
          .setEmoji("🧪")
      );

      await interaction.update({
        embeds: [embed],
        components: [
          new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu),
          testButtonsRow,
          backRow,
        ],
      });
      break;
    }

    // ------------------------------------------------------------------
    // 5. PERSONALIZAR TEXTOS DAS EMBEDS
    // ------------------------------------------------------------------
    case "cfg_custom_texts": {
      const cfg = config as any;
      const embed = createScoreEmbed(
        `🎨 PERSONALIZAÇÃO DE TEXTOS • PAINÉIS PÚBLICOS`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `A Direção pode personalizar o **Título** e a **Descrição** de qualquer painel.\n` +
          `Ao selecionares um painel no menu abaixo, abrir-se-á uma janela pop-up (Modal) para editares o texto livremente.\n\n` +
          `> ✅ **Verificação:** ${cfg.verifyEmbedTitle || "`Padrão Oficial`"}\n` +
          `> 🎫 **Tickets:** ${cfg.ticketEmbedTitle || "`Padrão Oficial`"}\n` +
          `> ⏱️ **Ponto Staff:** ${cfg.dutyEmbedTitle || "`Padrão Oficial`"}\n` +
          `> 📝 **Candidaturas:** ${cfg.appsEmbedTitle || "`Padrão Oficial`"}\n` +
          `> 💡 **Sugestões:** ${cfg.sugEmbedTitle || "`Padrão Oficial`"}\n` +
          `> 🛠️ **Bug Tracker:** ${cfg.bugsEmbedTitle || "`Padrão Oficial`"}\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `*Escolhe qual o painel que queres personalizar:*`,
        SCORE_COLORS.PRIMARY
      );

      const menu = new StringSelectMenuBuilder()
        .setCustomId("select_custom_text_target")
        .setPlaceholder("Escolhe o painel para editar o texto...")
        .addOptions(
          { label: "Painel de Verificação", value: "edit_text_verify", emoji: "✅" },
          { label: "Painel de Tickets", value: "edit_text_ticket", emoji: "🎫" },
          { label: "Painel de Ponto da Staff", value: "edit_text_duty", emoji: "⏱️" },
          { label: "Painel de Candidaturas", value: "edit_text_apps", emoji: "📝" },
          { label: "Painel de Sugestões", value: "edit_text_suggestions", emoji: "💡" },
          { label: "Painel de Bug Tracker", value: "edit_text_bugs", emoji: "🛠️" }
        );

      const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
      await interaction.update({ embeds: [embed], components: [row, backRow] });
      break;
    }

    // ------------------------------------------------------------------
    // 6. TICKETS
    // ------------------------------------------------------------------
    case "cfg_tickets": {
      const embed = createScoreEmbed(
        `${SCORE_EMOJIS.TICKET} CONFIGURAÇÃO DO SISTEMA DE TICKETS`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Configura a categoria onde os canais privados serão criados e o canal onde os registos de atendimento são guardados:\n\n` +
          `> 📁 **Categoria de Abertura:** ${config.ticketCategoryId ? `<#${config.ticketCategoryId}>` : "`Não Configurada`"}\n` +
          `> 📄 **Canal de Transcrições:** ${config.ticketTranscriptChannelId ? `<#${config.ticketTranscriptChannelId}>` : "`Não Configurado`"}\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        SCORE_COLORS.PRIMARY
      );

      const catSelect = new ChannelSelectMenuBuilder()
        .setCustomId("set_ticket_category")
        .setPlaceholder("Seleciona a Categoria de Abertura...")
        .setChannelTypes(ChannelType.GuildCategory);

      const transSelect = new ChannelSelectMenuBuilder()
        .setCustomId("set_ticket_transcript_channel")
        .setPlaceholder("Seleciona o Canal de Transcrições...")
        .setChannelTypes(ChannelType.GuildText);

      const rowCat = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(catSelect);
      const rowTrans = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(transSelect);

      await interaction.update({ embeds: [embed], components: [rowCat, rowTrans, backRow] });
      break;
    }

    // ------------------------------------------------------------------
    // 7. PONTO DE STAFF
    // ------------------------------------------------------------------
    case "cfg_duty": {
      const embed = createScoreEmbed(
        `⏱️ PONTO DE STAFF (TIMECARD)`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Configura os canais de controlo de presenças e horas da equipa:\n\n` +
          `> 📍 **Canal do Painel de Ponto:** ${config.dutyChannelId ? `<#${config.dutyChannelId}>` : "`Não Configurado`"}\n` +
          `> 📜 **Canal de Logs de Ponto:** ${config.dutyLogsChannelId ? `<#${config.dutyLogsChannelId}>` : "`Não Configurado`"}\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        SCORE_COLORS.PRIMARY
      );

      const dutySelect = new ChannelSelectMenuBuilder()
        .setCustomId("set_duty_channel")
        .setPlaceholder("Canal do Painel de Ponto...")
        .setChannelTypes(ChannelType.GuildText);

      const dutyLogsSelect = new ChannelSelectMenuBuilder()
        .setCustomId("set_duty_logs_channel")
        .setPlaceholder("Canal de Logs de Ponto...")
        .setChannelTypes(ChannelType.GuildText);

      const row1 = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(dutySelect);
      const row2 = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(dutyLogsSelect);

      await interaction.update({ embeds: [embed], components: [row1, row2, backRow] });
      break;
    }

    // ------------------------------------------------------------------
    // 8. CANDIDATURAS
    // ------------------------------------------------------------------
    case "cfg_apps": {
      const embed = createScoreEmbed(
        `📝 CANDIDATURAS DE STAFF`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Canal privado onde a Direção recebe os formulários preenchidos pelos candidatos:\n\n` +
          `> 📥 **Canal de Receção:** ${config.staffAppChannelId ? `<#${config.staffAppChannelId}>` : "`Não Configurado`"}\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        SCORE_COLORS.PRIMARY
      );

      const appSelect = new ChannelSelectMenuBuilder()
        .setCustomId("set_staff_app_channel")
        .setPlaceholder("Seleciona o Canal de Candidaturas...")
        .setChannelTypes(ChannelType.GuildText);

      const row1 = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(appSelect);
      await interaction.update({ embeds: [embed], components: [row1, backRow] });
      break;
    }

    // ------------------------------------------------------------------
    // 9. SUGESTÕES & BUGS
    // ------------------------------------------------------------------
    case "cfg_feedback": {
      const embed = createScoreEmbed(
        `💡 SUGESTÕES & BUG TRACKER`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Canais dedicados para a comunidade enviar ideias ou reportar falhas à equipa:\n\n` +
          `> 💡 **Canal de Sugestões:** ${config.suggestionsChannelId ? `<#${config.suggestionsChannelId}>` : "`Não Configurado`"}\n` +
          `> 🛠️ **Canal de Bug Tracker:** ${config.bugsChannelId ? `<#${config.bugsChannelId}>` : "`Não Configurado`"}\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        SCORE_COLORS.PRIMARY
      );

      const sugSelect = new ChannelSelectMenuBuilder()
        .setCustomId("set_suggestions_channel")
        .setPlaceholder("Seleciona o Canal de Sugestões...")
        .setChannelTypes(ChannelType.GuildText);

      const bugSelect = new ChannelSelectMenuBuilder()
        .setCustomId("set_bugs_channel")
        .setPlaceholder("Seleciona o Canal de Bugs...")
        .setChannelTypes(ChannelType.GuildText);

      const row1 = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(sugSelect);
      const row2 = new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(bugSelect);

      await interaction.update({ embeds: [embed], components: [row1, row2, backRow] });
      break;
    }

    // ------------------------------------------------------------------
    // 10. TOGGLES
    // ------------------------------------------------------------------
    case "cfg_toggles": {
      const btnStyle = (enabled: boolean) =>
        enabled ? ButtonStyle.Success : ButtonStyle.Danger;
      const btnText = (label: string, enabled: boolean) =>
        `${label}: ${enabled ? "LIGADO" : "DESLIGADO"}`;

      const embed = createScoreEmbed(
        `⚡ INTERRUPTORES DE MÓDULOS (ON / OFF)`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Clica nos botões abaixo para ativar ou suspender qualquer módulo instantaneamente:`,
        SCORE_COLORS.PRIMARY
      );

      const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("toggle_moduleWelcome")
          .setLabel(btnText("Boas-Vindas", config.moduleWelcome ?? true))
          .setStyle(btnStyle(config.moduleWelcome ?? true)),
        new ButtonBuilder()
          .setCustomId("toggle_moduleLeave")
          .setLabel(btnText("Saídas / Logs", config.moduleLeave ?? true))
          .setStyle(btnStyle(config.moduleLeave ?? true)),
        new ButtonBuilder()
          .setCustomId("toggle_moduleVerification")
          .setLabel(btnText("Verificação", config.moduleVerification))
          .setStyle(btnStyle(config.moduleVerification))
      );

      const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("toggle_moduleTickets")
          .setLabel(btnText("Tickets", config.moduleTickets))
          .setStyle(btnStyle(config.moduleTickets)),
        new ButtonBuilder()
          .setCustomId("toggle_moduleStaffDuty")
          .setLabel(btnText("Ponto Staff", config.moduleStaffDuty))
          .setStyle(btnStyle(config.moduleStaffDuty)),
        new ButtonBuilder()
          .setCustomId("toggle_moduleStaffApps")
          .setLabel(btnText("Candidaturas", config.moduleStaffApps))
          .setStyle(btnStyle(config.moduleStaffApps))
      );

      const row3 = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("toggle_moduleSuggestions")
          .setLabel(btnText("Sugestões", config.moduleSuggestions))
          .setStyle(btnStyle(config.moduleSuggestions)),
        new ButtonBuilder()
          .setCustomId("toggle_moduleBugs")
          .setLabel(btnText("Bugs", config.moduleBugs))
          .setStyle(btnStyle(config.moduleBugs)),
        new ButtonBuilder()
          .setCustomId("toggle_moduleRoleBackup")
          .setLabel(btnText("Restauro Cargos", config.moduleRoleBackup))
          .setStyle(btnStyle(config.moduleRoleBackup))
      );

      await interaction.update({
        embeds: [embed],
        components: [row1, row2, row3, backRow],
      });
      break;
    }

    // ------------------------------------------------------------------
    // 11. PUBLICAR PAINÉIS PÚBLICOS
    // ------------------------------------------------------------------
    case "cfg_deploy": {
      const embed = createScoreEmbed(
        `🚀 PUBLICAR PAINÉIS PÚBLICOS NO DISCORD`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Clica num botão abaixo para enviar o painel interativo (com os textos que configuraste):\n\n` +
          `> ${SCORE_EMOJIS.VERIFY} **Verificação:** Envia o painel com o botão de entrada na cidade.\n` +
          `> ${SCORE_EMOJIS.TICKET} **Tickets:** Envia a central com as categorias de suporte.\n` +
          `> ${SCORE_EMOJIS.DUTY} **Ponto da Staff:** Envia os botões de entrar/sair de serviço.\n` +
          `> 📝 **Candidaturas:** Envia o formulário de recrutamento de staff.\n` +
          `> ${SCORE_EMOJIS.SUGGEST} **Sugestões:** Envia o painel para novas ideias.\n` +
          `> ${SCORE_EMOJIS.DEV} **Bug Tracker:** Envia o painel de reporte aos Developers.\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        SCORE_COLORS.PRIMARY
      );

      const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("deploy_panel_verify")
          .setLabel("Publicar Verificação")
          .setStyle(ButtonStyle.Primary)
          .setEmoji("✅"),
        new ButtonBuilder()
          .setCustomId("deploy_panel_tickets")
          .setLabel("Publicar Tickets")
          .setStyle(ButtonStyle.Primary)
          .setEmoji("🎫"),
        new ButtonBuilder()
          .setCustomId("deploy_panel_duty")
          .setLabel("Publicar Ponto Staff")
          .setStyle(ButtonStyle.Primary)
          .setEmoji("⏱️")
      );

      const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId("deploy_panel_apps")
          .setLabel("Publicar Candidaturas")
          .setStyle(ButtonStyle.Secondary)
          .setEmoji("📝"),
        new ButtonBuilder()
          .setCustomId("deploy_panel_suggestions")
          .setLabel("Publicar Sugestões")
          .setStyle(ButtonStyle.Secondary)
          .setEmoji("💡"),
        new ButtonBuilder()
          .setCustomId("deploy_panel_bugs")
          .setLabel("Publicar Bug Tracker")
          .setStyle(ButtonStyle.Secondary)
          .setEmoji("🛠️")
      );

      await interaction.update({ embeds: [embed], components: [row1, row2, backRow] });
      break;
    }

    default: {
      const panelData = await buildMainPanel(guildId, guild);
      await interaction.update(panelData);
      break;
    }
  }
}