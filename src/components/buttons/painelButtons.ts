import {
  ButtonInteraction,
  TextChannel,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import { ConfigService } from "../../database/configService";
import { buildMainPanel } from "../../commands/painel";
import { createScoreEmbed, SCORE_COLORS, SCORE_EMOJIS } from "../../utils/theme";
import { PresenceService } from "../../services/presenceService";

export async function handlePainelButton(interaction: ButtonInteraction) {
  const customId = interaction.customId;
  const user = interaction.user;
  const guild = interaction.guild!;
  const guildId = guild.id;

  // 1. Botão de Voltar ao Menu Principal
  if (customId === "btn_painel_back") {
    const mainPanel = await buildMainPanel(guildId, guild);
    return await interaction.update(mainPanel);
  }

  // 2. Ações de Presença Dinâmica
  if (customId === "btn_refresh_presence") {
    await PresenceService.updatePresenceNow(interaction.client);
    return interaction.reply({
      content: `${SCORE_EMOJIS.VERIFY} Presença dinâmica atualizada com sucesso no Discord!`,
      ephemeral: true,
    });
  }

  if (customId === "btn_clear_presence_texts") {
    await ConfigService.updateConfig(guildId, {
      presenceTexts: [],
    });
    await PresenceService.updatePresenceNow(interaction.client);

    return interaction.reply({
      content: `${SCORE_EMOJIS.VERIFY} Todas as frases personalizadas foram removidas. O bot voltou à rotação padrão oficial.`,
      ephemeral: true,
    });
  }

  // 3. Teste de Boas-Vindas
  if (customId === "btn_test_welcome") {
    const config = (await ConfigService.getConfig(guildId, guild)) as any;
    if (!config.welcomeChannelId) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.WARN} O canal de Boas-Vindas ainda não está configurado. Define-o primeiro no menu.`,
        ephemeral: true,
      });
    }

    try {
      const channel = (await guild.channels.fetch(config.welcomeChannelId)) as TextChannel;
      if (!channel) {
        return interaction.reply({
          content: `${SCORE_EMOJIS.CROSS} Canal de Boas-Vindas não encontrado.`,
          ephemeral: true,
        });
      }

      const rawTitle = config.welcomeTitle || "👋 BEM-VINDO AO SCORE RP!";
      const rawDesc =
        config.welcomeMessage ||
        "Olá {user}, bem-vindo à nossa cidade!\n\n" +
          "• Vai até ao canal de regras/verificação para teres acesso ao servidor.\n" +
          "• Lê as nossas diretrizes para desfrutares do melhor Roleplay.\n\n" +
          "> 👥 Agora somos **{count}** cidadãos registados no Discord!";

      const formattedTitle = rawTitle
        .replace(/\{user\}/g, user.username)
        .replace(/\{count\}/g, guild.memberCount.toString())
        .replace(/\{server\}/g, guild.name);

      const formattedDesc = rawDesc
        .replace(/\{user\}/g, `<@${user.id}>`)
        .replace(/\{username\}/g, user.username)
        .replace(/\{count\}/g, guild.memberCount.toString())
        .replace(/\{server\}/g, guild.name);

      const embed = createScoreEmbed(
        `[TESTE] ${formattedTitle}`,
        `${formattedDesc}\n\n*⚠️ Esta é apenas uma mensagem de teste disparada pela Direção.*`,
        SCORE_COLORS.PRIMARY
      ).setThumbnail(user.displayAvatarURL());

      await channel.send({ content: `[TESTE DE ENTRADA] <@${user.id}>`, embeds: [embed] });

      return interaction.reply({
        content: `${SCORE_EMOJIS.VERIFY} Mensagem de teste de Boas-Vindas enviada para <#${channel.id}>!`,
        ephemeral: true,
      });
    } catch (err) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.CROSS} Erro ao enviar teste de Boas-Vindas. Verifica as permissões do bot no canal.`,
        ephemeral: true,
      });
    }
  }

  // 4. Teste de Saída
  if (customId === "btn_test_leave") {
    const config = (await ConfigService.getConfig(guildId, guild)) as any;
    const targetChannelId = config.leaveChannelId || config.memberLogsChannelId;

    if (!targetChannelId) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.WARN} O canal de Saídas/Despedidas ainda não está configurado. Define-o primeiro no menu.`,
        ephemeral: true,
      });
    }

    try {
      const channel = (await guild.channels.fetch(targetChannelId)) as TextChannel;
      if (!channel) {
        return interaction.reply({
          content: `${SCORE_EMOJIS.CROSS} Canal de Saídas não encontrado.`,
          ephemeral: true,
        });
      }

      const rawTitle = config.leaveTitle || "🚪 SAÍDA DE MEMBRO";
      const rawDesc =
        config.leaveMessage ||
        "O utilizador **{user}** (<@{userId}>) abandonou o Discord do Score RP.\n" +
          "> 👥 Membros restantes na cidade: **{count}**";

      const formattedTitle = rawTitle
        .replace(/\{user\}/g, user.tag)
        .replace(/\{count\}/g, guild.memberCount.toString())
        .replace(/\{server\}/g, guild.name);

      const formattedDesc = rawDesc
        .replace(/\{user\}/g, user.tag)
        .replace(/\{username\}/g, user.username)
        .replace(/\{userId\}/g, user.id)
        .replace(/\{count\}/g, guild.memberCount.toString())
        .replace(/\{server\}/g, guild.name);

      const embed = createScoreEmbed(
        `[TESTE] ${formattedTitle}`,
        `${formattedDesc}\n\n*⚠️ Esta é apenas uma mensagem de teste disparada pela Direção.*`,
        SCORE_COLORS.DANGER
      );

      await channel.send({ embeds: [embed] });

      return interaction.reply({
        content: `${SCORE_EMOJIS.VERIFY} Mensagem de teste de Saída enviada para <#${channel.id}>!`,
        ephemeral: true,
      });
    } catch (err) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.CROSS} Erro ao enviar teste de Saída. Verifica as permissões do bot no canal.`,
        ephemeral: true,
      });
    }
  }

  // 5. Disparo de Logs de Teste
  if (customId.startsWith("test_log_")) {
    const config = (await ConfigService.getConfig(guildId, guild)) as any;
    const logType = customId.replace("test_log_", "");

    const channelMap: Record<string, { channelId: string | null; name: string }> = {
      mod: { channelId: config.modLogsChannelId, name: "Moderação & Punições" },
      ticket: { channelId: config.ticketLogsChannelId, name: "Tickets & Transcrições" },
      msg: { channelId: config.msgLogsChannelId, name: "Mensagens Apagadas/Editadas" },
      voice: { channelId: config.voiceLogsChannelId, name: "Canais de Voz" },
      member: { channelId: config.memberLogsChannelId, name: "Entradas & Saídas de Membros" },
    };

    const target = channelMap[logType];
    if (!target || !target.channelId) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.WARN} O canal para **Logs de ${
          target?.name || logType
        }** ainda não está configurado. Define-o primeiro no menu.`,
        ephemeral: true,
      });
    }

    try {
      const channel = (await guild.channels.fetch(target.channelId)) as TextChannel;
      if (!channel) {
        return interaction.reply({
          content: `${SCORE_EMOJIS.CROSS} Canal de log não encontrado ou bot sem permissão para vê-lo.`,
          ephemeral: true,
        });
      }

      const testEmbed = createScoreEmbed(
        `🧪 DISPARO DE LOG DE TESTE • ${target.name.toUpperCase()}`,
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `Este é um teste de transmissão oficial realizado pela Direção.\n\n` +
          `> 👤 **Disparado por:** <@${user.id}> (${user.tag})\n` +
          `> 📍 **Canal de Destino:** <#${channel.id}>\n` +
          `> ⏰ **Timestamp:** <t:${Math.floor(Date.now() / 1000)}:F>\n` +
          `> 📡 **Estado:** \`SISTEMA OPERACIONAL (100% OK)\`\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`,
        SCORE_COLORS.SUCCESS
      );

      await channel.send({ embeds: [testEmbed] });

      return interaction.reply({
        content: `${SCORE_EMOJIS.VERIFY} Log de teste enviada com sucesso para <#${channel.id}>!`,
        ephemeral: true,
      });
    } catch (err) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.CROSS} Erro ao enviar log de teste. Certifica-te de que o bot tem permissão de 'Enviar Mensagens' em <#${target.channelId}>.`,
        ephemeral: true,
      });
    }
  }

  // 6. Botões de Ligar/Desligar Módulos (Toggles)
  if (customId.startsWith("toggle_")) {
    const moduleKey = customId.replace("toggle_", "");
    await ConfigService.toggleModule(guildId, moduleKey);

    const config = (await ConfigService.getConfig(guildId, guild)) as any;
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

    const backButton = new ButtonBuilder()
      .setCustomId("btn_painel_back")
      .setLabel("Voltar ao Menu Principal")
      .setStyle(ButtonStyle.Secondary)
      .setEmoji("⬅️");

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

    const backRow = new ActionRowBuilder<ButtonBuilder>().addComponents(backButton);

    return await interaction.update({
      embeds: [embed],
      components: [row1, row2, row3, backRow],
    });
  }

  // 7. Publicação de Painéis Públicos
  if (customId.startsWith("deploy_panel_")) {
    const config = (await ConfigService.getConfig(guildId, guild)) as any;

    switch (customId) {
      case "deploy_panel_verify": {
        const targetChannelId = config.verifyChannelId || interaction.channelId;
        const channel = (await guild.channels.fetch(targetChannelId)) as TextChannel;

        if (!channel) {
          return interaction.reply({
            content: `${SCORE_EMOJIS.CROSS} Canal de verificação não encontrado.`,
            ephemeral: true,
          });
        }

        const title =
          config.verifyEmbedTitle ||
          "🛡️ BEM-VINDO AO SCORE RP • VERIFICAÇÃO OFICIAL";
        const desc =
          config.verifyEmbedDesc ||
          "Para teres acesso à comunidade, ler os comunicados da cidade e participar nas atividades, clica no botão abaixo para te verificares.\n\n" +
            "📜 **Regras Básicas:**\n" +
            "• Respeita todos os membros e a equipa de Staff.\n" +
            "• Cumpre as diretrizes de Roleplay da cidade.\n" +
            "• Não divulgues outros servidores de Discord ou FiveM.\n\n" +
            "*Clica no botão verde abaixo para libertar os teus canais:*";

        const verifyEmbed = createScoreEmbed(title, desc, SCORE_COLORS.PRIMARY);

        const verifyButton = new ButtonBuilder()
          .setCustomId("btn_member_verify")
          .setLabel("Verificar / Entrar na Cidade")
          .setStyle(ButtonStyle.Success)
          .setEmoji("✅");

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(verifyButton);
        await channel.send({ embeds: [verifyEmbed], components: [row] });

        return interaction.reply({
          content: `${SCORE_EMOJIS.VERIFY} Painel de Verificação publicado em <#${channel.id}>!`,
          ephemeral: true,
        });
      }

      case "deploy_panel_tickets": {
        const channel = interaction.channel as TextChannel;

        const title =
          config.ticketEmbedTitle ||
          `${SCORE_EMOJIS.TICKET} CENTRAL DE ATENDIMENTO • SCORE RP`;
        const desc =
          config.ticketEmbedDesc ||
          "Precisas de falar com a nossa equipa de Staff ou reportar uma situação ocorrida na cidade?\n\n" +
            "Escolhe no menu abaixo o departamento correspondente ao teu assunto:\n\n" +
            "> ❓ **Dúvidas Gerais:** Questões sobre mecânicas, regras e cidade.\n" +
            "> 🚨 **Denúncias de Roleplay:** Anti-RP, RDM, VDM, Combat Logging (anexa clipe).\n" +
            "> 💎 **Loja VIP & Doações:** Resgate de veículos VIP, casas e apoios.\n" +
            "> 👑 **Falar com a Direção:** Assuntos confidenciais ou institucionais.\n\n" +
            "*Tem paciência após abrir o teu ticket, um membro da equipa atender-te-á em breve.*";

        const ticketEmbed = createScoreEmbed(title, desc, SCORE_COLORS.PRIMARY);

        const ticketMenu = new ActionRowBuilder<any>().addComponents(
          new ButtonBuilder()
            .setCustomId("btn_open_ticket_duvidas")
            .setLabel("Dúvidas")
            .setStyle(ButtonStyle.Primary)
            .setEmoji("❓"),
          new ButtonBuilder()
            .setCustomId("btn_open_ticket_denuncias")
            .setLabel("Denúncias")
            .setStyle(ButtonStyle.Danger)
            .setEmoji("🚨"),
          new ButtonBuilder()
            .setCustomId("btn_open_ticket_vip")
            .setLabel("Loja VIP")
            .setStyle(ButtonStyle.Success)
            .setEmoji("💎"),
          new ButtonBuilder()
            .setCustomId("btn_open_ticket_direcao")
            .setLabel("Direção")
            .setStyle(ButtonStyle.Secondary)
            .setEmoji("👑")
        );

        await channel.send({ embeds: [ticketEmbed], components: [ticketMenu] });

        return interaction.reply({
          content: `${SCORE_EMOJIS.VERIFY} Painel de Tickets publicado com sucesso!`,
          ephemeral: true,
        });
      }

      case "deploy_panel_duty": {
        const targetChannelId = config.dutyChannelId || interaction.channelId;
        const channel = (await guild.channels.fetch(targetChannelId)) as TextChannel;

        if (!channel) {
          return interaction.reply({
            content: `${SCORE_EMOJIS.CROSS} Canal de ponto não configurado.`,
            ephemeral: true,
          });
        }

        const title =
          config.dutyEmbedTitle ||
          "⏱️ PAINEL DE PONTO • EQUIPA SCORE RP";
        const desc =
          config.dutyEmbedDesc ||
          "Registo de presença e horas em serviço da Staff.\n\n" +
            "• Clica em **Entrar em Serviço** quando iniciares o suporte no Discord ou moderação in-game.\n" +
            "• Clica em **Sair de Serviço** quando fores ausentar-te ou terminar o teu turno.\n\n" +
            "*O tempo é contabilizado automaticamente e registado para os relatórios da Direção.*";

        const dutyEmbed = createScoreEmbed(title, desc, SCORE_COLORS.PRIMARY);

        const dutyButtons = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId("btn_duty_start")
            .setLabel("Entrar em Serviço")
            .setStyle(ButtonStyle.Success)
            .setEmoji("🟢"),
          new ButtonBuilder()
            .setCustomId("btn_duty_stop")
            .setLabel("Sair de Serviço")
            .setStyle(ButtonStyle.Danger)
            .setEmoji("🔴")
        );

        await channel.send({ embeds: [dutyEmbed], components: [dutyButtons] });

        return interaction.reply({
          content: `${SCORE_EMOJIS.VERIFY} Painel de Ponto publicado em <#${channel.id}>!`,
          ephemeral: true,
        });
      }

      case "deploy_panel_apps": {
        const channel = interaction.channel as TextChannel;

        const title =
          config.appsEmbedTitle ||
          "📝 RECRUTAMENTO DE STAFF • SCORE RP";
        const desc =
          config.appsEmbedDesc ||
          "Gostarias de fazer parte da equipa e ajudar a cidade a evoluir?\n\n" +
            "**Requisitos Mínimos:**\n" +
            "• Idade mínima: 16 anos.\n" +
            "• Microfone com boa qualidade.\n" +
            "• Maturidade, imparcialidade e tempo disponível.\n" +
            "• Conhecimento aprofundado das regras de RP.\n\n" +
            "*Clica no botão abaixo para preencher o formulário oficial:*";

        const appEmbed = createScoreEmbed(title, desc, SCORE_COLORS.PRIMARY);

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId("btn_apply_staff")
            .setLabel("Fazer Candidatura")
            .setStyle(ButtonStyle.Primary)
            .setEmoji("📝")
        );

        await channel.send({ embeds: [appEmbed], components: [row] });

        return interaction.reply({
          content: `${SCORE_EMOJIS.VERIFY} Painel de Candidaturas publicado neste canal!`,
          ephemeral: true,
        });
      }

      case "deploy_panel_suggestions": {
        const channel = interaction.channel as TextChannel;

        const title =
          config.sugEmbedTitle ||
          "💡 CENTRAL DE SUGESTÕES • SCORE RP";
        const desc =
          config.sugEmbedDesc ||
          "Tens uma ideia para melhorar o servidor, novos scripts, regras ou eventos?\n\n" +
            "A comunidade vota nas tuas ideias e a Direção analisa as mais populares!\n\n" +
            "*Clica no botão abaixo para enviar a tua sugestão:*";

        const sugEmbed = createScoreEmbed(title, desc, SCORE_COLORS.PRIMARY);

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId("btn_create_suggestion")
            .setLabel("Enviar Nova Sugestão")
            .setStyle(ButtonStyle.Primary)
            .setEmoji("💡")
        );

        await channel.send({ embeds: [sugEmbed], components: [row] });

        return interaction.reply({
          content: `${SCORE_EMOJIS.VERIFY} Painel de Sugestões publicado neste canal!`,
          ephemeral: true,
        });
      }

      case "deploy_panel_bugs": {
        const channel = interaction.channel as TextChannel;

        const title =
          config.bugsEmbedTitle ||
          "🛠️ REPORTAR BUGS • SCORE RP";
        const desc =
          config.bugsEmbedDesc ||
          "Encontraste alguma falha num script, mapa, veículo ou animação?\n\n" +
            "Ajuda os nossos Developers a manter a cidade estável reportando aqui.\n\n" +
            "*Certifica-te de incluir detalhes e links de vídeo/imagem (Medal, YouTube, Imgur).*";

        const bugEmbed = createScoreEmbed(title, desc, SCORE_COLORS.PRIMARY);

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId("btn_create_bug")
            .setLabel("Reportar Falha / Bug")
            .setStyle(ButtonStyle.Danger)
            .setEmoji("🐛")
        );

        await channel.send({ embeds: [bugEmbed], components: [row] });

        return interaction.reply({
          content: `${SCORE_EMOJIS.VERIFY} Painel de Bug Tracker publicado neste canal!`,
          ephemeral: true,
        });
      }
    }
  }
}