import {
  ButtonInteraction,
  GuildMember,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  TextChannel,
} from "discord.js";
import prisma from "../../database/prisma";
import { ConfigService } from "../../database/configService";
import { PermissionService } from "../../utils/permissions";
import { createScoreEmbed, SCORE_COLORS, SCORE_EMOJIS } from "../../utils/theme";

export async function handlePublicButton(interaction: ButtonInteraction) {
  const customId = interaction.customId;
  const user = interaction.user;
  const member = interaction.member as GuildMember;
  const guild = interaction.guild!;
  const guildId = guild.id;
  const config = await ConfigService.getConfig(guildId);

  // ------------------------------------------------------------------
  // 1. VERIFICAÇÃO DE MEMBRO
  // ------------------------------------------------------------------
  if (customId === "btn_member_verify") {
    if (!config.cidadaoRoleId) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.WARN} O cargo de Cidadão ainda não foi configurado pela Direção.`,
        ephemeral: true,
      });
    }

    if (member.roles.cache.has(config.cidadaoRoleId)) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.WARN} Já estás verificado no Score RP!`,
        ephemeral: true,
      });
    }

    try {
      await member.roles.add(config.cidadaoRoleId);
      return interaction.reply({
        content: `${SCORE_EMOJIS.VERIFY} Verificação concluída com sucesso! Bem-vindo ao **Score RP**.`,
        ephemeral: true,
      });
    } catch (err) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.CROSS} Ocorreu um erro ao atribuir o cargo. Certifica-te que o cargo do bot está acima na lista de cargos.`,
        ephemeral: true,
      });
    }
  }

  // ------------------------------------------------------------------
  // 2. PONTO DE STAFF (START & STOP)
  // ------------------------------------------------------------------
  if (customId === "btn_duty_start" || customId === "btn_duty_stop") {
    const isStaff = await PermissionService.isStaff(member);
    if (!isStaff) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.CROSS} Apenas membros da equipa de Staff podem bater ponto.`,
        ephemeral: true,
      });
    }

    if (customId === "btn_duty_start") {
      const activeDuty = await prisma.staffDuty.findFirst({
        where: { guildId, userId: user.id, active: true },
      });

      if (activeDuty) {
        return interaction.reply({
          content: `${SCORE_EMOJIS.WARN} Já estás em serviço desde <t:${Math.floor(
            activeDuty.sessionStart.getTime() / 1000
          )}:T>!`,
          ephemeral: true,
        });
      }

      await prisma.staffDuty.create({
        data: {
          guildId,
          userId: user.id,
          active: true,
        },
      });

      // Se existir canal de logs de ponto, envia aviso
      if (config.dutyLogsChannelId) {
        const logChannel = (await guild.channels.fetch(config.dutyLogsChannelId)) as TextChannel;
        if (logChannel) {
          const logEmbed = createScoreEmbed(
            `🟢 ENTRADA EM SERVIÇO • STAFF`,
            `> 👤 **Membro:** <@${user.id}> (${user.id})\n` +
              `> ⏰ **Hora de Início:** <t:${Math.floor(Date.now() / 1000)}:T>`,
            SCORE_COLORS.SUCCESS
          );
          await logChannel.send({ embeds: [logEmbed] });
        }
      }

      return interaction.reply({
        content: `${SCORE_EMOJIS.VERIFY} Entraste em serviço com sucesso! Bom trabalho na cidade.`,
        ephemeral: true,
      });
    }

    if (customId === "btn_duty_stop") {
      const activeDuty = await prisma.staffDuty.findFirst({
        where: { guildId, userId: user.id, active: true },
      });

      if (!activeDuty) {
        return interaction.reply({
          content: `${SCORE_EMOJIS.WARN} Não tens nenhum turno ativo neste momento.`,
          ephemeral: true,
        });
      }

      const now = new Date();
      const diffSeconds = Math.floor((now.getTime() - activeDuty.sessionStart.getTime()) / 1000);
      const hours = Math.floor(diffSeconds / 3600);
      const minutes = Math.floor((diffSeconds % 3600) / 60);

      await prisma.staffDuty.update({
        where: { id: activeDuty.id },
        data: {
          active: false,
          sessionEnd: now,
          totalSeconds: diffSeconds,
        },
      });

      // Envia registo nos logs
      if (config.dutyLogsChannelId) {
        const logChannel = (await guild.channels.fetch(config.dutyLogsChannelId)) as TextChannel;
        if (logChannel) {
          const logEmbed = createScoreEmbed(
            `🔴 SAÍDA DE SERVIÇO • STAFF`,
            `> 👤 **Membro:** <@${user.id}> (${user.id})\n` +
              `> ⏱️ **Duração do Turno:** \`${hours}h ${minutes}m\`\n` +
              `> ⏰ **Hora de Término:** <t:${Math.floor(now.getTime() / 1000)}:T>`,
            SCORE_COLORS.DANGER
          );
          await logChannel.send({ embeds: [logEmbed] });
        }
      }

      return interaction.reply({
        content: `${SCORE_EMOJIS.VERIFY} Saíste de serviço. Registaste um total de **${hours}h ${minutes}m** neste turno!`,
        ephemeral: true,
      });
    }
  }

  // ------------------------------------------------------------------
  // 3. ASSUMIR TICKET
  // ------------------------------------------------------------------
  if (customId.startsWith("ticket_claim_")) {
    const isStaff = await PermissionService.isStaff(member);
    if (!isStaff) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.CROSS} Apenas membros da Staff podem assumir tickets.`,
        ephemeral: true,
      });
    }

    const ticketId = parseInt(customId.replace("ticket_claim_", ""), 10);
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });

    if (!ticket) {
      return interaction.reply({ content: "Ticket não encontrado.", ephemeral: true });
    }

    if (ticket.claimedById) {
      return interaction.reply({
        content: `${SCORE_EMOJIS.WARN} Este ticket já foi assumido por <@${ticket.claimedById}>.`,
        ephemeral: true,
      });
    }

    await prisma.ticket.update({
      where: { id: ticketId },
      data: { claimedById: user.id },
    });

    const embed = createScoreEmbed(
      `🙋‍♂️ TICKET ASSUMIDO`,
      `O membro da equipa <@${user.id}> assumiu este ticket e irá responder de imediato.`,
      SCORE_COLORS.SUCCESS
    );

    const channel = interaction.channel;
    if (channel && "send" in channel) {
      await channel.send({ embeds: [embed] });
    }

    return interaction.reply({ content: "Assumiste o ticket com sucesso!", ephemeral: true });
  }

  // ------------------------------------------------------------------
  // 4. FECHAR TICKET (ABRE MODAL DE MOTIVO)
  // ------------------------------------------------------------------
  if (customId.startsWith("ticket_close_")) {
    const ticketId = customId.replace("ticket_close_", "");

    const modal = new ModalBuilder()
      .setCustomId(`modal_close_ticket_${ticketId}`)
      .setTitle("Fechar Ticket de Suporte");

    const reasonInput = new TextInputBuilder()
      .setCustomId("close_reason")
      .setLabel("Motivo do Fecho")
      .setPlaceholder("Ex: Dúvida esclarecida com sucesso / Situação resolvida no RP")
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true)
      .setMaxLength(300);

    const row = new ActionRowBuilder<TextInputBuilder>().addComponents(reasonInput);
    modal.addComponents(row);

    return await interaction.showModal(modal);
  }

  // ------------------------------------------------------------------
  // 5. ABRIR MODAL DE CANDIDATURA DE STAFF
  // ------------------------------------------------------------------
  if (customId === "btn_apply_staff") {
    const modal = new ModalBuilder()
      .setCustomId("modal_apply_staff")
      .setTitle("Candidatura à Staff • Score RP");

    const nameInput = new TextInputBuilder()
      .setCustomId("app_name")
      .setLabel("Nome RP e Idade Real")
      .setPlaceholder("Ex: Carlos Silva, 18 anos")
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const timeInput = new TextInputBuilder()
      .setCustomId("app_time")
      .setLabel("Tempo de Roleplay / Horas de FiveM")
      .setPlaceholder("Ex: Jogo RP há 2 anos, tenho 1200 horas no FiveM")
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const motivationInput = new TextInputBuilder()
      .setCustomId("app_motivation")
      .setLabel("Por que deves ser escolhido para o Score?")
      .setPlaceholder("Descreve a tua motivação e o que trazes de valor à equipa")
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true);

    const micInput = new TextInputBuilder()
      .setCustomId("app_mic")
      .setLabel("Horários Disponíveis e Microfone")
      .setPlaceholder("Ex: Todos os dias das 19h às 02h. Microfone sem ruídos.")
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(nameInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(timeInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(motivationInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(micInput)
    );

    return await interaction.showModal(modal);
  }

  // ------------------------------------------------------------------
  // 6. ABRIR MODAL DE SUGESTÃO
  // ------------------------------------------------------------------
  if (customId === "btn_create_suggestion") {
    const modal = new ModalBuilder()
      .setCustomId("modal_create_suggestion")
      .setTitle("Enviar Sugestão • Score RP");

    const titleInput = new TextInputBuilder()
      .setCustomId("sug_title")
      .setLabel("Título da Sugestão")
      .setPlaceholder("Ex: Novo sistema de seguros de veículos")
      .setStyle(TextInputStyle.Short)
      .setRequired(true);

    const descInput = new TextInputBuilder()
      .setCustomId("sug_desc")
      .setLabel("Descrição Detalhada")
      .setPlaceholder("Explica como funciona e porque beneficia a cidade")
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(titleInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(descInput)
    );

    return await interaction.showModal(modal);
  }

  // ------------------------------------------------------------------
  // 7. ABRIR MODAL DE REPORT DE BUG
  // ------------------------------------------------------------------
  if (customId === "btn_create_bug") {
    const modal = new ModalBuilder()
      .setCustomId("modal_create_bug")
      .setTitle("Reportar Bug • Equipa Dev");

    const descInput = new TextInputBuilder()
      .setCustomId("bug_desc")
      .setLabel("Descrição do Problema e Como Reproduzir")
      .setPlaceholder("Ex: Ao sair do hospital a animação trava e não deixa correr")
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true);

    const proofInput = new TextInputBuilder()
      .setCustomId("bug_proof")
      .setLabel("Link de Vídeo / Print (Medal, YouTube, Imgur)")
      .setPlaceholder("https://medal.tv/clip/...")
      .setStyle(TextInputStyle.Short)
      .setRequired(false);

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(descInput),
      new ActionRowBuilder<TextInputBuilder>().addComponents(proofInput)
    );

    return await interaction.showModal(modal);
  }

  // ------------------------------------------------------------------
  // 8. VOTAÇÃO EM SUGESTÕES (UPVOTE / DOWNVOTE)
  // ------------------------------------------------------------------
  if (customId.startsWith("vote_sug_up_") || customId.startsWith("vote_sug_down_")) {
    const sugId = parseInt(customId.split("_")[3], 10);
    const isUp = customId.includes("_up_");

    const suggestion = await prisma.suggestion.findUnique({ where: { id: sugId } });
    if (!suggestion) {
      return interaction.reply({ content: "Sugestão não encontrada.", ephemeral: true });
    }

    let upvotes = [...suggestion.upvotes];
    let downvotes = [...suggestion.downvotes];

    if (isUp) {
      if (upvotes.includes(user.id)) {
        upvotes = upvotes.filter((id) => id !== user.id);
      } else {
        upvotes.push(user.id);
        downvotes = downvotes.filter((id) => id !== user.id);
      }
    } else {
      if (downvotes.includes(user.id)) {
        downvotes = downvotes.filter((id) => id !== user.id);
      } else {
        downvotes.push(user.id);
        upvotes = upvotes.filter((id) => id !== user.id);
      }
    }

    await prisma.suggestion.update({
      where: { id: sugId },
      data: { upvotes, downvotes },
    });

    const actionRow = interaction.message.components[0] as any;

    if (!actionRow?.components?.length) {
      return interaction.reply({
        content: "Não foi possível atualizar os botões da sugestão.",
        ephemeral: true,
      });
    }

    const updatedRow = new ActionRowBuilder<any>().addComponents(
      actionRow.components[0],
      actionRow.components[1]
    );

    // Atualiza os contadores nos botões
    (updatedRow.components[0] as any).data.label = `Apoio (${upvotes.length})`;
    (updatedRow.components[1] as any).data.label = `Não Apoio (${downvotes.length})`;

    await interaction.update({ components: [updatedRow] });
  }
}